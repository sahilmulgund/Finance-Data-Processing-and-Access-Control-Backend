// src/services/transaction.service.js
const { query } = require('../config/db');


// ─── GET ALL TRANSACTIONS ─────────────────────────────────────────────────────
const getAllTransactions = async ({ type, category, from, to, user_id, page, limit, requestingUser }) => {

  // Default pagination values
  const currentPage  = parseInt(page)  || 1;
  const rowsPerPage  = parseInt(limit) || 10;
  // OFFSET tells PostgreSQL how many rows to skip
  const offset       = (currentPage - 1) * rowsPerPage;

  // Build WHERE clause once so both count and data queries stay consistent.
  let whereSql = ' WHERE t.is_deleted = false';

  const params = [];
  let   idx    = 1;

  // Role-based data scoping:
  // Analysts can only see their OWN transactions
  // Admins can see ALL transactions (or filter by user_id)
  if (requestingUser.role === 'analyst') {
    // Force filter to only their own records regardless of what they send
    whereSql += ` AND t.user_id = $${idx}`;
    params.push(requestingUser.id);
    idx++;
  } else if (user_id) {
    // Admin optionally filtering by a specific user
    whereSql += ` AND t.user_id = $${idx}`;
    params.push(user_id);
    idx++;
  }

  // Optional filters
  if (type) {
    whereSql += ` AND t.type = $${idx}`;
    params.push(type);
    idx++;
  }

  if (category) {
    // ILIKE = case-insensitive LIKE
    // % on both sides = contains this string anywhere
    whereSql += ` AND t.category ILIKE $${idx}`;
    params.push(`%${category}%`);
    idx++;
  }

  if (from) {
    whereSql += ` AND t.date >= $${idx}`;
    params.push(from);
    idx++;
  }

  if (to) {
    whereSql += ` AND t.date <= $${idx}`;
    params.push(to);
    idx++;
  }

  // Count total matching rows BEFORE pagination.
  const countSql = `SELECT COUNT(*)::int AS count
                    FROM transactions t
                    ${whereSql}`;
  const countResult = await query(countSql, params);
  const totalCount  = parseInt(countResult.rows[0].count);

  // Main data query with join fields and pagination.
  let sql = `SELECT t.id, t.user_id, t.type, t.amount, t.category,
                    t.date, t.description, t.is_deleted,
                    t.created_at, t.updated_at,
                    u.name AS user_name, u.email AS user_email
             FROM transactions t
             JOIN users u ON t.user_id = u.id
             ${whereSql}`;

  sql += ` ORDER BY t.date DESC, t.created_at DESC`;
  sql += ` LIMIT $${idx} OFFSET $${idx + 1}`;
  params.push(rowsPerPage, offset);

  const result = await query(sql, params);

  // Return data + pagination metadata
  return {
    transactions: result.rows,
    pagination: {
      total:       totalCount,
      page:        currentPage,
      limit:       rowsPerPage,
      totalPages:  Math.ceil(totalCount / rowsPerPage),
      hasNextPage: currentPage < Math.ceil(totalCount / rowsPerPage),
      hasPrevPage: currentPage > 1
    }
  };
};


// ─── GET ONE TRANSACTION ──────────────────────────────────────────────────────
const getTransactionById = async (id, requestingUser) => {
  const result = await query(
    `SELECT t.*, u.name AS user_name, u.email AS user_email
     FROM transactions t
     JOIN users u ON t.user_id = u.id
     WHERE t.id = $1 AND t.is_deleted = false`,
    [id]
  );

  if (result.rows.length === 0) {
    const err = new Error('Transaction not found');
    err.statusCode = 404;
    throw err;
  }

  const transaction = result.rows[0];

  // Analysts can only view their own transactions
  if (requestingUser.role === 'analyst' &&
      transaction.user_id !== requestingUser.id) {
    const err = new Error('Access denied. This transaction belongs to another user.');
    err.statusCode = 403;
    throw err;
  }

  return transaction;
};


// ─── CREATE TRANSACTION ───────────────────────────────────────────────────────
const createTransaction = async ({ user_id, type, amount, category, date, description }) => {

  const result = await query(
    `INSERT INTO transactions (user_id, type, amount, category, date, description)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [user_id, type, amount, category, date, description || null]
  );

  return result.rows[0];
};


// ─── UPDATE TRANSACTION ───────────────────────────────────────────────────────
const updateTransaction = async (id, { type, amount, category, date, description }) => {

  // Check it exists and is not soft-deleted
  const existing = await query(
    'SELECT id FROM transactions WHERE id = $1 AND is_deleted = false',
    [id]
  );
  if (existing.rows.length === 0) {
    const err = new Error('Transaction not found');
    err.statusCode = 404;
    throw err;
  }

  // Build dynamic update — only update what was sent
  const fields = [];
  const params = [];
  let   idx    = 1;

  if (type)        { fields.push(`type = $${idx}`);        params.push(type);        idx++; }
  if (amount)      { fields.push(`amount = $${idx}`);      params.push(amount);      idx++; }
  if (category)    { fields.push(`category = $${idx}`);    params.push(category);    idx++; }
  if (date)        { fields.push(`date = $${idx}`);        params.push(date);        idx++; }
  if (description !== undefined) {
                     fields.push(`description = $${idx}`); params.push(description); idx++; }

  if (fields.length === 0) {
    const err = new Error('No fields provided to update');
    err.statusCode = 400;
    throw err;
  }

  fields.push(`updated_at = NOW()`);
  params.push(id);

  const sql = `UPDATE transactions
               SET ${fields.join(', ')}
               WHERE id = $${idx} AND is_deleted = false
               RETURNING *`;

  const result = await query(sql, params);
  return result.rows[0];
};


// ─── SOFT DELETE TRANSACTION ──────────────────────────────────────────────────
const deleteTransaction = async (id) => {

  const existing = await query(
    'SELECT id FROM transactions WHERE id = $1 AND is_deleted = false',
    [id]
  );
  if (existing.rows.length === 0) {
    const err = new Error('Transaction not found');
    err.statusCode = 404;
    throw err;
  }

  // Set is_deleted = true — does NOT remove the row from the database
  await query(
    `UPDATE transactions
     SET is_deleted = true, updated_at = NOW()
     WHERE id = $1`,
    [id]
  );

  return { message: 'Transaction deleted successfully' };
};


module.exports = {
  getAllTransactions,
  getTransactionById,
  createTransaction,
  updateTransaction,
  deleteTransaction
};
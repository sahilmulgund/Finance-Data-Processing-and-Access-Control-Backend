// src/services/user.service.js
const { query } = require('../config/db');

// ─── GET ALL USERS ────────────────────────────────────────────────────────────
// Supports optional filtering by role and is_active status
const getAllUsers = async ({ role, is_active }) => {

  // We build the query dynamically based on what filters were passed
  // Start with base conditions — always exclude the password field
  let sql    = `SELECT id, name, email, role, is_active, created_at, updated_at
                FROM users WHERE 1=1`;
  // WHERE 1=1 is a trick — it's always true
  // It lets us safely append AND clauses without worrying about
  // whether this is the first condition or not

  const params = [];
  let   idx    = 1; // tracks the $1, $2, $3 placeholder numbers

  // If role filter was passed (e.g. ?role=analyst), add it to the query
  if (role) {
    sql += ` AND role = $${idx}`;
    params.push(role);
    idx++;
  }

  // If is_active filter was passed (e.g. ?is_active=false)
  if (is_active !== undefined) {
    sql += ` AND is_active = $${idx}`;
    params.push(is_active);
    idx++;
  }

  sql += ` ORDER BY created_at DESC`; // newest users first

  const result = await query(sql, params);
  return result.rows;
};


// ─── GET ONE USER BY ID ───────────────────────────────────────────────────────
const getUserById = async (id) => {
  const result = await query(
    `SELECT id, name, email, role, is_active, created_at, updated_at
     FROM users WHERE id = $1`,
    [id]
  );

  if (result.rows.length === 0) {
    const err = new Error('User not found');
    err.statusCode = 404;
    throw err;
  }

  return result.rows[0];
};


// ─── GET MY OWN PROFILE ───────────────────────────────────────────────────────
// Same as getUserById but uses the token's id — any role can call this
const getMe = async (id) => {
  return getUserById(id); // reuses the same logic
};


// ─── CREATE USER ──────────────────────────────────────────────────────────────
const createUser = async ({ name, email, password, role }) => {
  const bcrypt = require('bcryptjs');

  // Check if email already exists
  const existing = await query(
    'SELECT id FROM users WHERE email = $1',
    [email]
  );
  if (existing.rows.length > 0) {
    const err = new Error('Email already in use');
    err.statusCode = 409;
    throw err;
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const result = await query(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, is_active, created_at`,
    [name, email, hashedPassword, role || 'viewer']
  );

  return result.rows[0];
};


// ─── UPDATE USER ──────────────────────────────────────────────────────────────
// Admin can update name and/or role — password changes need a separate flow
const updateUser = async (id, { name, role }) => {

  // First check user exists
  await getUserById(id);

  // Build update dynamically — only update fields that were actually sent
  const fields = [];
  const params = [];
  let   idx    = 1;

  if (name) {
    fields.push(`name = $${idx}`);
    params.push(name);
    idx++;
  }

  if (role) {
    fields.push(`role = $${idx}`);
    params.push(role);
    idx++;
  }

  // If nothing was sent to update, throw an error
  if (fields.length === 0) {
    const err = new Error('No fields provided to update');
    err.statusCode = 400;
    throw err;
  }

  // Always update updated_at timestamp
  fields.push(`updated_at = NOW()`);

  // Build final SQL
  // e.g. UPDATE users SET name = $1, role = $2, updated_at = NOW() WHERE id = $3
  params.push(id); // id is the last param
  const sql = `UPDATE users SET ${fields.join(', ')}
               WHERE id = $${idx}
               RETURNING id, name, email, role, is_active, updated_at`;

  const result = await query(sql, params);
  return result.rows[0];
};


// ─── TOGGLE USER STATUS (activate / deactivate) ───────────────────────────────
const updateUserStatus = async (id, is_active, requestingUserId) => {

  // Prevent admin from deactivating themselves
  // That would lock them out of the system permanently
  if (id === requestingUserId) {
    const err = new Error('You cannot change your own account status');
    err.statusCode = 400;
    throw err;
  }

  // Check user exists
  await getUserById(id);

  const result = await query(
    `UPDATE users SET is_active = $1, updated_at = NOW()
     WHERE id = $2
     RETURNING id, name, email, role, is_active, updated_at`,
    [is_active, id]
  );

  return result.rows[0];
};


// ─── DELETE USER ──────────────────────────────────────────────────────────────
const deleteUser = async (id, requestingUserId) => {

  // Prevent admin from deleting themselves
  if (id === requestingUserId) {
    const err = new Error('You cannot delete your own account');
    err.statusCode = 400;
    throw err;
  }

  // Check user exists
  await getUserById(id);

  // ON DELETE CASCADE in our schema means all their transactions
  // will also be deleted automatically by PostgreSQL
  await query('DELETE FROM users WHERE id = $1', [id]);

  return { message: 'User deleted successfully' };
};


module.exports = {
  getAllUsers,
  getUserById,
  getMe,
  createUser,
  updateUser,
  updateUserStatus,
  deleteUser
};
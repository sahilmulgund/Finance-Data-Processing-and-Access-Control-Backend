// src/controllers/transaction.controller.js
const { validationResult } = require('express-validator');
const txService = require('../services/transaction.service');


// GET /api/transactions
const getAllTransactions = async (req, res, next) => {
  try {
    const { type, category, from, to, user_id, page, limit } = req.query;

    const data = await txService.getAllTransactions({
      type, category, from, to, user_id, page, limit,
      requestingUser: req.user  // pass role + id for scoping
    });

    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
};


// GET /api/transactions/:id
const getTransactionById = async (req, res, next) => {
  try {
    const transaction = await txService.getTransactionById(
      req.params.id,
      req.user
    );
    res.status(200).json({ transaction });
  } catch (err) {
    next(err);
  }
};


// POST /api/transactions
const createTransaction = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { type, amount, category, date, description } = req.body;

    // The transaction is always created under the logged-in user's ID
    // Analysts create transactions for themselves
    // Admins can also create for themselves (or a specific user_id if passed)
    const user_id = req.body.user_id && req.user.role === 'admin'
      ? req.body.user_id
      : req.user.id;

    const transaction = await txService.createTransaction({
      user_id, type, amount, category, date, description
    });

    res.status(201).json({
      message: 'Transaction created successfully',
      transaction
    });
  } catch (err) {
    next(err);
  }
};


// PUT /api/transactions/:id
const updateTransaction = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { type, amount, category, date, description } = req.body;

    const transaction = await txService.updateTransaction(req.params.id, {
      type, amount, category, date, description
    });

    res.status(200).json({
      message: 'Transaction updated successfully',
      transaction
    });
  } catch (err) {
    next(err);
  }
};


// DELETE /api/transactions/:id
const deleteTransaction = async (req, res, next) => {
  try {
    const result = await txService.deleteTransaction(req.params.id);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};


module.exports = {
  getAllTransactions,
  getTransactionById,
  createTransaction,
  updateTransaction,
  deleteTransaction
};
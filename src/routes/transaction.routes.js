// src/routes/transaction.routes.js
const express      = require('express');
const router       = express.Router();
const { body }     = require('express-validator');
const authenticate = require('../middleware/authenticate');
const authorize    = require('../middleware/authorize');
const txController = require('../controllers/transaction.controller');


// ─── Validation rules ─────────────────────────────────────────────────────────

const createTxRules = [
  body('type')
    .notEmpty().withMessage('Type is required')
    .isIn(['income', 'expense']).withMessage('Type must be income or expense'),

  body('amount')
    .notEmpty().withMessage('Amount is required')
    .isFloat({ gt: 0 }).withMessage('Amount must be a positive number'),

  body('category')
    .trim()
    .notEmpty().withMessage('Category is required')
    .isLength({ max: 100 }).withMessage('Category max 100 characters'),

  body('date')
    .notEmpty().withMessage('Date is required')
    .isDate().withMessage('Date must be a valid date (YYYY-MM-DD)'),

  body('description')
    .optional()
    .isLength({ max: 500 }).withMessage('Description max 500 characters')
];

const updateTxRules = [
  body('type').optional()
    .isIn(['income', 'expense']).withMessage('Type must be income or expense'),

  body('amount').optional()
    .isFloat({ gt: 0 }).withMessage('Amount must be a positive number'),

  body('category').optional().trim()
    .isLength({ max: 100 }).withMessage('Category max 100 characters'),

  body('date').optional()
    .isDate().withMessage('Date must be a valid date (YYYY-MM-DD)'),

  body('description').optional()
    .isLength({ max: 500 }).withMessage('Description max 500 characters')
];


// ─── Routes ───────────────────────────────────────────────────────────────────

// GET /api/transactions — analyst and admin can list transactions
router.get('/',
  authenticate,
  authorize('analyst', 'admin'),
  txController.getAllTransactions
);

// GET /api/transactions/:id
router.get('/:id',
  authenticate,
  authorize('analyst', 'admin'),
  txController.getTransactionById
);

// POST /api/transactions — analyst and admin can create
router.post('/',
  authenticate,
  authorize('analyst', 'admin'),
  createTxRules,
  txController.createTransaction
);

// PUT /api/transactions/:id — admin only
router.put('/:id',
  authenticate,
  authorize('admin'),
  updateTxRules,
  txController.updateTransaction
);

// DELETE /api/transactions/:id — admin only (soft delete)
router.delete('/:id',
  authenticate,
  authorize('admin'),
  txController.deleteTransaction
);


module.exports = router;

// src/routes/user.routes.js
const express      = require('express');
const router       = express.Router();
const { body }     = require('express-validator');
const authenticate = require('../middleware/authenticate');
const authorize    = require('../middleware/authorize');
const userController = require('../controllers/user.controller');

// ─── Validation rules ─────────────────────────────────────────────────────────

const createUserRules = [
  body('name').trim().notEmpty().withMessage('Name is required')
    .isLength({ min: 2, max: 100 }).withMessage('Name must be 2–100 characters'),
  body('email').trim().notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Must be a valid email').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('role').optional()
    .isIn(['viewer', 'analyst', 'admin']).withMessage('Role must be viewer, analyst, or admin')
];

const updateUserRules = [
  body('name').optional().trim()
    .isLength({ min: 2, max: 100 }).withMessage('Name must be 2–100 characters'),
  body('role').optional()
    .isIn(['viewer', 'analyst', 'admin']).withMessage('Role must be viewer, analyst, or admin')
];

const statusRules = [
  body('is_active').isBoolean().withMessage('is_active must be true or false')
];


// ─── Routes ───────────────────────────────────────────────────────────────────

// GET /api/users/me — IMPORTANT: must be before /:id
// Any logged-in user can see their own profile
router.get('/me',
  authenticate,
  userController.getMe
);

// All routes below are admin only
// authenticate runs first → then authorize('admin') → then controller

// GET /api/users — list all users
router.get('/',
  authenticate,
  authorize('admin'),
  userController.getAllUsers
);

// GET /api/users/:id — get one user
router.get('/:id',
  authenticate,
  authorize('admin'),
  userController.getUserById
);

// POST /api/users — create new user
router.post('/',
  authenticate,
  authorize('admin'),
  createUserRules,
  userController.createUser
);

// PUT /api/users/:id — update name or role
router.put('/:id',
  authenticate,
  authorize('admin'),
  updateUserRules,
  userController.updateUser
);

// PATCH /api/users/:id/status — activate or deactivate
router.patch('/:id/status',
  authenticate,
  authorize('admin'),
  statusRules,
  userController.updateUserStatus
);

// DELETE /api/users/:id — permanently delete
router.delete('/:id',
  authenticate,
  authorize('admin'),
  userController.deleteUser
);


module.exports = router;
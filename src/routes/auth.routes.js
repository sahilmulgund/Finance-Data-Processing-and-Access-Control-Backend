// src/routes/auth.routes.js

const express      = require('express');
const router       = express.Router();
const { body }     = require('express-validator');
const authController = require('../controllers/auth.controller');

const registerRules = [
  body('name').trim().notEmpty().withMessage('Name is required')
    .isLength({ min: 2, max: 100 }).withMessage('Name must be 2–100 characters'),
  body('email').trim().notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Must be a valid email').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
];

const loginRules = [
  body('email').trim().notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Must be a valid email').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required')
];

// ── Auth routes ────────────────────────────────────────────────────────────
router.post('/register', registerRules, authController.register);
router.post('/login',    loginRules,    authController.login);


module.exports = router;
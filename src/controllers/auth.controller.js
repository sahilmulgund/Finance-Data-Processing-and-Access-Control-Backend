// src/controllers/auth.controller.js

const { validationResult } = require('express-validator');
const authService = require('../services/auth.service');

// ─── REGISTER ─────────────────────────────────────────────────────────────────
const register = async (req, res, next) => {
  try {
    // Check if express-validator found any errors in the request body
    // We will define these validation rules in the route file
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array() // returns an array of what went wrong
      });
    }

    // Pull fields from request body
    const { name, email, password } = req.body;

    // Call the service — all real work happens there
    const user = await authService.register({ name, email, password });

    // 201 = Created — standard for successful resource creation
    res.status(201).json({
      message: 'User registered successfully',
      user
    });

  } catch (err) {
    // Pass error to Express global error handler (in app.js)
    // next(err) skips all remaining middleware and routes
    // and jumps directly to the error handler
    next(err);
  }
};


// ─── LOGIN ─────────────────────────────────────────────────────────────────────
const login = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { email, password } = req.body;

    const data = await authService.login({ email, password });

    // 200 = OK — standard for successful request
    res.status(200).json({
      message: 'Login successful',
      token: data.token,
      user:  data.user
    });

  } catch (err) {
    next(err);
  }
};


module.exports = { register, login };
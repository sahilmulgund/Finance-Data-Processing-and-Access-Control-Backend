// src/controllers/user.controller.js
const { validationResult } = require('express-validator');
const userService = require('../services/user.service');


// GET /api/users
const getAllUsers = async (req, res, next) => {
  try {
    // Read optional query params from the URL
    // e.g. /api/users?role=analyst&is_active=true
    const { role, is_active } = req.query;

    // Convert the string 'true'/'false' to actual booleans
    // req.query always gives strings — PostgreSQL needs real booleans
    const activeFilter = is_active === undefined
      ? undefined
      : is_active === 'true';

    const users = await userService.getAllUsers({
      role,
      is_active: activeFilter
    });

    res.status(200).json({
      count: users.length, // handy for the frontend to know total
      users
    });
  } catch (err) {
    next(err);
  }
};


// GET /api/users/me  — must be defined BEFORE /:id
// If we put it after, Express would treat "me" as an :id value
const getMe = async (req, res, next) => {
  try {
    // req.user.id was set by the authenticate middleware
    const user = await userService.getMe(req.user.id);
    res.status(200).json({ user });
  } catch (err) {
    next(err);
  }
};


// GET /api/users/:id
const getUserById = async (req, res, next) => {
  try {
    const user = await userService.getUserById(req.params.id);
    res.status(200).json({ user });
  } catch (err) {
    next(err);
  }
};


// POST /api/users
const createUser = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { name, email, password, role } = req.body;
    const user = await userService.createUser({ name, email, password, role });

    res.status(201).json({
      message: 'User created successfully',
      user
    });
  } catch (err) {
    next(err);
  }
};


// PUT /api/users/:id
const updateUser = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { name, role } = req.body;
    const user = await userService.updateUser(req.params.id, { name, role });

    res.status(200).json({
      message: 'User updated successfully',
      user
    });
  } catch (err) {
    next(err);
  }
};


// PATCH /api/users/:id/status
const updateUserStatus = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { is_active } = req.body;

    // req.user.id = the admin making the request (from JWT)
    // req.params.id = the target user being activated/deactivated
    const user = await userService.updateUserStatus(
      req.params.id,
      is_active,
      req.user.id
    );

    res.status(200).json({
      message: `User ${is_active ? 'activated' : 'deactivated'} successfully`,
      user
    });
  } catch (err) {
    next(err);
  }
};


// DELETE /api/users/:id
const deleteUser = async (req, res, next) => {
  try {
    const result = await userService.deleteUser(req.params.id, req.user.id);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};


module.exports = {
  getAllUsers,
  getMe,
  getUserById,
  createUser,
  updateUser,
  updateUserStatus,
  deleteUser
};

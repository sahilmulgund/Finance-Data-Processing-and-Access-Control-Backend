// src/services/auth.service.js

const bcrypt   = require('bcryptjs');
const jwt      = require('jsonwebtoken');
const { query } = require('../config/db');

// ─── REGISTER ────────────────────────────────────────────────────────────────
const register = async ({ name, email, password }) => {

  // 1. Check if email is already taken
  const existing = await query(
    'SELECT id FROM users WHERE email = $1',
    [email]
  );
  if (existing.rows.length > 0) {
    // Create an error object with a custom statusCode
    // Our global error handler will read this and send the right HTTP status
    const err = new Error('Email already in use');
    err.statusCode = 409; // 409 = Conflict
    throw err;
  }

  // 2. Hash the password
  // bcrypt.hash(plainText, saltRounds)
  // saltRounds = 10 means bcrypt runs 2^10 = 1024 iterations
  const hashedPassword = await bcrypt.hash(password, 10);

  // 3. Insert into database
  // RETURNING * means PostgreSQL gives us back the full inserted row
  const result = await query(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, is_active, created_at`,
    [name, email, hashedPassword, 'viewer']
  );

  return result.rows[0]; // return the new user (without password)
};


// ─── LOGIN ────────────────────────────────────────────────────────────────────
const login = async ({ email, password }) => {

  // 1. Find user by email
  // We need the password field here to compare it
  const result = await query(
    'SELECT * FROM users WHERE email = $1',
    [email]
  );

  const user = result.rows[0];

  // 2. If user not found — don't say "email not found"
  // Always say "Invalid credentials" — never reveal which part was wrong
  // This prevents attackers from discovering valid emails
  if (!user) {
    const err = new Error('Invalid credentials');
    err.statusCode = 401; // 401 = Unauthorized
    throw err;
  }

  // 3. Check if account is active
  if (!user.is_active) {
    const err = new Error('Account has been deactivated');
    err.statusCode = 403; // 403 = Forbidden
    throw err;
  }

  // 4. Compare plain password against the stored hash
  // bcrypt.compare returns true if they match, false if not
  const isMatch = await bcrypt.compare(password, user.password);

  if (!isMatch) {
    const err = new Error('Invalid credentials');
    err.statusCode = 401;
    throw err;
  }

  // 5. Create JWT token
  // jwt.sign(payload, secret, options)
  // payload = data we embed inside the token
  // secret  = our JWT_SECRET from .env (used to sign + verify)
  // expiresIn = token becomes invalid after this time
  const token = jwt.sign(
    {
      id:    user.id,
      email: user.email,
      role:  user.role
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN } // e.g. '7d'
  );

  // 6. Return token and user info (never return the password)
  return {
    token,
    user: {
      id:       user.id,
      name:     user.name,
      email:    user.email,
      role:     user.role,
      is_active: user.is_active
    }
  };
};


module.exports = { register, login };
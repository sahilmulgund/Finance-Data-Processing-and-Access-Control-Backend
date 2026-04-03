// src/app.js

const express     = require('express');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// ── Global middleware ────────────────────────────────────────────────────────
app.use(express.json());

// ── Routes ───────────────────────────────────────────────────────────────────
app.use('/api/auth',         require('./routes/auth.routes'));
app.use('/api/users',        require('./routes/user.routes'));
app.use('/api/transactions', require('./routes/transaction.routes'));
app.use('/api/dashboard',    require('./routes/dashboard.routes'));

// ── Health check ─────────────────────────────────────────────────────────────
app.get('/', (req, res) => {
  res.json({ message: 'Finance API is running' });
});

// ── 404 handler ──────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// ── Global error handler ─────────────────────────────────────────────────────
// Must be LAST — after all routes
// Must have 4 parameters — Express identifies error handlers by (err, req, res, next)
app.use(errorHandler);

module.exports = app;
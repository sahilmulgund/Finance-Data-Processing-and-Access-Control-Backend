// src/middleware/errorHandler.js

const errorHandler = (err, req, res, next) => {

  // Log the full error in the terminal for debugging
  console.error(`[ERROR] ${err.message}`);

  // If we set a custom statusCode on the error (like in auth.service.js)
  // use it — otherwise fall back to 500 (Internal Server Error)
  const statusCode = err.statusCode || 500;

  res.status(statusCode).json({
    error: err.message || 'Something went wrong on the server'
  });
};

module.exports = errorHandler;
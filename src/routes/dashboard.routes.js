// src/routes/dashboard.routes.js
const express = require('express');
const router = express.Router();
const { query } = require('express-validator');

const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const dashboardController = require('../controllers/dashboard.controller');

const dashboardQueryRules = [
	query('from')
		.optional()
		.isISO8601({ strict: true, strictSeparator: true })
		.withMessage('from must be a valid date in YYYY-MM-DD format'),

	query('to')
		.optional()
		.isISO8601({ strict: true, strictSeparator: true })
		.withMessage('to must be a valid date in YYYY-MM-DD format'),

	query('user_id')
		.optional()
		.isUUID()
		.withMessage('user_id must be a valid UUID')
];

// GET /api/dashboard/overview
router.get('/overview',
	authenticate,
	authorize('analyst', 'admin'),
	dashboardQueryRules,
	dashboardController.getOverview
);

// GET /api/dashboard/totals
router.get('/totals',
	authenticate,
	authorize('analyst', 'admin'),
	dashboardQueryRules,
	dashboardController.getTotals
);

// GET /api/dashboard/category-breakdown
router.get('/category-breakdown',
	authenticate,
	authorize('analyst', 'admin'),
	dashboardQueryRules,
	dashboardController.getCategoryBreakdown
);

// GET /api/dashboard/monthly-trends
router.get('/monthly-trends',
	authenticate,
	authorize('analyst', 'admin'),
	dashboardQueryRules,
	dashboardController.getMonthlyTrends
);

module.exports = router;
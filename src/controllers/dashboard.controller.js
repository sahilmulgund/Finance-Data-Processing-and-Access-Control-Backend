// src/controllers/dashboard.controller.js
const { validationResult } = require('express-validator');
const dashboardService = require('../services/dashboard.service');

const checkValidation = (req, res) => {
	const errors = validationResult(req);
	if (errors.isEmpty()) {
		return null;
	}

	return res.status(400).json({
		error: 'Validation failed',
		details: errors.array()
	});
};

const getTotals = async (req, res, next) => {
	try {
		const validationError = checkValidation(req, res);
		if (validationError) return;

		const { from, to, user_id } = req.query;

		const totals = await dashboardService.getTotals({
			from,
			to,
			user_id,
			requestingUser: req.user
		});

		res.status(200).json({ totals });
	} catch (err) {
		next(err);
	}
};

const getCategoryBreakdown = async (req, res, next) => {
	try {
		const validationError = checkValidation(req, res);
		if (validationError) return;

		const { from, to, user_id } = req.query;

		const breakdown = await dashboardService.getCategoryBreakdown({
			from,
			to,
			user_id,
			requestingUser: req.user
		});

		res.status(200).json({
			count: breakdown.length,
			breakdown
		});
	} catch (err) {
		next(err);
	}
};

const getMonthlyTrends = async (req, res, next) => {
	try {
		const validationError = checkValidation(req, res);
		if (validationError) return;

		const { from, to, user_id } = req.query;

		const trends = await dashboardService.getMonthlyTrends({
			from,
			to,
			user_id,
			requestingUser: req.user
		});

		res.status(200).json({
			count: trends.length,
			trends
		});
	} catch (err) {
		next(err);
	}
};

const getOverview = async (req, res, next) => {
	try {
		const validationError = checkValidation(req, res);
		if (validationError) return;

		const { from, to, user_id } = req.query;

		const filter = {
			from,
			to,
			user_id,
			requestingUser: req.user
		};

		const [totals, breakdown, trends] = await Promise.all([
			dashboardService.getTotals(filter),
			dashboardService.getCategoryBreakdown(filter),
			dashboardService.getMonthlyTrends(filter)
		]);

		res.status(200).json({
			totals,
			categoryBreakdown: {
				count: breakdown.length,
				breakdown
			},
			monthlyTrends: {
				count: trends.length,
				trends
			}
		});
	} catch (err) {
		next(err);
	}
};

module.exports = {
	getTotals,
	getCategoryBreakdown,
	getMonthlyTrends,
	getOverview
};

// src/services/dashboard.service.js
const { query } = require('../config/db');

const buildWhereClause = ({ from, to, user_id, requestingUser }) => {
	const clauses = ['t.is_deleted = false'];
	const params = [];
	let idx = 1;

	if (requestingUser.role === 'analyst') {
		clauses.push(`t.user_id = $${idx}`);
		params.push(requestingUser.id);
		idx++;
	} else if (user_id) {
		clauses.push(`t.user_id = $${idx}`);
		params.push(user_id);
		idx++;
	}

	if (from) {
		clauses.push(`t.date >= $${idx}`);
		params.push(from);
		idx++;
	}

	if (to) {
		clauses.push(`t.date <= $${idx}`);
		params.push(to);
		idx++;
	}

	return {
		whereSql: `WHERE ${clauses.join(' AND ')}`,
		params
	};
};

const getTotals = async ({ from, to, user_id, requestingUser }) => {
	const { whereSql, params } = buildWhereClause({ from, to, user_id, requestingUser });

	const result = await query(
		`SELECT
			 COALESCE(SUM(CASE WHEN t.type = 'income'  THEN t.amount ELSE 0 END), 0) AS total_income,
			 COALESCE(SUM(CASE WHEN t.type = 'expense' THEN t.amount ELSE 0 END), 0) AS total_expense,
			 COALESCE(SUM(CASE WHEN t.type = 'income'  THEN t.amount ELSE 0 END), 0)
			 -
			 COALESCE(SUM(CASE WHEN t.type = 'expense' THEN t.amount ELSE 0 END), 0) AS balance,
			 COUNT(*)::int AS transaction_count
		 FROM transactions t
		 ${whereSql}`,
		params
	);

	return result.rows[0];
};

const getCategoryBreakdown = async ({ from, to, user_id, requestingUser }) => {
	const { whereSql, params } = buildWhereClause({ from, to, user_id, requestingUser });

	const result = await query(
		`SELECT
			 t.type,
			 t.category,
			 COUNT(*)::int AS transaction_count,
			 COALESCE(SUM(t.amount), 0) AS total_amount
		 FROM transactions t
		 ${whereSql}
		 GROUP BY t.type, t.category
		 ORDER BY t.type ASC, total_amount DESC, t.category ASC`,
		params
	);

	return result.rows;
};

const getMonthlyTrends = async ({ from, to, user_id, requestingUser }) => {
	const { whereSql, params } = buildWhereClause({ from, to, user_id, requestingUser });

	const result = await query(
		`SELECT
			 TO_CHAR(DATE_TRUNC('month', t.date), 'YYYY-MM') AS month,
			 COALESCE(SUM(CASE WHEN t.type = 'income'  THEN t.amount ELSE 0 END), 0) AS income,
			 COALESCE(SUM(CASE WHEN t.type = 'expense' THEN t.amount ELSE 0 END), 0) AS expense,
			 COALESCE(SUM(CASE WHEN t.type = 'income'  THEN t.amount ELSE 0 END), 0)
			 -
			 COALESCE(SUM(CASE WHEN t.type = 'expense' THEN t.amount ELSE 0 END), 0) AS balance
		 FROM transactions t
		 ${whereSql}
		 GROUP BY DATE_TRUNC('month', t.date)
		 ORDER BY DATE_TRUNC('month', t.date) ASC`,
		params
	);

	return result.rows;
};

module.exports = {
	getTotals,
	getCategoryBreakdown,
	getMonthlyTrends
};

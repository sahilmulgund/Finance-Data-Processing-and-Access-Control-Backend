// src/middleware/authorize.js

const authorize = (...allowedRoles) => {
	return (req, res, next) => {
		const userRole = req.user?.role;

		if (!userRole) {
			return res.status(401).json({
				error: 'Authentication required.'
			});
		}

		if (!allowedRoles.includes(userRole)) {
			const required = allowedRoles.join(' or ');
			return res.status(403).json({
				error: `Access denied. Required role: ${required}. Your role: ${userRole}`
			});
		}

		next();
	};
};

module.exports = authorize;

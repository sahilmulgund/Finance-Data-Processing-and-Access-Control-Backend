# Finance Backend API

Backend API for personal finance management with JWT authentication, role-based access control (viewer, analyst, admin), user management, transactions, and dashboard analytics.

## Setup

1. **Install dependencies:**
   ```sh
   npm install
   ```

2. **Configure environment:** Create `.env` file with:
   ```
   PORT=3000
   NODE_ENV=development
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=finance_db
   DB_USER=postgres
   DB_PASSWORD=root
   JWT_SECRET=mysupersecretjwtkey123456789
   JWT_EXPIRES_IN=7d
   ```

3. **Set up database:**
   - Create PostgreSQL database: `CREATE DATABASE finance_db;`
   - Run migrations: `psql -U postgres -d finance_db -f src/db/migrations.sql`
   - Seed transactions: `psql -U postgres -d finance_db -f src/db/seed_transactions.sql`

4. **Start server:**
   ```sh
   npm run dev
   ```

## Base URL

`http://localhost:3000/api`

## Quick Start - Login Credentials

After running migrations, use the seeded admin user:

- **Email:** `admin@finance.com`
- **Password:** `admin123`
- **Role:** `admin`

## Roles & Permissions

| Role | Users | Transactions | Dashboard |
|------|-------|--------------|-----------|
| **viewer** | Read own profile only | ❌ Denied | ❌ Denied |
| **analyst** | Read own profile only | Read/Create own | Read own data |
| **admin** | Full CRUD for all | Full CRUD for all | Read all data |

- **Soft Delete:** Transactions use soft delete; data remains in DB (marked `is_deleted=true`)
- **Data Scoping:** Analysts always see only their own data, regardless of filter
- **Self-Protection:** Users cannot deactivate or delete their own account

## Authentication

Login first to get a JWT token:

- `POST /auth/login`

For protected routes, send this header:

`Authorization: Bearer YOUR_JWT_TOKEN`

Registration behavior:

- `POST /auth/register` always creates a `viewer` account.
- Use admin-only user management routes to create `analyst` and `admin` users.

## Auth Endpoints

### Register

- `POST /auth/register`
- **No token required**
- Request body: `{"name": "John Doe", "email": "john@example.com", "password": "password123"}`
- Response `201`: User created with `viewer` role

### Login

- `POST /auth/login`
- **No token required**
- Request body: `{"email": "admin@finance.com", "password": "admin123"}`
- Response `200`: Returns `token` and `user` object

## User Management APIs

All user endpoints require JWT token and **`admin` role**.

### List All Users

- `GET /users`
- Query params (optional): `role`, `is_active`
- Response `200`: User array with count

### Get Current User Profile

- `GET /users/me`
- Works for **any authenticated user**
- Response `200`: Logged-in user's profile

### Get User by ID

- `GET /users/:id`
- Response `200`: Single user

### Create User

- `POST /users`
- Request body: `{"name": "Jane", "email": "jane@example.com", "password": "pass", "role": "analyst"}`
- Response `201`: User created

### Update User

- `PUT /users/:id`
- Request body: `{"name": "New Name", "role": "admin"}`
- Response `200`: Updated user

### Toggle User Status

- `PATCH /users/:id/status`
- Request body: `{"is_active": false}`
- Response `200`: Updated user (cannot deactivate self)

### Delete User

- `DELETE /users/:id`
- Response `200`: Success message (cannot delete self)

## Transaction APIs

**analyst** + **admin** can read/create. **admin** only: update/delete.

### List Transactions

- `GET /transactions`
- Query params: `type`, `category`, `from`, `to`, `user_id`, `page`, `limit`
- Analysts: scoped to own records | Admins: scoped by filter or all
- Response `200`: Transactions + pagination

### Get Transaction by ID

- `GET /transactions/:id`
- Response `200`: Single transaction

### Create Transaction

- `POST /transactions`
- Request body: `{"type": "income", "amount": 5000, "category": "Salary", "date": "2026-04-03"}`
- Response `201`: Created transaction

### Update Transaction

- `PUT /transactions/:id` (admin only)
- Request body: Update any field
- Response `200`: Updated transaction

### Delete Transaction

- `DELETE /transactions/:id` (admin only)
- Response `200`: Soft deleted (data preserved, marked as deleted)

## Dashboard APIs

All dashboard routes require:

- Valid JWT token
- Role: `analyst` or `admin`

### Query Filters

Supported query params on dashboard routes:

- `from` (optional): `YYYY-MM-DD`
- `to` (optional): `YYYY-MM-DD`
- `user_id` (optional): UUID

Examples:

- `/dashboard/totals?from=2026-01-01&to=2026-03-31`
- `/dashboard/overview?user_id=4e65e886-5ec7-481b-931d-7c3935c7b43f`

Notes:

- Analysts are always scoped to their own data, even if `user_id` is provided.
- Admins can optionally filter by `user_id`.

### 1) Get Totals

- `GET /dashboard/totals`

Response `200`:

```json
{
	"totals": {
		"total_income": "12300.00",
		"total_expense": "2480.00",
		"balance": "9820.00",
		"transaction_count": 10
	}
}
```

### 2) Get Category Breakdown

- `GET /dashboard/category-breakdown`

Response `200`:

```json
{
	"count": 2,
	"breakdown": [
		{
			"type": "expense",
			"category": "Food",
			"transaction_count": 2,
			"total_amount": "430.00"
		},
		{
			"type": "income",
			"category": "Salary",
			"transaction_count": 2,
			"total_amount": "10000.00"
		}
	]
}
```

### 3) Get Monthly Trends

- `GET /dashboard/monthly-trends`

Response `200`:

```json
{
	"count": 3,
	"trends": [
		{
			"month": "2026-01",
			"income": "5000.00",
			"expense": "1550.00",
			"balance": "3450.00"
		},
		{
			"month": "2026-02",
			"income": "6500.00",
			"expense": "280.00",
			"balance": "6220.00"
		}
	]
}
```

### 4) Get Dashboard Overview (Combined)

- `GET /dashboard/overview`

Response `200`:

```json
{
	"totals": {
		"total_income": "12300.00",
		"total_expense": "2480.00",
		"balance": "9820.00",
		"transaction_count": 10
	},
	"categoryBreakdown": {
		"count": 6,
		"breakdown": []
	},
	"monthlyTrends": {
		"count": 3,
		"trends": []
	}
}
```

## Common Error Responses

Unauthorized `401`:

```json
{
	"error": "Access denied. No token provided."
}
```

Forbidden `403`:

```json
{
	"error": "Access denied. Required role: admin. Your role: viewer"
}
```

Validation error `400`:

```json
{
	"error": "Validation failed",
	"details": [
		{
			"msg": "from must be a valid date in YYYY-MM-DD format",
			"path": "from",
			"location": "query"
		}
	]
}
```

## Manual Test Checklist

Run the server:

- `npm run dev`

Create and save tokens:

1. Login as admin and save `ADMIN_TOKEN`
2. Login as analyst and save `ANALYST_TOKEN`
3. Login as viewer and save `VIEWER_TOKEN`

Auth and RBAC checks:

- `GET /users` with `ADMIN_TOKEN` returns `200`
- `GET /users` with `VIEWER_TOKEN` returns `403`
- `GET /users/me` with `VIEWER_TOKEN` returns viewer profile `200`

Dashboard checks:

- `GET /dashboard/totals` with `ADMIN_TOKEN` returns `200`
- `GET /dashboard/category-breakdown` with `ADMIN_TOKEN` returns `200`
- `GET /dashboard/monthly-trends` with `ADMIN_TOKEN` returns `200`
- `GET /dashboard/overview` with `ADMIN_TOKEN` returns `200`

Dashboard validation checks:

- `GET /dashboard/totals?from=bad-date` returns `400`
- `GET /dashboard/totals?user_id=not-a-uuid` returns `400`

Transactions checks:

- `POST /transactions` with analyst token returns `201`
- `GET /transactions` with analyst token returns `200`
- `PUT /transactions/:id` with analyst token returns `403`
- `PUT /transactions/:id` with admin token returns `200`

If all checks pass with expected status codes, the API is ready for submission.

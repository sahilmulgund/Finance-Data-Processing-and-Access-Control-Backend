<div align="center">

# 🏦 Finance Data Processing & Access Control Backend

**Production-grade REST API with JWT Auth, Role-Based Access Control, and Dashboard Analytics**

[![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org)
[![Express](https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com)
[![JWT](https://img.shields.io/badge/JWT-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=white)](https://jwt.io)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](LICENSE)

</div>

---

## What This Is

A backend API for personal finance management that implements enterprise-grade security patterns — JWT authentication, 3-tier role-based access control, soft-delete transaction auditing, and parameterized dashboard analytics.

Built to demonstrate real backend engineering decisions: data scoping per role, self-protection rules, token-based auth, and production-ready API design.

---

## Architecture

```
┌─────────────────────────────────────────┐
│              Client / Postman            │
└────────────────────┬────────────────────┘
                     │ HTTP Request
                     ▼
┌─────────────────────────────────────────┐
│          Express.js Server              │
│  ┌──────────────────────────────────┐  │
│  │     JWT Middleware (auth.js)     │  │
│  └──────────────┬───────────────────┘  │
│                 │                       │
│  ┌──────────────▼───────────────────┐  │
│  │   RBAC Middleware (role check)   │  │
│  └──────────────┬───────────────────┘  │
│                 │                       │
│  ┌──────────────▼───────────────────┐  │
│  │  Routes: /auth /users            │  │
│  │          /transactions /dashboard│  │
│  └──────────────┬───────────────────┘  │
└─────────────────┼───────────────────────┘
                  │
       ┌──────────▼──────────┐
       │   PostgreSQL DB     │
       │  users · transactions│
       └─────────────────────┘
```

---

## Role-Based Access Control

| Permission | viewer | analyst | admin |
|---|:---:|:---:|:---:|
| View own profile | ✅ | ✅ | ✅ |
| View all users | ❌ | ❌ | ✅ |
| Create / read transactions | ❌ | ✅ (own only) | ✅ (all) |
| Update / delete transactions | ❌ | ❌ | ✅ |
| Dashboard analytics | ❌ | ✅ (own only) | ✅ (all) |
| Manage users | ❌ | ❌ | ✅ |

**Key design decisions:**
- Analysts are always data-scoped — even passing `user_id` in query params won't expose other users' data
- Soft delete: transactions are marked `is_deleted=true`, never physically removed (audit trail preserved)
- Self-protection: users cannot deactivate or delete their own account

---

## API Endpoints

### Authentication
```
POST /api/auth/register   — creates viewer account
POST /api/auth/login      — returns JWT token (7d expiry)
```

### Users (admin only)
```
GET    /api/users          — list all users
GET    /api/users/me       — own profile (any role)
GET    /api/users/:id
POST   /api/users          — create analyst or admin
PUT    /api/users/:id
PATCH  /api/users/:id/status
DELETE /api/users/:id
```

### Transactions (analyst + admin)
```
GET    /api/transactions              — paginated, filterable
GET    /api/transactions/:id
POST   /api/transactions
PUT    /api/transactions/:id          — admin only
DELETE /api/transactions/:id          — admin only (soft delete)
```

### Dashboard (analyst + admin)
```
GET /api/dashboard/totals             — income, expense, balance
GET /api/dashboard/category-breakdown — spending by category
GET /api/dashboard/monthly-trends     — monthly income vs expense
GET /api/dashboard/overview           — combined view
```

Query params: `from`, `to` (YYYY-MM-DD), `user_id` (UUID, admin only)

---

## Quickstart

### Prerequisites
- Node.js v14+
- PostgreSQL

### Setup

```bash
# 1. Clone
git clone https://github.com/sahilmulgund/Finance-Data-Processing-and-Access-Control-Backend.git
cd Finance-Data-Processing-and-Access-Control-Backend

# 2. Install
npm install

# 3. Configure environment
cp .env.example .env
# Edit .env with your PostgreSQL credentials

# 4. Set up database
psql -U postgres -c "CREATE DATABASE finance_db;"
psql -U postgres -d finance_db -f src/db/migrations.sql
psql -U postgres -d finance_db -f src/db/seed_transactions.sql

# 5. Start server
npm run dev
```

Server runs at `http://localhost:3000/api`

### Default Login
```
Email:    admin@finance.com
Password: admin123
Role:     admin
```

---

## Example API Response

**GET /api/dashboard/overview**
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
    "breakdown": [
      { "type": "expense", "category": "Food", "total_amount": "430.00" },
      { "type": "income", "category": "Salary", "total_amount": "10000.00" }
    ]
  },
  "monthlyTrends": {
    "trends": [
      { "month": "2026-01", "income": "5000.00", "expense": "1550.00", "balance": "3450.00" }
    ]
  }
}
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js + Express.js |
| Database | PostgreSQL |
| Auth | JWT (jsonwebtoken) |
| Validation | express-validator |
| ORM/Query | Raw SQL via pg |
| Testing | PowerShell test scripts |

---

## Project Structure

```
src/
├── db/
│   ├── migrations.sql      # Schema definitions
│   └── seed_transactions.sql
├── middleware/
│   ├── auth.js             # JWT verification
│   └── rbac.js             # Role enforcement
├── routes/
│   ├── auth.js
│   ├── users.js
│   ├── transactions.js
│   └── dashboard.js
└── index.js
```

---

<div align="center">

Built by [Saheel Mulgund](https://github.com/sahilmulgund) · [LinkedIn](https://www.linkedin.com/in/saheelmulgund)

</div>

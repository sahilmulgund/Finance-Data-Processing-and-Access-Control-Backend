-- src/db/migrations.sql
-- Run this file once to set up your entire database

-- ─── Enable UUID generation ───────────────────────────────────────────────────
-- PostgreSQL needs this extension to use gen_random_uuid()
-- It generates a random UUID like 'a3f8c21d-9b4e-4f1a-bc23-7d8e9f012345'
CREATE EXTENSION IF NOT EXISTS "pgcrypto";


-- ─── USERS TABLE ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (

  -- Primary key: UUID auto-generated on every insert
  id          UUID          PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Full name: max 100 characters, required
  name        VARCHAR(100)  NOT NULL,

  -- Email: max 150 characters, required, must be unique across all users
  email       VARCHAR(150)  NOT NULL UNIQUE,

  -- Password: stored as a bcrypt hash (always 60 chars), never plain text
  password    VARCHAR(255)  NOT NULL,

  -- Role: only 3 allowed values enforced by CHECK constraint
  role        VARCHAR(20)   NOT NULL DEFAULT 'viewer'
                            CHECK (role IN ('viewer', 'analyst', 'admin')),

  -- is_active: false means the account is deactivated (can't login)
  is_active   BOOLEAN       NOT NULL DEFAULT true,

  -- Timestamps: auto-set, never manually inserted
  created_at  TIMESTAMP     NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMP     NOT NULL DEFAULT NOW()
);


-- ─── TRANSACTIONS TABLE ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS transactions (

  -- Primary key
  id          UUID           PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Foreign key: links to users table
  -- ON DELETE CASCADE means: if a user is deleted, their transactions go too
  user_id     UUID           NOT NULL
                             REFERENCES users(id) ON DELETE CASCADE,

  -- Type: only income or expense allowed
  type        VARCHAR(10)    NOT NULL
                             CHECK (type IN ('income', 'expense')),

  -- Amount: precise decimal, must be positive
  amount      NUMERIC(12,2)  NOT NULL
                             CHECK (amount > 0),

  -- Category: e.g. "Salary", "Rent", "Food", "Transport"
  category    VARCHAR(100)   NOT NULL,

  -- Date: when the transaction actually happened (not when it was created)
  date        DATE           NOT NULL,

  -- Description: optional free-text note
  description TEXT,

  -- Soft delete: true means hidden, not permanently removed
  is_deleted  BOOLEAN        NOT NULL DEFAULT false,

  -- Timestamps
  created_at  TIMESTAMP      NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMP      NOT NULL DEFAULT NOW()
);


-- ─── INDEXES ──────────────────────────────────────────────────────────────────
-- Indexes make queries faster by creating a lookup table in the background
-- Without an index, PostgreSQL scans EVERY row to find matches (slow)
-- With an index, it jumps directly to matching rows (fast)

-- We'll frequently filter transactions by user_id
CREATE INDEX IF NOT EXISTS idx_transactions_user_id
  ON transactions(user_id);

-- We'll frequently filter by date range (e.g. this month's transactions)
CREATE INDEX IF NOT EXISTS idx_transactions_date
  ON transactions(date);

-- We'll frequently filter by type (income vs expense)
CREATE INDEX IF NOT EXISTS idx_transactions_type
  ON transactions(type);

-- We'll frequently filter by category (e.g. all "Food" transactions)
CREATE INDEX IF NOT EXISTS idx_transactions_category
  ON transactions(category);


-- ─── SEED: Default Admin User ─────────────────────────────────────────────────
-- Insert one admin user so you can login immediately after setup
-- Password is: admin123  (bcrypt hash below)
-- Generate a new hash at: https://bcrypt-generator.com (rounds: 10)
INSERT INTO users (name, email, password, role)
VALUES (
  'Admin User',
  'admin@finance.com',
  '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
  'admin'
)
ON CONFLICT (email) DO NOTHING;
-- ON CONFLICT means: if this email already exists, skip — don't throw an error
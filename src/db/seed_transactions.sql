-- src/db/seed_transactions.sql
-- Seed test transactions for the default admin user.
-- Run after migrations.sql so the users and transactions tables already exist.

WITH admin AS (
  SELECT id
  FROM users
  WHERE email = 'admin@finance.com'
)
INSERT INTO transactions (user_id, type, amount, category, date, description)
SELECT
  admin.id,
  v.type,
  v.amount,
  v.category,
  v.date,
  v.description
FROM admin
JOIN (VALUES
  ('income',  5000.00::numeric, 'Salary',    '2026-01-15'::date, 'January salary'),
  ('expense', 1200.00::numeric, 'Rent',      '2026-01-01'::date, 'Monthly rent'),
  ('expense',  350.00::numeric, 'Food',      '2026-01-20'::date, 'Groceries'),
  ('income',  1500.00::numeric, 'Freelance', '2026-02-05'::date, 'Web project'),
  ('expense',  200.00::numeric, 'Transport', '2026-02-10'::date, 'Monthly pass'),
  ('expense',   80.00::numeric, 'Food',      '2026-02-18'::date, 'Dining out'),
  ('income',  5000.00::numeric, 'Salary',    '2026-02-15'::date, 'February salary'),
  ('expense',  500.00::numeric, 'Utilities', '2026-03-01'::date, 'Electricity bill'),
  ('income',   800.00::numeric, 'Freelance', '2026-03-12'::date, 'Logo design'),
  ('expense',  150.00::numeric, 'Transport', '2026-03-20'::date, 'Fuel')
) AS v(type, amount, category, date, description) ON true
WHERE NOT EXISTS (
  SELECT 1
  FROM transactions t
  WHERE t.user_id = admin.id
    AND t.type = v.type
    AND t.amount = v.amount
    AND t.category = v.category
    AND t.date = v.date
    AND COALESCE(t.description, '') = COALESCE(v.description, '')
    AND t.is_deleted = false
);

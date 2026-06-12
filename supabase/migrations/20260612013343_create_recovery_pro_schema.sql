
/*
# RecoveryPro Management System - Full Schema

## Overview
Creates all tables needed for the RecoveryPro Management System.

## Tables Created
1. `employees` - Staff/employee records with contact info, position, salary
2. `file_submissions` - Documents/files submitted by employees
3. `account_inventory` - User accounts tracked for validity
4. `salary_records` - Monthly salary payment records
5. `revenue_records` - Revenue/income entries
6. `sales_records` - Sales transactions
7. `daily_accounts` - Daily income/expense ledger
8. `payment_tracking` - Payment transactions tracking
9. `notifications` - System notifications

## Security
- RLS enabled on all tables
- anon + authenticated access (single-tenant, no sign-in required)
*/

-- EMPLOYEES
CREATE TABLE IF NOT EXISTS employees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text,
  phone text,
  position text NOT NULL DEFAULT 'Staff',
  department text NOT NULL DEFAULT 'General',
  salary numeric(12,2) NOT NULL DEFAULT 0,
  join_date date NOT NULL DEFAULT CURRENT_DATE,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  notes text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE employees ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_employees" ON employees;
CREATE POLICY "anon_select_employees" ON employees FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_employees" ON employees;
CREATE POLICY "anon_insert_employees" ON employees FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_employees" ON employees;
CREATE POLICY "anon_update_employees" ON employees FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_employees" ON employees;
CREATE POLICY "anon_delete_employees" ON employees FOR DELETE TO anon, authenticated USING (true);

-- FILE SUBMISSIONS
CREATE TABLE IF NOT EXISTS file_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid REFERENCES employees(id) ON DELETE SET NULL,
  title text NOT NULL,
  file_type text NOT NULL DEFAULT 'Document',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'valid', 'invalid', 'reviewed')),
  description text,
  submitted_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE file_submissions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_file_submissions" ON file_submissions;
CREATE POLICY "anon_select_file_submissions" ON file_submissions FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_file_submissions" ON file_submissions;
CREATE POLICY "anon_insert_file_submissions" ON file_submissions FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_file_submissions" ON file_submissions;
CREATE POLICY "anon_update_file_submissions" ON file_submissions FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_file_submissions" ON file_submissions;
CREATE POLICY "anon_delete_file_submissions" ON file_submissions FOR DELETE TO anon, authenticated USING (true);

-- ACCOUNT INVENTORY
CREATE TABLE IF NOT EXISTS account_inventory (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_name text NOT NULL,
  account_type text NOT NULL DEFAULT 'Standard',
  balance numeric(12,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'valid' CHECK (status IN ('valid', 'invalid')),
  employee_id uuid REFERENCES employees(id) ON DELETE SET NULL,
  description text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE account_inventory ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_account_inventory" ON account_inventory;
CREATE POLICY "anon_select_account_inventory" ON account_inventory FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_account_inventory" ON account_inventory;
CREATE POLICY "anon_insert_account_inventory" ON account_inventory FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_account_inventory" ON account_inventory;
CREATE POLICY "anon_update_account_inventory" ON account_inventory FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_account_inventory" ON account_inventory;
CREATE POLICY "anon_delete_account_inventory" ON account_inventory FOR DELETE TO anon, authenticated USING (true);

-- SALARY RECORDS
CREATE TABLE IF NOT EXISTS salary_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid REFERENCES employees(id) ON DELETE CASCADE,
  amount numeric(12,2) NOT NULL DEFAULT 0,
  month int NOT NULL CHECK (month BETWEEN 1 AND 12),
  year int NOT NULL,
  status text NOT NULL DEFAULT 'due' CHECK (status IN ('due', 'paid')),
  paid_at timestamptz,
  notes text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE salary_records ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_salary_records" ON salary_records;
CREATE POLICY "anon_select_salary_records" ON salary_records FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_salary_records" ON salary_records;
CREATE POLICY "anon_insert_salary_records" ON salary_records FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_salary_records" ON salary_records;
CREATE POLICY "anon_update_salary_records" ON salary_records FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_salary_records" ON salary_records;
CREATE POLICY "anon_delete_salary_records" ON salary_records FOR DELETE TO anon, authenticated USING (true);

-- REVENUE RECORDS
CREATE TABLE IF NOT EXISTS revenue_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  amount numeric(12,2) NOT NULL DEFAULT 0,
  source text NOT NULL,
  category text NOT NULL DEFAULT 'General',
  date date NOT NULL DEFAULT CURRENT_DATE,
  description text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE revenue_records ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_revenue_records" ON revenue_records;
CREATE POLICY "anon_select_revenue_records" ON revenue_records FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_revenue_records" ON revenue_records;
CREATE POLICY "anon_insert_revenue_records" ON revenue_records FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_revenue_records" ON revenue_records;
CREATE POLICY "anon_update_revenue_records" ON revenue_records FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_revenue_records" ON revenue_records;
CREATE POLICY "anon_delete_revenue_records" ON revenue_records FOR DELETE TO anon, authenticated USING (true);

-- SALES RECORDS
CREATE TABLE IF NOT EXISTS sales_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product text NOT NULL,
  amount numeric(12,2) NOT NULL DEFAULT 0,
  quantity int NOT NULL DEFAULT 1,
  employee_id uuid REFERENCES employees(id) ON DELETE SET NULL,
  date date NOT NULL DEFAULT CURRENT_DATE,
  notes text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE sales_records ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_sales_records" ON sales_records;
CREATE POLICY "anon_select_sales_records" ON sales_records FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_sales_records" ON sales_records;
CREATE POLICY "anon_insert_sales_records" ON sales_records FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_sales_records" ON sales_records;
CREATE POLICY "anon_update_sales_records" ON sales_records FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_sales_records" ON sales_records;
CREATE POLICY "anon_delete_sales_records" ON sales_records FOR DELETE TO anon, authenticated USING (true);

-- DAILY ACCOUNTS
CREATE TABLE IF NOT EXISTS daily_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  date date NOT NULL DEFAULT CURRENT_DATE,
  income numeric(12,2) NOT NULL DEFAULT 0,
  expense numeric(12,2) NOT NULL DEFAULT 0,
  description text,
  category text NOT NULL DEFAULT 'General',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE daily_accounts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_daily_accounts" ON daily_accounts;
CREATE POLICY "anon_select_daily_accounts" ON daily_accounts FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_daily_accounts" ON daily_accounts;
CREATE POLICY "anon_insert_daily_accounts" ON daily_accounts FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_daily_accounts" ON daily_accounts;
CREATE POLICY "anon_update_daily_accounts" ON daily_accounts FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_daily_accounts" ON daily_accounts;
CREATE POLICY "anon_delete_daily_accounts" ON daily_accounts FOR DELETE TO anon, authenticated USING (true);

-- PAYMENT TRACKING
CREATE TABLE IF NOT EXISTS payment_tracking (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid REFERENCES employees(id) ON DELETE SET NULL,
  amount numeric(12,2) NOT NULL DEFAULT 0,
  payment_type text NOT NULL DEFAULT 'Transfer',
  date date NOT NULL DEFAULT CURRENT_DATE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed')),
  description text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE payment_tracking ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_payment_tracking" ON payment_tracking;
CREATE POLICY "anon_select_payment_tracking" ON payment_tracking FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_payment_tracking" ON payment_tracking;
CREATE POLICY "anon_insert_payment_tracking" ON payment_tracking FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_payment_tracking" ON payment_tracking;
CREATE POLICY "anon_update_payment_tracking" ON payment_tracking FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_payment_tracking" ON payment_tracking;
CREATE POLICY "anon_delete_payment_tracking" ON payment_tracking FOR DELETE TO anon, authenticated USING (true);

-- NOTIFICATIONS
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  message text NOT NULL,
  type text NOT NULL DEFAULT 'info' CHECK (type IN ('info', 'success', 'warning', 'error')),
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_notifications" ON notifications;
CREATE POLICY "anon_select_notifications" ON notifications FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_notifications" ON notifications;
CREATE POLICY "anon_insert_notifications" ON notifications FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_notifications" ON notifications;
CREATE POLICY "anon_update_notifications" ON notifications FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_notifications" ON notifications;
CREATE POLICY "anon_delete_notifications" ON notifications FOR DELETE TO anon, authenticated USING (true);

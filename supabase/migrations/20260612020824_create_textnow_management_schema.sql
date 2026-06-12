
/*
# TextNow Account Management System Schema

## Overview
Creates tables for managing TextNow account submissions, employee payments,
account sales tracking, and food bill management.

## New Tables
1. `daily_submissions` - Daily account pic submissions by employees
   - employee_id, submission_date, total/valid/invalid/back accounts, rate per account
   - Business logic: payment = valid_accounts × rate_per_account

2. `account_sales` - Records of selling accounts to buyers
   - sale_date, buyer_name, total_sold, good/bad/back counts, sale_rate
   - Business logic: revenue = total_sold × sale_rate

3. `employee_payments` - Payment records for employees
   - Links to employee, tracks paid/due status with date range coverage

4. `food_bills` - Employee food expense tracking
   - Per employee, per date, with description

## Modified Tables
- `employees`: added `default_rate` column (default rate per account for that employee)

## Security
- RLS enabled on all new tables
- Only authenticated users (admin) can access any data
- All 4 CRUD policies per table
*/

-- Add default rate to employees
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='employees' AND column_name='default_rate') THEN
    ALTER TABLE employees ADD COLUMN default_rate numeric(10,2) NOT NULL DEFAULT 10;
  END IF;
END $$;

-- DAILY SUBMISSIONS
CREATE TABLE IF NOT EXISTS daily_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  submission_date date NOT NULL,
  total_accounts integer NOT NULL DEFAULT 0,
  valid_accounts integer NOT NULL DEFAULT 0,
  invalid_accounts integer NOT NULL DEFAULT 0,
  back_accounts integer NOT NULL DEFAULT 0,
  rate_per_account numeric(10,2) NOT NULL DEFAULT 10,
  notes text,
  created_at timestamptz DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS daily_submissions_employee_date_idx ON daily_submissions(employee_id, submission_date);
CREATE INDEX IF NOT EXISTS daily_submissions_date_idx ON daily_submissions(submission_date);

ALTER TABLE daily_submissions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "auth_select_daily_submissions" ON daily_submissions;
CREATE POLICY "auth_select_daily_submissions" ON daily_submissions FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
DROP POLICY IF EXISTS "auth_insert_daily_submissions" ON daily_submissions;
CREATE POLICY "auth_insert_daily_submissions" ON daily_submissions FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);
DROP POLICY IF EXISTS "auth_update_daily_submissions" ON daily_submissions;
CREATE POLICY "auth_update_daily_submissions" ON daily_submissions FOR UPDATE TO authenticated USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);
DROP POLICY IF EXISTS "auth_delete_daily_submissions" ON daily_submissions;
CREATE POLICY "auth_delete_daily_submissions" ON daily_submissions FOR DELETE TO authenticated USING (auth.uid() IS NOT NULL);

-- ACCOUNT SALES
CREATE TABLE IF NOT EXISTS account_sales (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_date date NOT NULL,
  buyer_name text NOT NULL DEFAULT 'Buyer',
  total_sold integer NOT NULL DEFAULT 0,
  good_count integer NOT NULL DEFAULT 0,
  bad_count integer NOT NULL DEFAULT 0,
  back_count integer NOT NULL DEFAULT 0,
  sale_rate numeric(10,2) NOT NULL DEFAULT 0,
  notes text,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS account_sales_date_idx ON account_sales(sale_date);

ALTER TABLE account_sales ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "auth_select_account_sales" ON account_sales;
CREATE POLICY "auth_select_account_sales" ON account_sales FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
DROP POLICY IF EXISTS "auth_insert_account_sales" ON account_sales;
CREATE POLICY "auth_insert_account_sales" ON account_sales FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);
DROP POLICY IF EXISTS "auth_update_account_sales" ON account_sales;
CREATE POLICY "auth_update_account_sales" ON account_sales FOR UPDATE TO authenticated USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);
DROP POLICY IF EXISTS "auth_delete_account_sales" ON account_sales;
CREATE POLICY "auth_delete_account_sales" ON account_sales FOR DELETE TO authenticated USING (auth.uid() IS NOT NULL);

-- EMPLOYEE PAYMENTS
CREATE TABLE IF NOT EXISTS employee_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  amount numeric(12,2) NOT NULL DEFAULT 0,
  payment_date date NOT NULL DEFAULT CURRENT_DATE,
  for_date_start date,
  for_date_end date,
  status text NOT NULL DEFAULT 'due' CHECK (status IN ('due', 'paid')),
  paid_at timestamptz,
  notes text,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS employee_payments_employee_idx ON employee_payments(employee_id);
CREATE INDEX IF NOT EXISTS employee_payments_date_idx ON employee_payments(payment_date);
CREATE INDEX IF NOT EXISTS employee_payments_status_idx ON employee_payments(status);

ALTER TABLE employee_payments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "auth_select_employee_payments" ON employee_payments;
CREATE POLICY "auth_select_employee_payments" ON employee_payments FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
DROP POLICY IF EXISTS "auth_insert_employee_payments" ON employee_payments;
CREATE POLICY "auth_insert_employee_payments" ON employee_payments FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);
DROP POLICY IF EXISTS "auth_update_employee_payments" ON employee_payments;
CREATE POLICY "auth_update_employee_payments" ON employee_payments FOR UPDATE TO authenticated USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);
DROP POLICY IF EXISTS "auth_delete_employee_payments" ON employee_payments;
CREATE POLICY "auth_delete_employee_payments" ON employee_payments FOR DELETE TO authenticated USING (auth.uid() IS NOT NULL);

-- FOOD BILLS
CREATE TABLE IF NOT EXISTS food_bills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  bill_date date NOT NULL DEFAULT CURRENT_DATE,
  amount numeric(10,2) NOT NULL DEFAULT 0,
  description text,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS food_bills_employee_idx ON food_bills(employee_id);
CREATE INDEX IF NOT EXISTS food_bills_date_idx ON food_bills(bill_date);

ALTER TABLE food_bills ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "auth_select_food_bills" ON food_bills;
CREATE POLICY "auth_select_food_bills" ON food_bills FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
DROP POLICY IF EXISTS "auth_insert_food_bills" ON food_bills;
CREATE POLICY "auth_insert_food_bills" ON food_bills FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);
DROP POLICY IF EXISTS "auth_update_food_bills" ON food_bills;
CREATE POLICY "auth_update_food_bills" ON food_bills FOR UPDATE TO authenticated USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);
DROP POLICY IF EXISTS "auth_delete_food_bills" ON food_bills;
CREATE POLICY "auth_delete_food_bills" ON food_bills FOR DELETE TO authenticated USING (auth.uid() IS NOT NULL);

-- UPDATE existing tables RLS to require auth for employees too
DROP POLICY IF EXISTS "anon_select_employees" ON employees;
CREATE POLICY "auth_select_employees" ON employees FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
DROP POLICY IF EXISTS "anon_insert_employees" ON employees;
CREATE POLICY "auth_insert_employees" ON employees FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);
DROP POLICY IF EXISTS "anon_update_employees" ON employees;
CREATE POLICY "auth_update_employees" ON employees FOR UPDATE TO authenticated USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);
DROP POLICY IF EXISTS "anon_delete_employees" ON employees;
CREATE POLICY "auth_delete_employees" ON employees FOR DELETE TO authenticated USING (auth.uid() IS NOT NULL);

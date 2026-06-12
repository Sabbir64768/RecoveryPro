export interface Employee {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  status: 'active' | 'inactive';
  default_rate: number;
  created_at: string;
}

export interface DailySubmission {
  id: string;
  employee_id: string;
  submission_date: string;
  total_accounts: number;
  valid_accounts: number;
  invalid_accounts: number;
  back_accounts: number;
  rate_per_account: number;
  notes: string | null;
  created_at: string;
  employees?: { name: string; default_rate: number } | null;
}

export interface AccountSale {
  id: string;
  sale_date: string;
  buyer_name: string;
  total_sold: number;
  good_count: number;
  bad_count: number;
  back_count: number;
  sale_rate: number;
  notes: string | null;
  created_at: string;
}

export interface EmployeePayment {
  id: string;
  employee_id: string;
  amount: number;
  payment_date: string;
  for_date_start: string | null;
  for_date_end: string | null;
  status: 'due' | 'paid';
  paid_at: string | null;
  notes: string | null;
  created_at: string;
  employees?: { name: string } | null;
}

export interface FoodBill {
  id: string;
  employee_id: string;
  bill_date: string;
  amount: number;
  description: string | null;
  created_at: string;
  employees?: { name: string } | null;
}

export type Page =
  | 'dashboard'
  | 'employees'
  | 'daily-submissions'
  | 'account-sales'
  | 'payment-management'
  | 'food-bills'
  | 'reports'
  | 'settings';

/**
 * Application Constants for Quick POS
 */

export const EXPENSE_CATEGORIES = [
  'Rent',
  'Utilities',
  'Transport',
  'Supplies',
  'Food & Drinks',
  'Maintenance',
  'Salary',
  'Other',
];

export const PAYMENT_STATUSES = [
  { value: 'paid', label: 'Paid', color: 'text-green-600 bg-green-50' },
  { value: 'partial', label: 'Partially Paid', color: 'text-yellow-600 bg-yellow-50' },
  { value: 'due', label: 'Due', color: 'text-red-600 bg-red-50' },
];

export const LOW_STOCK_THRESHOLD = 5;
export const SYNC_REMINDER_THRESHOLD = 20;
export const SYNC_REMINDER_HOURS = 24;

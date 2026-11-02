/**
 * Formatting Utilities for Quick POS
 * Handles currency (BDT / ৳), dates, relative times, and date ranges.
 */

/**
 * Format amount as Bangladeshi Taka: '৳1,234.00'
 * Uses Intl.NumberFormat for 'en-IN' locale (Indian subcontinent grouping) with BDT currency,
 * replacing the 'BDT' symbol with '৳'.
 * If amount is null, undefined, or invalid number, returns '৳0.00'.
 *
 * @param {number|string|null|undefined} amount
 * @returns {string}
 */
export function formatTaka(amount) {
  if (amount === null || amount === undefined || amount === '') {
    return '৳0.00';
  }
  const num = Number(amount);
  if (isNaN(num)) {
    return '৳0.00';
  }

  const formatter = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'BDT',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  // Example output: "BDT 1,234.00" or "-BDT 1,234.00"
  // Replace BDT and any immediately following whitespace (including non-breaking space \u00A0) with ৳
  return formatter.format(num).replace(/BDT[\s\u00A0]*/g, '৳').trim();
}

/**
 * Format date string to readable format like 'Nov 2, 2026'
 *
 * @param {string|Date} dateString
 * @returns {string}
 */
export function formatDate(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return '';

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

/**
 * Format date string to readable datetime like 'Nov 2, 2026, 9:30 PM'
 *
 * @param {string|Date} dateString
 * @returns {string}
 */
export function formatDateTime(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return '';

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

/**
 * Format date string to short format: '02/11/2026' (DD/MM/YYYY)
 *
 * @param {string|Date} dateString
 * @returns {string}
 */
export function formatDateShort(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return '';

  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();

  return `${day}/${month}/${year}`;
}

/**
 * Check if the given date matches today's date
 *
 * @param {string|Date} dateString
 * @returns {boolean}
 */
export function isToday(dateString) {
  if (!dateString) return false;
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return false;

  const today = new Date();
  return (
    date.getDate() === today.getDate() &&
    date.getMonth() === today.getMonth() &&
    date.getFullYear() === today.getFullYear()
  );
}

/**
 * Get { start, end } Date range boundaries for: 'today', 'week', 'month', 'year'
 *
 * @param {'today'|'week'|'month'|'year'} period
 * @returns {{ start: Date, end: Date }}
 */
export function getDateRange(period) {
  const now = new Date();

  switch (period) {
    case 'today': {
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
      const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
      return { start, end };
    }
    case 'week': {
      // Start of current week (Sunday)
      const day = now.getDay();
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - day, 0, 0, 0, 0);
      const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() - day + 6, 23, 59, 59, 999);
      return { start, end };
    }
    case 'month': {
      const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      // Last day of current month
      const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
      return { start, end };
    }
    case 'year': {
      const start = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
      const end = new Date(now.getFullYear(), 11, 31, 23, 59, 59, 999);
      return { start, end };
    }
    default: {
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
      const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
      return { start, end };
    }
  }
}

/**
 * Format date string into human relative time: '2 hours ago', '3 days ago', etc.
 *
 * @param {string|Date} dateString
 * @returns {string}
 */
export function timeAgo(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return '';

  const now = new Date();
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (seconds < 45) {
    return 'just now';
  }

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) {
    return minutes === 1 ? '1 minute ago' : `${minutes} minutes ago`;
  }

  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return hours === 1 ? '1 hour ago' : `${hours} hours ago`;
  }

  const days = Math.floor(hours / 24);
  if (days < 30) {
    return days === 1 ? '1 day ago' : `${days} days ago`;
  }

  const months = Math.floor(days / 30);
  if (months < 12) {
    return months === 1 ? '1 month ago' : `${months} months ago`;
  }

  const years = Math.floor(months / 12);
  return years === 1 ? '1 year ago' : `${years} years ago`;
}

/**
 * Custom Hook: useExpenses
 * Manages daily expenses, categorization, and period-based filtering and totals.
 */

import { useState, useEffect, useCallback, useContext } from 'react';
import storage from '../services/storage.js';
import { AppContext } from '../context/AppContext.jsx';

export function useExpenses() {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const appContext = useContext(AppContext);

  // Reload expenses from localStorage, sorted by newest first
  const refresh = useCallback(() => {
    setLoading(true);
    const list = storage.getAll('expenses');
    list.sort(
      (a, b) =>
        new Date(b.expenseDate || b.createdAt) - new Date(a.expenseDate || a.createdAt)
    );
    setExpenses(list);
    setLoading(false);
  }, []);

  // Load expenses on mount
  useEffect(() => {
    refresh();
  }, [refresh]);

  // Add a new expense record
  const addExpense = useCallback(
    (data) => {
      const record = storage.add('expenses', {
        amount: Number(data.amount) || 0,
        category: data.category || 'Other',
        note: data.note?.trim() || '',
        expenseDate: data.expenseDate || new Date().toISOString(),
        ...data,
      });

      refresh();
      appContext?.refreshPendingCount?.();
      return record;
    },
    [refresh, appContext]
  );

  // Filter expenses by date range
  const getFilteredExpenses = useCallback(
    (startDate, endDate) => {
      const start = startDate ? new Date(startDate) : null;
      const end = endDate ? new Date(`${endDate}T23:59:59.999`) : null;

      return expenses.filter((exp) => {
        const date = new Date(exp.expenseDate || exp.createdAt);
        if (start && date < start) return false;
        if (end && date > end) return false;
        return true;
      });
    },
    [expenses]
  );

  // Get total expense amount within a date range (or all if not specified)
  const getTotalExpenses = useCallback(
    (startDate, endDate) => {
      const filtered = getFilteredExpenses(startDate, endDate);
      return filtered.reduce((sum, exp) => sum + (Number(exp.amount) || 0), 0);
    },
    [getFilteredExpenses]
  );

  return {
    expenses,
    loading,
    addExpense,
    getFilteredExpenses,
    getTotalExpenses,
    refresh,
  };
}

export default useExpenses;

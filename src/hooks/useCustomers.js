/**
 * Custom Hook: useCustomers
 * Manages customer database, debt/balance tracking, search, and ledger transactions.
 */

import { useState, useEffect, useCallback, useContext } from 'react';
import storage from '../services/storage.js';
import { AppContext } from '../context/AppContext.jsx';

export function useCustomers() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const appContext = useContext(AppContext);

  // Reload customers from localStorage
  const refresh = useCallback(() => {
    setLoading(true);
    const list = storage.getAll('customers');
    setCustomers(list);
    setLoading(false);
  }, []);

  // Load customers on mount
  useEffect(() => {
    refresh();
  }, [refresh]);

  // Find customer by id
  const getCustomer = useCallback(
    (id) => {
      return customers.find((c) => c.id === id) || storage.getById('customers', id);
    },
    [customers]
  );

  // Add a new customer
  const addCustomer = useCallback(
    (data) => {
      const record = storage.add('customers', {
        name: data.name?.trim() || '',
        phone: data.phone?.trim() || '',
        address: data.address?.trim() || '',
        balanceDue: Number(data.balanceDue) || 0,
        ...data,
      });

      refresh();
      appContext?.refreshPendingCount?.();
      return record;
    },
    [refresh, appContext]
  );

  // Update customer information or balance
  const updateCustomer = useCallback(
    (id, data) => {
      const sanitized = { ...data };
      if ('balanceDue' in sanitized) {
        sanitized.balanceDue = Number(sanitized.balanceDue) || 0;
      }

      const updated = storage.update('customers', id, sanitized);
      refresh();
      appContext?.refreshPendingCount?.();
      return updated;
    },
    [refresh, appContext]
  );

  // Search customers by name or phone number
  const searchCustomers = useCallback(
    (query) => {
      if (!query || !query.trim()) return customers;
      const q = query.toLowerCase().trim();
      return customers.filter(
        (c) =>
          c.name?.toLowerCase().includes(q) ||
          c.phone?.toLowerCase().includes(q)
      );
    },
    [customers]
  );

  // Get customer transaction history (sales and payments)
  const getCustomerTransactions = useCallback((customerId) => {
    const allSales = storage.getAll('sales');
    const customerSales = allSales
      .filter((s) => s.customerId === customerId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const allPayments = storage.getAll('payments');
    const customerPayments = allPayments
      .filter((p) => p.customerId === customerId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    return {
      sales: customerSales,
      payments: customerPayments,
    };
  }, []);

  return {
    customers,
    loading,
    getCustomer,
    addCustomer,
    updateCustomer,
    searchCustomers,
    getCustomerTransactions,
    refresh,
  };
}

export default useCustomers;

/**
 * Custom Hook: useSales
 * Handles point-of-sale transactions, stock verification, receipt generation, and sales history.
 */

import { useState, useEffect, useCallback, useContext } from 'react';
import storage from '../services/storage.js';
import { AppContext } from '../context/AppContext.jsx';
import { isToday } from '../utils/format.js';

export function useSales() {
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const appContext = useContext(AppContext);

  // Reload sales from localStorage, sorted by newest first
  const refresh = useCallback(() => {
    setLoading(true);
    const list = storage.getAll('sales');
    list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    setSales(list);
    setLoading(false);
  }, []);

  // Load sales on mount
  useEffect(() => {
    refresh();
  }, [refresh]);

  // Get a single sale with its associated items
  const getSale = useCallback((id) => {
    const sale = storage.getById('sales', id);
    if (!sale) return null;

    const allItems = storage.getAll('sale_items');
    const items = allItems.filter((item) => item.saleId === id);
    return { ...sale, items };
  }, []);

  /**
   * Create a new sale transaction:
   * 1. Validate all products have sufficient stock (throw error if not)
   * 2. Calculate totalAmount from items
   * 3. Create sale record in 'sales'
   * 4. Create sale_item records in 'sale_items'
   * 5. Decrement stockQty for each product in 'products'
   * 6. If customerId provided and paymentStatus != 'paid': increase customer.balanceDue by (totalAmount - amountPaid)
   * 7. Refresh pending count
   * 8. Return the created sale
   */
  const createSale = useCallback(
    ({
      items,
      customerId = null,
      customerName = '',
      customerPhone = '',
      amountPaid = 0,
      payments = [],
      paymentStatus = null,
    }) => {
      if (!Array.isArray(items) || items.length === 0) {
        throw new Error('Sale must contain at least one item.');
      }

      // Step 1: Validate all products have sufficient stock
      for (const item of items) {
        const product = storage.getById('products', item.productId);
        if (!product) {
          throw new Error(
            `Product not found: ${item.name || item.productName || item.productId}`
          );
        }
        const requestedQty = Number(item.quantity) || 1;
        const availableStock = Number(product.stockQty) || 0;
        if (availableStock < requestedQty) {
          throw new Error(
            `Insufficient stock for "${product.name}". Available: ${availableStock}, Requested: ${requestedQty}`
          );
        }
      }

      // Step 2: Calculate totalAmount from items
      const totalAmount = items.reduce((sum, item) => {
        const price = Number(item.price ?? item.sellPrice ?? item.unitPrice ?? 0);
        const qty = Number(item.quantity) || 1;
        return sum + price * qty;
      }, 0);

      const parsedAmountPaid = Number(amountPaid) || 0;
      const dueAmount = Math.max(0, totalAmount - parsedAmountPaid);

      // Determine payment status if not explicitly specified
      let resolvedStatus = paymentStatus;
      if (!resolvedStatus) {
        if (parsedAmountPaid >= totalAmount) {
          resolvedStatus = 'paid';
        } else if (parsedAmountPaid > 0) {
          resolvedStatus = 'partial';
        } else {
          resolvedStatus = 'due';
        }
      }

      // Resolve customer display name
      let resolvedCustomerName = customerName;
      let resolvedCustomerPhone = customerPhone;
      if (customerId && (!resolvedCustomerName || !resolvedCustomerPhone)) {
        const customer = storage.getById('customers', customerId);
        if (customer) {
          if (!resolvedCustomerName) resolvedCustomerName = customer.name;
          if (!resolvedCustomerPhone) resolvedCustomerPhone = customer.phone;
        }
      }
      if (!resolvedCustomerName) {
        resolvedCustomerName = 'Walking Customer';
      }

      // Step 3: Create sale record in 'sales'
      const saleRecord = storage.add('sales', {
        customerId: customerId || null,
        customerName: resolvedCustomerName,
        customerPhone: resolvedCustomerPhone || '',
        totalAmount,
        amountPaid: parsedAmountPaid,
        dueAmount,
        paymentStatus: resolvedStatus,
        itemCount: items.reduce((sum, it) => sum + (Number(it.quantity) || 1), 0),
        payments: payments.map(payment => ({ method: payment.method, amount: Number(payment.amount) || 0 })),
      });

      // Step 4: Create sale_item records in 'sale_items'
      const createdItems = [];
      for (const item of items) {
        const price = Number(item.price ?? item.sellPrice ?? item.unitPrice ?? 0);
        const qty = Number(item.quantity) || 1;
        const saleItem = storage.add('sale_items', {
          saleId: saleRecord.id,
          productId: item.productId,
          productName: item.name || item.productName || '',
          unitPrice: price,
          quantity: qty,
          unit: item.unit || 'pcs',
          totalPrice: price * qty,
        });
        createdItems.push(saleItem);
      }

      // Step 5: Decrement stockQty for each product in 'products'
      for (const item of items) {
        const product = storage.getById('products', item.productId);
        if (product) {
          const qty = Number(item.quantity) || 1;
          const currentStock = Number(product.stockQty) || 0;
          const newStock = Math.max(0, currentStock - qty);
          storage.update('products', product.id, { stockQty: newStock });
        }
      }

      // Step 6: If customerId provided and paymentStatus != 'paid': increase customer.balanceDue by (totalAmount - amountPaid)
      if (customerId && resolvedStatus !== 'paid') {
        const customer = storage.getById('customers', customerId);
        if (customer) {
          const unpaidAmount = Math.max(0, totalAmount - parsedAmountPaid);
          const currentDue = Number(customer.balanceDue) || 0;
          storage.update('customers', customerId, {
            balanceDue: currentDue + unpaidAmount,
          });
        }
      }

      // Step 7: Refresh pending count and sales list
      refresh();
      appContext?.refreshPendingCount?.();

      // Step 8: Return the created sale (with items attached)
      return {
        ...saleRecord,
        items: createdItems,
      };
    },
    [refresh, appContext]
  );

  // Get sales created today
  const getTodaySales = useCallback(() => {
    return sales.filter((sale) => isToday(sale.createdAt));
  }, [sales]);

  // Filter sales by date range
  const getFilteredSales = useCallback(
    (startDate, endDate) => {
      const start = startDate ? new Date(startDate) : null;
      const end = endDate ? new Date(`${endDate}T23:59:59.999`) : null;

      return sales.filter((sale) => {
        const date = new Date(sale.createdAt);
        if (start && date < start) return false;
        if (end && date > end) return false;
        return true;
      });
    },
    [sales]
  );

  return {
    sales,
    loading,
    getSale,
    createSale,
    getTodaySales,
    getFilteredSales,
    refresh,
  };
}

export default useSales;

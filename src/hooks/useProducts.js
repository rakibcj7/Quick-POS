/**
 * Custom Hook: useProducts
 * Handles product catalog management, stock levels, archiving, and search.
 */

import { useState, useEffect, useCallback, useMemo, useContext } from 'react';
import storage from '../services/storage.js';
import { AppContext } from '../context/AppContext.jsx';
import { LOW_STOCK_THRESHOLD } from '../utils/constants.js';

export function useProducts() {
  const [allProducts, setAllProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const appContext = useContext(AppContext);

  // Reload products from localStorage
  const refresh = useCallback(() => {
    setLoading(true);
    const list = storage.getAll('products');
    setAllProducts(list);
    setLoading(false);
  }, []);

  // Load products on mount
  useEffect(() => {
    refresh();
  }, [refresh]);

  // Active products (non-archived)
  const products = useMemo(() => {
    return allProducts.filter((p) => !p.archived);
  }, [allProducts]);

  // Products with low stock (active products where stockQty <= LOW_STOCK_THRESHOLD)
  const lowStockProducts = useMemo(() => {
    return products.filter((p) => Number(p.stockQty || 0) <= LOW_STOCK_THRESHOLD);
  }, [products]);

  // Find product by id
  const getProduct = useCallback(
    (id) => {
      return allProducts.find((p) => p.id === id) || storage.getById('products', id);
    },
    [allProducts]
  );

  // Add new product
  const addProduct = useCallback(
    (data) => {
      const record = storage.add('products', {
        name: data.name?.trim() || '',
        category: data.category || 'General',
        buyPrice: Number(data.buyPrice) || 0,
        sellPrice: Number(data.sellPrice) || 0,
        stockQty: Number(data.stockQty) || 0,
        unit: data.unit || 'pcs',
        barcode: data.barcode || '',
        archived: false,
        ...data,
      });

      refresh();
      appContext?.refreshPendingCount?.();
      return record;
    },
    [refresh, appContext]
  );

  // Update existing product
  const updateProduct = useCallback(
    (id, updates) => {
      const sanitized = { ...updates };
      if ('stockQty' in sanitized) sanitized.stockQty = Number(sanitized.stockQty) || 0;
      if ('buyPrice' in sanitized) sanitized.buyPrice = Number(sanitized.buyPrice) || 0;
      if ('sellPrice' in sanitized) sanitized.sellPrice = Number(sanitized.sellPrice) || 0;

      const updated = storage.update('products', id, sanitized);
      refresh();
      appContext?.refreshPendingCount?.();
      return updated;
    },
    [refresh, appContext]
  );

  // Archive a product (soft delete)
  const archiveProduct = useCallback(
    (id) => {
      return updateProduct(id, { archived: true });
    },
    [updateProduct]
  );

  // Filter products by search term (name, barcode, or category)
  const searchProducts = useCallback(
    (query) => {
      if (!query || !query.trim()) return products;
      const q = query.toLowerCase().trim();
      return products.filter(
        (p) =>
          p.name?.toLowerCase().includes(q) ||
          p.barcode?.toLowerCase().includes(q) ||
          p.category?.toLowerCase().includes(q)
      );
    },
    [products]
  );

  return {
    products,
    allProducts,
    lowStockProducts,
    loading,
    getProduct,
    addProduct,
    updateProduct,
    archiveProduct,
    searchProducts,
    refresh,
  };
}

export default useProducts;

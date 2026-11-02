import express from 'express';
import mongoose from 'mongoose';
import Shop from '../models/Shop.js';
import Product from '../models/Product.js';
import Customer from '../models/Customer.js';
import Sale from '../models/Sale.js';
import SaleItem from '../models/SaleItem.js';
import Payment from '../models/Payment.js';
import Expense from '../models/Expense.js';
import { requireAuth } from '../middleware/requireAuth.js';

const router = express.Router();

const ENTITY_CONFIGS = [
  {
    key: 'shop',
    model: Shop,
    resolveRecords: (body) => {
      const val = body.shop ?? body.shops;
      if (!val) return [];
      return Array.isArray(val) ? val : [val];
    }
  },
  {
    key: 'products',
    model: Product,
    resolveRecords: (body) => (Array.isArray(body.products) ? body.products : [])
  },
  {
    key: 'customers',
    model: Customer,
    resolveRecords: (body) => (Array.isArray(body.customers) ? body.customers : [])
  },
  {
    key: 'sales',
    model: Sale,
    resolveRecords: (body) => (Array.isArray(body.sales) ? body.sales : [])
  },
  {
    key: 'saleItems',
    model: SaleItem,
    resolveRecords: (body) => {
      const val = body.saleItems ?? body.sale_items;
      return Array.isArray(val) ? val : [];
    }
  },
  {
    key: 'payments',
    model: Payment,
    resolveRecords: (body) => (Array.isArray(body.payments) ? body.payments : [])
  },
  {
    key: 'expenses',
    model: Expense,
    resolveRecords: (body) => (Array.isArray(body.expenses) ? body.expenses : [])
  }
];

/**
 * POST /api/sync/upload
 * Bulk upserts local records to MongoDB
 */
router.post('/upload', requireAuth, async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        success: false,
        error: 'Database connection unavailable'
      });
    }

    const body = req.body || {};
    const uploaded = {};
    let total = 0;

    for (const config of ENTITY_CONFIGS) {
      const records = config.resolveRecords(body);
      uploaded[config.key] = 0;

      if (!records || records.length === 0) {
        continue;
      }

      const operations = records
        .map((record) => {
          const id = record._id || record.id;
          if (!id) return null;

          const doc = { ...record, _id: id, ownerId: req.userId };
          return {
            updateOne: {
              // Claim records from the pre-auth single-owner backup once, then keep each user's records isolated.
              filter: { _id: id, $or: [{ ownerId: req.userId }, { ownerId: { $exists: false } }] },
              update: { $set: doc },
              upsert: true
            }
          };
        })
        .filter(Boolean);

      if (operations.length > 0) {
        await config.model.bulkWrite(operations, { ordered: false });
        uploaded[config.key] = operations.length;
        total += operations.length;
      }
    }

    return res.json({
      success: true,
      uploaded,
      total,
      syncedAt: new Date().toISOString()
    });
  } catch (error) {
    console.error('Sync upload error:', error);
    return res.status(500).json({
      success: false,
      error: error.message || 'Failed to process sync upload'
    });
  }
});

/**
 * GET /api/sync/status
 * Check MongoDB connection status
 */
router.get('/status', (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  return res.status(connected ? 200 : 503).json({ connected });
});

export default router;

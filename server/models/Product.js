import mongoose from 'mongoose';

const productSchema = new mongoose.Schema({
  ownerId: { type: String, required: true, index: true },
  _id: String,
  name: { type: String, required: true },
  sellPrice: { type: Number, default: 0 },
  buyPrice: { type: Number, default: 0 },
  stockQty: { type: Number, default: 0 },
  lowStockThreshold: { type: Number, default: 5 },
  category: String,
  unit: String,
  barcode: String,
  archived: { type: Boolean, default: false },
  createdAt: Date,
  updatedAt: Date
}, { versionKey: false });

export default mongoose.models.Product || mongoose.model('Product', productSchema);

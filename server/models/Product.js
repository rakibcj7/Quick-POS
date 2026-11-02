import mongoose from 'mongoose';

const productSchema = new mongoose.Schema({
  _id: String,
  name: { type: String, required: true },
  sellingPrice: { type: Number, default: 0 },
  purchaseCost: { type: Number, default: 0 },
  stockQty: { type: Number, default: 0 },
  lowStockThreshold: { type: Number, default: 5 },
  archived: { type: Boolean, default: false },
  createdAt: Date,
  updatedAt: Date
}, { versionKey: false });

export default mongoose.models.Product || mongoose.model('Product', productSchema);

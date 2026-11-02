import mongoose from 'mongoose';

const saleItemSchema = new mongoose.Schema({
  ownerId: { type: String, required: true, index: true },
  _id: String,
  saleId: { type: String, required: true },
  productId: { type: String, required: true },
  productName: String,
  unitPrice: { type: Number, default: 0 },
  quantity: { type: Number, default: 0 },
  totalPrice: { type: Number, default: 0 }
}, { versionKey: false });

export default mongoose.models.SaleItem || mongoose.model('SaleItem', saleItemSchema);

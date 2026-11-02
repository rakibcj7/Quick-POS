import mongoose from 'mongoose';

const shopSchema = new mongoose.Schema({
  ownerId: { type: String, required: true, index: true },
  _id: String,
  name: { type: String, required: true },
  currency: { type: String, default: 'BDT' },
  createdAt: Date,
  updatedAt: Date
}, { versionKey: false });

export default mongoose.models.Shop || mongoose.model('Shop', shopSchema);

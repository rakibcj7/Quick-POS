import mongoose from 'mongoose';

const customerSchema = new mongoose.Schema({
  ownerId: { type: String, required: true, index: true },
  _id: String,
  name: { type: String, required: true },
  phone: String,
  address: String,
  balanceDue: { type: Number, default: 0 },
  createdAt: Date,
  updatedAt: Date
}, { versionKey: false });

export default mongoose.models.Customer || mongoose.model('Customer', customerSchema);

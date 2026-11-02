import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema({
  ownerId: { type: String, required: true, index: true },
  _id: String,
  customerId: { type: String, required: true },
  amount: { type: Number, required: true },
  note: String,
  createdAt: Date,
  updatedAt: Date
}, { versionKey: false });

export default mongoose.models.Payment || mongoose.model('Payment', paymentSchema);

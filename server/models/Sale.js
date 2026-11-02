import mongoose from 'mongoose';

const saleSchema = new mongoose.Schema({
  ownerId: { type: String, required: true, index: true },
  _id: String,
  customerId: String,
  customerName: String,
  customerPhone: String,
  totalAmount: { type: Number, default: 0 },
  amountPaid: { type: Number, default: 0 },
  dueAmount: { type: Number, default: 0 },
  itemCount: { type: Number, default: 0 },
  paymentStatus: {
    type: String,
    enum: ['paid', 'partial', 'due'],
    default: 'paid'
  },
  createdAt: Date,
  updatedAt: Date
}, { versionKey: false });

export default mongoose.models.Sale || mongoose.model('Sale', saleSchema);

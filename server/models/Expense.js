import mongoose from 'mongoose';

const expenseSchema = new mongoose.Schema({
  ownerId: { type: String, required: true, index: true },
  _id: String,
  amount: { type: Number, required: true },
  category: { type: String, required: true },
  note: String,
  expenseDate: { type: Date, required: true },
  createdAt: Date,
  updatedAt: Date
}, { versionKey: false });

export default mongoose.models.Expense || mongoose.model('Expense', expenseSchema);

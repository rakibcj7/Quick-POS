import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  name: { type: String, required: true, trim: true },
  passwordHash: { type: String, select: false },
  googleSub: { type: String, unique: true, sparse: true },
  createdAt: { type: Date, default: Date.now }
}, { versionKey: false });

export default mongoose.models.User || mongoose.model('User', userSchema);

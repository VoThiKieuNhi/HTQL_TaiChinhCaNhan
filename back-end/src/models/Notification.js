import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  key: { type: String, required: true },
  type: { type: String, enum: ['budgetWarning', 'budgetExceeded', 'goalProgress', 'goalCompleted', 'reminder'], required: true },
  message: { type: String, required: true },
  href: { type: String, required: true },
  readAt: { type: Date, default: null },
  deletedAt: { type: Date, default: null },
}, { timestamps: true });
// Keep a deletion tombstone so dismissing a warning never recreates it.
schema.index({ user: 1, key: 1 }, { unique: true });
schema.index({ user: 1, createdAt: -1 });
export default mongoose.model('Notification', schema);

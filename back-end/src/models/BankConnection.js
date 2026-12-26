import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  provider: { type: String, enum: ['sepay'], default: 'sepay' },
  environment: { type: String, enum: ['test'], default: 'test' },
  bank: { type: String, required: true, maxlength: 100 },
  accountName: { type: String, required: true, maxlength: 100 },
  accountNumber: { type: String, required: true, maxlength: 50, select: false },
  active: { type: Boolean, default: true },
  lastSyncAt: { type: Date, default: null },
}, { timestamps: true });
schema.index({ user: 1, provider: 1, environment: 1, bank: 1, accountNumber: 1 }, { unique: true, partialFilterExpression: { active: true } });
export default mongoose.model('BankConnection', schema);

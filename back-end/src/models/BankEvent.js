import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  connection: { type: mongoose.Schema.Types.ObjectId, ref: 'BankConnection', required: true },
  provider: { type: String, enum: ['sepay'], default: 'sepay' },
  environment: { type: String, enum: ['test'], default: 'test' },
  providerEventId: { type: String, required: true, maxlength: 100 },
  type: { type: String, enum: ['income', 'expense'], required: true },
  amount: { type: Number, required: true, min: 0.01 },
  date: { type: Date, required: true },
  note: { type: String, default: '', maxlength: 500 },
  reference: { type: String, default: '', maxlength: 100 },
  status: { type: String, enum: ['pending', 'processing', 'imported', 'internal', 'ignored'], default: 'pending' },
  reviewAction: { type: String, enum: ['import', 'internal', 'ignored'], default: null },
  reviewCategory: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null },
  transaction: { type: mongoose.Schema.Types.ObjectId, ref: 'Transaction', default: null },
}, { timestamps: true });
schema.index({ user: 1, provider: 1, environment: 1, providerEventId: 1 }, { unique: true });
export default mongoose.model('BankEvent', schema);

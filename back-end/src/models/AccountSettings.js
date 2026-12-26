import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', unique: true, required: true },
  theme: { type: String, enum: ['light', 'dark', 'system'], default: 'light' },
  accent: { type: String, enum: ['blue', 'green', 'purple', 'pink'], default: 'blue' },
  currency: { type: String, enum: ['VND', 'USD', 'EUR'], default: 'VND' },
  locale: { type: String, enum: ['vi-VN', 'en-US', 'de-DE'], default: 'vi-VN' },
  grouping: { type: Boolean, default: true },
  symbolPosition: { type: String, enum: ['before', 'after'], default: 'after' },
  pageSize: { type: Number, enum: [5, 10, 20, 50], default: 10 },
  notifications: {
    budgetWarning: { type: Boolean, default: true },
    budgetExceeded: { type: Boolean, default: true },
    goalProgress: { type: Boolean, default: true },
    goalCompleted: { type: Boolean, default: true },
    reminder: { type: Boolean, default: true },
  },
}, { timestamps: true });
export default mongoose.model('AccountSettings', schema);

import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  _id: String,
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  purpose: { type: String, enum: ['reset', 'email-change'], required: true },
  email: String,
  originalEmail: String,
  codeHash: String,
  oldCodeHash: String,
  attempts: { type: Number, default: 0 },
  consumedAt: { type: Date, default: null },
  grantHash: { type: String, default: null },
  grantExpiresAt: Date,
  tokenVersion: { type: Number, default: 0 },
  expiresAt: { type: Date, required: true },
  cleanupAt: { type: Date, required: true, index: { expires: 0 } },
}, { timestamps: true });
export default mongoose.model('EmailChallenge', schema);

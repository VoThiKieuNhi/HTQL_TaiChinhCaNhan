import mongoose from 'mongoose';

const fundingSchema = new mongoose.Schema({
  amount: { type: Number, required: true, min: 0.01 },
  date: { type: Date, required: true },
  note: { type: String, trim: true, maxlength: 500, default: '' },
  createdAt: { type: Date, default: Date.now },
});
const financialGoalSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  description: { type: String, trim: true, maxlength: 500, default: '' },
  targetAmount: { type: Number, required: true, min: 0.01 },
  currentAmount: { type: Number, default: 0, min: 0 },
  priority: { type: Boolean, default: false },
  completedAt: { type: Date, default: null },
  fundingHistory: { type: [fundingSchema], default: [] },
  deadline: { type: Date, default: null },
  status: { type: String, enum: ['active', 'completed'], default: 'active' },
}, { timestamps: true });

financialGoalSchema.pre('validate', function () {
  if (this.currentAmount >= this.targetAmount && !this.completedAt) this.completedAt = new Date();
  this.status = this.currentAmount >= this.targetAmount ? 'completed' : 'active';
});

export default mongoose.model('FinancialGoal', financialGoalSchema);

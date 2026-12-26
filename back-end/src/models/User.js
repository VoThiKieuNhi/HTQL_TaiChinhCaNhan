import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    deletionRequestedAt: { type: Date, default: null },
    birthday: { type: Date, default: null },
    phone: { type: String, default: '', maxlength: 25 },
    address: { type: String, default: '', maxlength: 300 },
    occupation: { type: String, default: '', maxlength: 100 },
    estimatedIncome: { type: Number, default: null, min: 0 },
    emailVerified: { type: Boolean, default: false },
    tokenVersion: { type: Number, default: 0 },
    pendingEmail: { type: String, default: null },
    emailChangeId: { type: String, default: null },
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
    },
    password: {
      type: String,
      required: [function () { return this.provider !== 'google'; }, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    googleId: { type: String, default: null },
    avatar: { type: String, default: null },
    provider: { type: String, enum: ['local', 'google'], default: 'local' },
    role: {
      type: String,
      enum: ['admin', 'user'],
      default: 'user',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    createdAt: true,
    updatedAt: false,
  }
);

// Only populated Google IDs must be unique; existing local accounts use null.
userSchema.index({ googleId: 1 }, { unique: true, partialFilterExpression: { googleId: { $type: 'string' } } });

userSchema.pre('save', async function (next) {
  if (!this.isModified('password') || !this.password) {
    return next();
  }

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  if (!this.password || typeof candidatePassword !== 'string') return false;
  return bcrypt.compare(candidatePassword, this.password);
};

const User = mongoose.model('User', userSchema);

export default User;

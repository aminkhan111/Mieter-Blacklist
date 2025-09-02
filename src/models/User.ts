import mongoose, { Document, Schema } from 'mongoose';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

export interface IUser extends Document {
  username?: string; // Make username optional
  email: string;
  password?: string; // Make password optional for initial creation
  role: 'superadmin' | 'admin' | 'company';
  companyName?: string; // Add company name field
  createdAt: Date;
  // Password reset fields
  passwordResetToken?: string;
  passwordResetExpires?: Date;
  isActive: boolean; // Account activation status
  comparePassword(candidatePassword: string): Promise<boolean>;
  generatePasswordResetToken(): string;
  clearPasswordResetToken(): void;
}

const UserSchema = new Schema<IUser>({
  username: {
    type: String,
    required: false, // Make username optional
    unique: true,
    sparse: true, // Allow multiple null values
    trim: true,
    minlength: [3, 'Username must be at least 3 characters long'],
    maxlength: [30, 'Username cannot exceed 30 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    trim: true,
    lowercase: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  password: {
    type: String,
    required: false, // Make password optional for initial creation
    minlength: [6, 'Password must be at least 6 characters long']
  },
  role: {
    type: String,
    enum: ['superadmin', 'admin', 'company'],
    default: 'company',
    required: true
  },
  companyName: {
    type: String,
    trim: true,
    maxlength: [100, 'Company name cannot exceed 100 characters']
  },
  // Password reset fields
  passwordResetToken: {
    type: String,
    required: false
  },
  passwordResetExpires: {
    type: Date,
    required: false
  },
  isActive: {
    type: Boolean,
    default: false // New users are inactive until they set their password
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Hash password before saving
UserSchema.pre('save', async function (next) {
  if (!this.isModified('password') || !this.password) return next();

  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error as Error);
  }
});

// Compare password method
UserSchema.methods.comparePassword = async function (candidatePassword: string): Promise<boolean> {
  if (!this.password) return false;
  return bcrypt.compare(candidatePassword, this.password);
};

// Generate password reset token
UserSchema.methods.generatePasswordResetToken = function (): string {
  const resetToken = crypto.randomBytes(32).toString('hex');

  this.passwordResetToken = crypto.createHash('sha256').update(resetToken).digest('hex');
  this.passwordResetExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

  return resetToken;
};

// Clear password reset token
UserSchema.methods.clearPasswordResetToken = function (): void {
  this.passwordResetToken = undefined;
  this.passwordResetExpires = undefined;
};

// Indexes are automatically created for unique fields

export default mongoose.models.User || mongoose.model<IUser>('User', UserSchema);

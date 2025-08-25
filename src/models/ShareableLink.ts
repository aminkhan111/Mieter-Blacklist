import mongoose, { Schema, Document } from 'mongoose';

export interface IShareableLink extends Document {
  _id: string;
  linkId: string; // Unique identifier for the link
  name: string; // Human-readable name for the link
  description?: string; // Optional description
  createdBy: mongoose.Types.ObjectId; // User who created the link
  permissions: {
    canSearch: boolean;
    canAdd: boolean;
    canDelete: boolean; // Always false for shareable links
  };
  expiresAt?: Date; // Optional expiration date
  isActive: boolean; // Can be disabled without deleting
  accessCount: number; // Track how many times it's been used
  lastAccessedAt?: Date; // When it was last used
  createdAt: Date;
  updatedAt: Date;
}

const ShareableLinkSchema = new Schema<IShareableLink>({
  linkId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  description: {
    type: String,
    trim: true,
    maxlength: 500
  },
  createdBy: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  permissions: {
    canSearch: {
      type: Boolean,
      default: true
    },
    canAdd: {
      type: Boolean,
      default: true
    },
    canDelete: {
      type: Boolean,
      default: false // Always false for security
    }
  },
  expiresAt: {
    type: Date,
    default: null
  },
  isActive: {
    type: Boolean,
    default: true
  },
  accessCount: {
    type: Number,
    default: 0
  },
  lastAccessedAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

// Index for efficient queries
ShareableLinkSchema.index({ linkId: 1, isActive: 1 });
ShareableLinkSchema.index({ createdBy: 1 });
ShareableLinkSchema.index({ expiresAt: 1 });

// Method to check if link is valid
ShareableLinkSchema.methods.isValid = function(): boolean {
  if (!this.isActive) return false;
  if (this.expiresAt && this.expiresAt < new Date()) return false;
  return true;
};

// Method to increment access count
ShareableLinkSchema.methods.recordAccess = async function(): Promise<void> {
  this.accessCount += 1;
  this.lastAccessedAt = new Date();
  await this.save();
};

export default mongoose.models.ShareableLink || mongoose.model<IShareableLink>('ShareableLink', ShareableLinkSchema);

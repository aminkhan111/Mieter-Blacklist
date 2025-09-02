import mongoose, { Document, Schema } from 'mongoose';

export interface ICustomer extends Document {
  fullName: string;
  mobileNumber: string;
  idNumber: string;
  photoUrl: string;
  photoUrls?: string[]; // Array of photo URLs for multiple photos
  credibility: 'Bad';
  notes: string;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  // Approval system fields
  approvalStatus: 'pending' | 'approved' | 'rejected';
  approvedBy?: mongoose.Types.ObjectId;
  approvedAt?: Date;
  rejectionReason?: string;
}

const CustomerSchema = new Schema<ICustomer>({
  fullName: {
    type: String,
    required: [true, 'Full name is required'],
    trim: true,
    minlength: [2, 'Full name must be at least 2 characters long'],
    maxlength: [100, 'Full name cannot exceed 100 characters']
  },
  mobileNumber: {
    type: String,
    required: [true, 'Mobile number is required'],
    trim: true,
    match: [/^[\+]?[0-9\s\-\(\)]{10,15}$/, 'Please enter a valid mobile number']
  },
  idNumber: {
    type: String,
    required: [true, 'ID number is required'],
    trim: true,
    minlength: [5, 'ID number must be at least 5 characters long'],
    maxlength: [20, 'ID number cannot exceed 20 characters']
  },
  photoUrl: {
    type: String,
    required: [true, 'Photo is required'],
    trim: true
  },
  photoUrls: {
    type: [String],
    default: [],
    validate: {
      validator: function(v: string[]) {
        return v.length <= 10; // Limit to 10 photos maximum
      },
      message: 'Maximum 10 photos allowed'
    }
  },
  credibility: {
    type: String,
    enum: ['Bad'],
    default: 'Bad',
    required: true
  },
  notes: {
    type: String,
    required: [true, 'Notes are required'],
    trim: true,
    minlength: [10, 'Notes must be at least 10 characters long'],
    maxlength: [1000, 'Notes cannot exceed 1000 characters']
  },
  createdBy: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  // Approval system fields
  approvalStatus: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending',
    required: true
  },
  approvedBy: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: false
  },
  approvedAt: {
    type: Date,
    required: false
  },
  rejectionReason: {
    type: String,
    trim: true,
    maxlength: [500, 'Rejection reason cannot exceed 500 characters'],
    required: false
  }
});

// Create indexes for efficient searching
CustomerSchema.index({ fullName: 'text' });
CustomerSchema.index({ mobileNumber: 1 });
CustomerSchema.index({ idNumber: 1 });
CustomerSchema.index({ createdBy: 1 });
CustomerSchema.index({ createdAt: -1 });
CustomerSchema.index({ approvalStatus: 1 });
CustomerSchema.index({ approvedBy: 1 });
CustomerSchema.index({ approvedAt: -1 });

// Compound index for search optimization
CustomerSchema.index({ 
  fullName: 'text', 
  mobileNumber: 'text', 
  idNumber: 'text' 
});

export default mongoose.models.Customer || mongoose.model<ICustomer>('Customer', CustomerSchema);

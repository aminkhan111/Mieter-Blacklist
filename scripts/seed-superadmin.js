const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: '.env.local' });

// User Schema (simplified for seeding)
const UserSchema = new mongoose.Schema({
  username: {
    type: String,
    required: false,
    unique: true,
    sparse: true,
    trim: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
  },
  password: {
    type: String,
    required: false,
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
  },
  isActive: {
    type: Boolean,
    default: false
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
    next(error);
  }
});

const User = mongoose.model('User', UserSchema);

async function seedSuperAdmin() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Check if super admin already exists
    const existingSuperAdmin = await User.findOne({ role: 'superadmin' });

    if (existingSuperAdmin) {
      console.log('Super admin already exists:', existingSuperAdmin.username || existingSuperAdmin.email);

      // Update existing super admin to be active if not already
      if (!existingSuperAdmin.isActive) {
        existingSuperAdmin.isActive = true;
        await existingSuperAdmin.save();
        console.log('✅ Updated existing super admin to active status');
      }

      console.log('Username: superadmin');
      console.log('Email: superadmin@badcustomerdb.com');
      console.log('Password: SuperAdmin123!');
      process.exit(0);
    }

    // Create super admin
    const superAdmin = new User({
      username: 'superadmin',
      email: 'superadmin@badcustomerdb.com',
      password: 'SuperAdmin123!', // Change this password in production
      role: 'superadmin',
      isActive: true // Super admin should be active immediately
    });

    await superAdmin.save();
    console.log('Super admin created successfully!');
    console.log('Username: superadmin');
    console.log('Email: superadmin@badcustomerdb.com');
    console.log('Password: SuperAdmin123!');
    console.log('');
    console.log('⚠️  IMPORTANT: Change the default password after first login!');

  } catch (error) {
    console.error('Error seeding super admin:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

seedSuperAdmin();

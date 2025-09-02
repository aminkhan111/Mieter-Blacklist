const mongoose = require('mongoose');
require('dotenv').config({ path: '.env.local' });

// User Schema (simplified for checking)
const UserSchema = new mongoose.Schema({
  username: String,
  email: String,
  password: String,
  role: String,
  isActive: Boolean,
  createdAt: Date
});

const User = mongoose.model('User', UserSchema);

async function checkSuperAdmin() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Find super admin
    const superAdmin = await User.findOne({ role: 'superadmin' });
    
    if (!superAdmin) {
      console.log('❌ No super admin found!');
      return;
    }

    console.log('🔍 Super Admin Status:');
    console.log('Username:', superAdmin.username);
    console.log('Email:', superAdmin.email);
    console.log('Role:', superAdmin.role);
    console.log('Has Password:', !!superAdmin.password);
    console.log('Is Active:', superAdmin.isActive);
    console.log('Created At:', superAdmin.createdAt);

    // If super admin is not active, activate it
    if (!superAdmin.isActive) {
      console.log('\n🔧 Activating super admin...');
      superAdmin.isActive = true;
      await superAdmin.save();
      console.log('✅ Super admin activated!');
    } else {
      console.log('\n✅ Super admin is already active');
    }

  } catch (error) {
    console.error('Error checking super admin:', error);
  } finally {
    await mongoose.disconnect();
    console.log('\nDisconnected from MongoDB');
  }
}

checkSuperAdmin();

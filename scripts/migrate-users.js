const mongoose = require('mongoose');
require('dotenv').config({ path: '.env.local' });

// User Schema (simplified for migration)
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

const User = mongoose.model('User', UserSchema);

async function migrateUsers() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Find all users that don't have the isActive field or have it set to undefined/null
    const usersToUpdate = await User.find({
      $or: [
        { isActive: { $exists: false } },
        { isActive: null },
        { isActive: undefined }
      ]
    });

    console.log(`Found ${usersToUpdate.length} users to migrate`);

    if (usersToUpdate.length === 0) {
      console.log('No users need migration');
      return;
    }

    let updatedCount = 0;

    for (const user of usersToUpdate) {
      // Set isActive based on role and whether they have a password
      let shouldBeActive = false;

      if (user.role === 'superadmin') {
        // Super admins should always be active
        shouldBeActive = true;
      } else if (user.password) {
        // Users with passwords should be active (they were created before the new system)
        shouldBeActive = true;
      } else {
        // Users without passwords should remain inactive until they set their password
        shouldBeActive = false;
      }

      user.isActive = shouldBeActive;
      await user.save();
      updatedCount++;

      console.log(`✅ Updated user: ${user.email} (${user.role}) - Active: ${shouldBeActive}`);
    }

    console.log(`\n🎉 Migration completed! Updated ${updatedCount} users.`);

  } catch (error) {
    console.error('Error during migration:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

migrateUsers();

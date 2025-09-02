const mongoose = require('mongoose');
require('dotenv').config({ path: '.env.local' });

async function fixIndexes() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    const db = mongoose.connection.db;
    const usersCollection = db.collection('users');

    console.log('🔍 Checking current indexes...');
    
    // Get current indexes
    const indexes = await usersCollection.indexes();
    console.log('Current indexes:', indexes.map(idx => ({ name: idx.name, key: idx.key, sparse: idx.sparse })));

    // Check if username index exists and if it's sparse
    const usernameIndex = indexes.find(idx => idx.key && idx.key.username);
    
    if (usernameIndex) {
      console.log('Found username index:', usernameIndex);
      
      if (!usernameIndex.sparse) {
        console.log('🔧 Username index is not sparse. Fixing...');
        
        // Drop the existing username index
        try {
          await usersCollection.dropIndex('username_1');
          console.log('✅ Dropped old username index');
        } catch (error) {
          console.log('Note: Could not drop username index (might not exist):', error.message);
        }
        
        // Create new sparse unique index for username
        await usersCollection.createIndex(
          { username: 1 }, 
          { 
            unique: true, 
            sparse: true,
            name: 'username_1'
          }
        );
        console.log('✅ Created new sparse unique index for username');
      } else {
        console.log('✅ Username index is already sparse');
      }
    } else {
      console.log('🔧 No username index found. Creating sparse unique index...');
      await usersCollection.createIndex(
        { username: 1 }, 
        { 
          unique: true, 
          sparse: true,
          name: 'username_1'
        }
      );
      console.log('✅ Created sparse unique index for username');
    }

    // Verify the fix by checking indexes again
    console.log('\n🔍 Verifying indexes after fix...');
    const newIndexes = await usersCollection.indexes();
    const newUsernameIndex = newIndexes.find(idx => idx.key && idx.key.username);
    
    if (newUsernameIndex) {
      console.log('Username index after fix:', {
        name: newUsernameIndex.name,
        key: newUsernameIndex.key,
        unique: newUsernameIndex.unique,
        sparse: newUsernameIndex.sparse
      });
    }

    console.log('\n🎉 Index fix completed successfully!');

  } catch (error) {
    console.error('❌ Error fixing indexes:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

fixIndexes();

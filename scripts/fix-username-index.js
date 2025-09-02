const { MongoClient } = require('mongodb');
require('dotenv').config({ path: '.env.local' });

async function fixUsernameIndex() {
  const client = new MongoClient(process.env.MONGODB_URI);
  
  try {
    await client.connect();
    console.log('Connected to MongoDB');
    
    const db = client.db();
    const usersCollection = db.collection('users');
    
    console.log('🔍 Checking current indexes...');
    const indexes = await usersCollection.indexes();
    console.log('Current indexes:', indexes.map(idx => ({ 
      name: idx.name, 
      key: idx.key, 
      unique: idx.unique,
      sparse: idx.sparse 
    })));
    
    // Try to drop the problematic username index
    try {
      console.log('🗑️ Dropping username_1 index...');
      await usersCollection.dropIndex('username_1');
      console.log('✅ Successfully dropped username_1 index');
    } catch (error) {
      console.log('Note: username_1 index might not exist:', error.message);
    }
    
    // Create a new sparse unique index for username
    console.log('🔧 Creating new sparse unique index for username...');
    await usersCollection.createIndex(
      { username: 1 },
      { 
        unique: true, 
        sparse: true,
        name: 'username_1_sparse'
      }
    );
    console.log('✅ Created new sparse unique index: username_1_sparse');
    
    // Verify the new indexes
    console.log('\n🔍 Verifying new indexes...');
    const newIndexes = await usersCollection.indexes();
    console.log('New indexes:', newIndexes.map(idx => ({ 
      name: idx.name, 
      key: idx.key, 
      unique: idx.unique,
      sparse: idx.sparse 
    })));
    
    console.log('\n🎉 Username index fix completed!');
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await client.close();
    console.log('Disconnected from MongoDB');
  }
}

fixUsernameIndex();

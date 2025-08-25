// Simple test script to validate the Bad Customer Database System
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: '.env.local' });

// Test configuration
const TEST_CONFIG = {
  MONGODB_URI: process.env.MONGODB_URI,
  JWT_SECRET: process.env.JWT_SECRET,
  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET
};

// Test results
let testResults = {
  passed: 0,
  failed: 0,
  tests: []
};

function logTest(name, passed, message = '') {
  const status = passed ? '✅ PASS' : '❌ FAIL';
  console.log(`${status}: ${name}${message ? ' - ' + message : ''}`);
  
  testResults.tests.push({ name, passed, message });
  if (passed) {
    testResults.passed++;
  } else {
    testResults.failed++;
  }
}

async function testEnvironmentVariables() {
  console.log('\n🔧 Testing Environment Variables...');
  
  logTest('MongoDB URI', !!TEST_CONFIG.MONGODB_URI, 
    TEST_CONFIG.MONGODB_URI ? 'Configured' : 'Missing MONGODB_URI');
  
  logTest('JWT Secret', !!TEST_CONFIG.JWT_SECRET, 
    TEST_CONFIG.JWT_SECRET ? 'Configured' : 'Missing JWT_SECRET');
  
  logTest('Cloudinary Cloud Name', !!TEST_CONFIG.CLOUDINARY_CLOUD_NAME, 
    TEST_CONFIG.CLOUDINARY_CLOUD_NAME ? 'Configured' : 'Missing CLOUDINARY_CLOUD_NAME');
  
  logTest('Cloudinary API Key', !!TEST_CONFIG.CLOUDINARY_API_KEY, 
    TEST_CONFIG.CLOUDINARY_API_KEY ? 'Configured' : 'Missing CLOUDINARY_API_KEY');
  
  logTest('Cloudinary API Secret', !!TEST_CONFIG.CLOUDINARY_API_SECRET, 
    TEST_CONFIG.CLOUDINARY_API_SECRET ? 'Configured' : 'Missing CLOUDINARY_API_SECRET');
}

async function testDatabaseConnection() {
  console.log('\n🗄️  Testing Database Connection...');
  
  try {
    await mongoose.connect(TEST_CONFIG.MONGODB_URI);
    logTest('Database Connection', true, 'Successfully connected to MongoDB');
    
    // Test database operations
    const collections = await mongoose.connection.db.listCollections().toArray();
    logTest('Database Access', true, `Found ${collections.length} collections`);
    
  } catch (error) {
    logTest('Database Connection', false, error.message);
  }
}

async function testPasswordHashing() {
  console.log('\n🔐 Testing Password Hashing...');
  
  try {
    const password = 'TestPassword123!';
    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash(password, salt);
    
    logTest('Password Hashing', !!hashedPassword, 'Password successfully hashed');
    
    const isValid = await bcrypt.compare(password, hashedPassword);
    logTest('Password Verification', isValid, 'Password comparison works correctly');
    
    const isInvalid = await bcrypt.compare('WrongPassword', hashedPassword);
    logTest('Invalid Password Rejection', !isInvalid, 'Invalid passwords are rejected');
    
  } catch (error) {
    logTest('Password Hashing', false, error.message);
  }
}

async function testJWTConfiguration() {
  console.log('\n🎫 Testing JWT Configuration...');
  
  try {
    const jwt = require('jsonwebtoken');
    
    const payload = {
      userId: '507f1f77bcf86cd799439011',
      username: 'testuser',
      email: 'test@example.com',
      role: 'company'
    };
    
    const token = jwt.sign(payload, TEST_CONFIG.JWT_SECRET, { expiresIn: '1h' });
    logTest('JWT Token Generation', !!token, 'Token successfully generated');
    
    const decoded = jwt.verify(token, TEST_CONFIG.JWT_SECRET);
    logTest('JWT Token Verification', !!decoded && decoded.username === 'testuser', 
      'Token successfully verified');
    
  } catch (error) {
    logTest('JWT Configuration', false, error.message);
  }
}

async function testCloudinaryConfiguration() {
  console.log('\n☁️  Testing Cloudinary Configuration...');
  
  try {
    const { v2: cloudinary } = require('cloudinary');
    
    cloudinary.config({
      cloud_name: TEST_CONFIG.CLOUDINARY_CLOUD_NAME,
      api_key: TEST_CONFIG.CLOUDINARY_API_KEY,
      api_secret: TEST_CONFIG.CLOUDINARY_API_SECRET,
    });
    
    // Test API connection (this will make a simple API call)
    const result = await cloudinary.api.ping();
    logTest('Cloudinary Connection', result.status === 'ok', 
      result.status === 'ok' ? 'API connection successful' : 'API connection failed');
    
  } catch (error) {
    logTest('Cloudinary Configuration', false, error.message);
  }
}

async function testFileStructure() {
  console.log('\n📁 Testing File Structure...');
  
  const fs = require('fs');
  const path = require('path');
  
  const requiredFiles = [
    'src/app/page.tsx',
    'src/app/login/page.tsx',
    'src/app/dashboard/page.tsx',
    'src/app/add-customer/page.tsx',
    'src/app/search/page.tsx',
    'src/app/admin/users/page.tsx',
    'src/app/api/auth/login/route.ts',
    'src/app/api/auth/register/route.ts',
    'src/app/api/auth/me/route.ts',
    'src/app/api/customers/add/route.ts',
    'src/app/api/customers/search/route.ts',
    'src/app/api/users/route.ts',
    'src/lib/mongodb.ts',
    'src/lib/auth.ts',
    'src/lib/cloudinary.ts',
    'src/lib/client-auth.ts',
    'src/models/User.ts',
    'src/models/Customer.ts',
    'src/middleware.ts',
    '.env.local'
  ];
  
  for (const file of requiredFiles) {
    const exists = fs.existsSync(path.join(process.cwd(), file));
    logTest(`File: ${file}`, exists, exists ? 'Found' : 'Missing');
  }
}

async function runAllTests() {
  console.log('🚀 Starting Bad Customer Database System Tests...\n');
  
  await testEnvironmentVariables();
  await testFileStructure();
  await testDatabaseConnection();
  await testPasswordHashing();
  await testJWTConfiguration();
  await testCloudinaryConfiguration();
  
  // Summary
  console.log('\n📊 Test Summary:');
  console.log(`✅ Passed: ${testResults.passed}`);
  console.log(`❌ Failed: ${testResults.failed}`);
  console.log(`📈 Success Rate: ${((testResults.passed / (testResults.passed + testResults.failed)) * 100).toFixed(1)}%`);
  
  if (testResults.failed === 0) {
    console.log('\n🎉 All tests passed! The system is ready for use.');
    console.log('\n📝 Next Steps:');
    console.log('1. Update your .env.local file with real credentials');
    console.log('2. Run: npm run seed (to create the super admin)');
    console.log('3. Run: npm run dev (to start the development server)');
    console.log('4. Visit: http://localhost:3000');
  } else {
    console.log('\n⚠️  Some tests failed. Please fix the issues before proceeding.');
  }
  
  // Cleanup
  if (mongoose.connection.readyState === 1) {
    await mongoose.disconnect();
  }
}

// Run tests
runAllTests().catch(console.error);

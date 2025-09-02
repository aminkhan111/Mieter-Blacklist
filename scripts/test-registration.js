const fetch = require('node-fetch');
require('dotenv').config({ path: '.env.local' });

async function testRegistration() {
  console.log('🧪 Testing User Registration API...\n');

  try {
    // First, let's test login to get a token
    console.log('1. Testing super admin login...');
    const loginResponse = await fetch('http://localhost:3000/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: 'superadmin@badcustomerdb.com',
        password: 'SuperAdmin123!'
      }),
    });

    const loginData = await loginResponse.json();
    
    if (!loginData.success) {
      console.error('❌ Login failed:', loginData.message);
      return;
    }

    console.log('✅ Login successful');
    const token = loginData.token;

    // Now test user registration
    console.log('\n2. Testing user registration...');
    const registrationResponse = await fetch('http://localhost:3000/api/auth/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        email: `test${Date.now()}@example.com`,
        companyName: 'Test Company GmbH',
        role: 'company'
      }),
    });

    const registrationData = await registrationResponse.json();
    
    console.log('Registration Response Status:', registrationResponse.status);
    console.log('Registration Response:', JSON.stringify(registrationData, null, 2));

    if (registrationData.success) {
      console.log('✅ Registration successful');
    } else {
      console.log('❌ Registration failed:', registrationData.message);
    }

  } catch (error) {
    console.error('❌ Test failed with error:', error.message);
  }
}

testRegistration();

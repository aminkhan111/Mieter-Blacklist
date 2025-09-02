const { generatePasswordResetEmail } = require('../src/lib/email.ts');

// Test email generation without actually sending
function testEmailGeneration() {
  console.log('🧪 Testing Email Generation...\n');

  try {
    const emailOptions = generatePasswordResetEmail(
      'test@example.com',
      'Test Company GmbH',
      'test-token-123',
      'http://localhost:3000'
    );

    console.log('✅ Email generation successful!');
    console.log('To:', emailOptions.to);
    console.log('Subject:', emailOptions.subject);
    console.log('HTML length:', emailOptions.html.length, 'characters');
    console.log('Text length:', emailOptions.text.length, 'characters');
    
    // Check if the email contains expected content
    const hasCompanyName = emailOptions.html.includes('Test Company GmbH');
    const hasEmail = emailOptions.html.includes('test@example.com');
    const hasSetPasswordLink = emailOptions.html.includes('/set-password?token=test-token-123');
    
    console.log('\n📋 Content Validation:');
    console.log('Contains company name:', hasCompanyName ? '✅' : '❌');
    console.log('Contains email:', hasEmail ? '✅' : '❌');
    console.log('Contains setup link:', hasSetPasswordLink ? '✅' : '❌');
    
    if (hasCompanyName && hasEmail && hasSetPasswordLink) {
      console.log('\n🎉 Email template validation passed!');
    } else {
      console.log('\n❌ Email template validation failed!');
    }

  } catch (error) {
    console.error('❌ Email generation failed:', error.message);
  }
}

testEmailGeneration();

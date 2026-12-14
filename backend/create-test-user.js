const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const bcrypt = require('bcryptjs');
const connectDB = require('./config/db');
const User = require('./models/User');

const createTestUser = async () => {
  try {
    await connectDB();
    
    console.log('\n=== Creating Test User ===\n');
    
    // Delete existing test user if it exists
    await User.deleteOne({ username: 'test' });
    console.log('✓ Cleared any existing test user');
    
    // Create new test user
    const hashedPassword = await bcrypt.hash('test123', 10);
    const newUser = await User.create({
      username: 'test',
      password: hashedPassword,
      role: 'admin',
      name: 'Test Admin',
      email: 'test@trackmate.local',
      firstLogin: false
    });
    
    console.log('✅ Test user created successfully!\n');
    console.log('═══════════════════════════════════');
    console.log('📝 LOGIN CREDENTIALS:');
    console.log('═══════════════════════════════════');
    console.log('Username: test');
    console.log('Password: test123');
    console.log('═══════════════════════════════════\n');
    
    // Verify it was created
    const user = await User.findOne({ username: 'test' });
    console.log('Verification:');
    console.log('  ID:', user._id);
    console.log('  Username:', user.username);
    console.log('  Role:', user.role);
    console.log('  Name:', user.name);
    console.log('  Email:', user.email);
    
    // Test password verification
    const isValid = await bcrypt.compare('test123', user.password);
    console.log('  Password verification:', isValid ? '✅ PASS' : '❌ FAIL');
    
    console.log('\n✨ Ready to test! Use credentials above.\n');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
};

createTestUser();

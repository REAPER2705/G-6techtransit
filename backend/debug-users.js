const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const bcrypt = require('bcryptjs');
const connectDB = require('./config/db');
const User = require('./models/User');

const debug = async () => {
  try {
    await connectDB();
    
    console.log('\n=== Checking for ad1 user ===');
    const user = await User.findOne({ username: 'ad1' });
    
    if (!user) {
      console.log('❌ User "ad1" NOT FOUND in database!');
      console.log('\nCreating new ad1 user...');
      
      const hashedPassword = await bcrypt.hash('ad1', 10);
      const newUser = await User.create({
        username: 'ad1',
        password: hashedPassword,
        role: 'admin',
        name: 'TrackMate Admin',
        email: 'admin@trackmate.com',
        firstLogin: true
      });
      
      console.log('✅ Created user:', newUser);
    } else {
      console.log('✅ User "ad1" found!');
      console.log('   ID:', user._id);
      console.log('   Username:', user.username);
      console.log('   Role:', user.role);
      console.log('   Name:', user.name);
      console.log('   Email:', user.email);
      console.log('   Password hash:', user.password.substring(0, 20) + '...');
      
      // Test password verification
      console.log('\n=== Testing password verification ===');
      const isValid = await bcrypt.compare('ad1', user.password);
      console.log('Password "ad1" valid?', isValid);
      
      if (!isValid) {
        console.log('⚠️  Password verification FAILED! Updating password...');
        user.password = await bcrypt.hash('ad1', 10);
        await user.save();
        console.log('✅ Password updated');
      }
    }
    
    console.log('\n=== All users in database ===');
    const allUsers = await User.find({}, 'username role email');
    console.log(allUsers);
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
};

debug();

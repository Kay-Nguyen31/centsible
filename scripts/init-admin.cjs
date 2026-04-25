const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const ADMIN_EMAIL = 'admin@centsible.com';
const ADMIN_PASSWORD = 'admin123';
const ADMIN_NAME = 'Admin';

async function initAdmin() {
  const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/financial-manager';
  
  await mongoose.connect(mongoUri);
  console.log('Connected to MongoDB');

  const UserSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    income: { type: Number, default: 0 },
    financialGoal: { type: Number, default: 0 },
    password: { type: String, required: false },
    role: { type: String, enum: ["user", "admin"], default: "user" },
  }, { timestamps: true });

  const User = mongoose.models.User || mongoose.model('User', UserSchema);

  const existingAdmin = await User.findOne({ role: 'admin' });
  
  if (existingAdmin) {
    console.log('Admin user already exists, skipping...');
  } else {
    const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 12);
    
    await User.create({
      name: ADMIN_NAME,
      email: ADMIN_EMAIL,
      password: hashedPassword,
      income: 0,
      financialGoal: 0,
      role: 'admin'
    });
    
    console.log('Admin user created successfully!');
    console.log('Email:', ADMIN_EMAIL);
    console.log('Password:', ADMIN_PASSWORD);
  }

  await mongoose.disconnect();
  console.log('Disconnected from MongoDB');
}

initAdmin().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
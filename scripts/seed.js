// scripts/seed.js - DATABASE SEEDER
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: '.env.local' });

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error('❌ MONGODB_URI not found in .env.local');
  process.exit(1);
}

const adminSchema = new mongoose.Schema({
  email: String,
  password: String,
  name: String,
  role: String,
});

const categorySchema = new mongoose.Schema({
  name: String,
  slug: String,
  description: String,
  isActive: Boolean,
});

const Admin = mongoose.models.Admin || mongoose.model('Admin', adminSchema);
const Category = mongoose.models.Category || mongoose.model('Category', categorySchema);

async function seed() {
  try {
    console.log('🔄 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Create admin
    console.log('🔄 Creating admin...');
    const hashedPassword = await bcrypt.hash(process.env.ADMIN_PASSWORD || 'Admin@Gully2026', 12);
    await Admin.deleteMany({});
    await Admin.create({
      email: process.env.ADMIN_EMAIL || 'admin@gully26.in',
      password: hashedPassword,
      name: 'Gully Admin',
      role: 'SUPER_ADMIN',
    });
    console.log('✅ Admin created');

    // Create categories
    console.log('🔄 Creating categories...');
    await Category.deleteMany({});
    const categories = [
      { name: 'Street', slug: 'street', description: 'Urban streetwear', isActive: true },
      { name: 'Fusion', slug: 'fusion', description: 'East meets West', isActive: true },
      { name: 'Couture', slug: 'couture', description: 'High fashion', isActive: true },
      { name: 'Utility', slug: 'utility', description: 'Functional wear', isActive: true },
      { name: 'Casual', slug: 'casual', description: 'Everyday comfort', isActive: true },
      { name: 'Ethnic', slug: 'ethnic', description: 'Traditional with a twist', isActive: true },
    ];
    await Category.insertMany(categories);
    console.log('✅ Categories created');

    console.log('\n✨ Seeding complete!\n');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('📧 Admin Email:', process.env.ADMIN_EMAIL || 'admin@gully26.in');
    console.log('🔑 Admin Password:', process.env.ADMIN_PASSWORD || 'Admin@Gully2026');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
}

seed();
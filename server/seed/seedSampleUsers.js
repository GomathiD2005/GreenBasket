/**
 * @file server/seed/seedSampleUsers.js
 * @description Seeds demo customer and admin accounts for local testing.
 * Run: npm run seed:users
 */

const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const User = require('../models/User');

const SAMPLE_USERS = [
  {
    name: 'Demo Customer',
    email: 'demo@grncart.com',
    password: 'Demo@1234',
    role: 'user',
    phone: '9000000000',
    address: '123 Demo Street, Bengaluru',
    marketingConsent: true,
    tags: ['demo', 'customer'],
  },
  {
    name: 'Demo Admin',
    email: 'admin@grncart.com',
    password: 'Admin@1234',
    role: 'admin',
    phone: '9000000001',
    address: 'Greencart HQ, Bengaluru',
    marketingConsent: false,
    tags: ['demo', 'admin'],
  },
];

async function seedSampleUsers() {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error('MONGODB_URI is not set in server/.env');
    }

    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    for (const sample of SAMPLE_USERS) {
      const existing = await User.findOne({ email: sample.email }).select('+password');

      if (!existing) {
        await User.create(sample);
        console.log(`Created ${sample.role}: ${sample.email}`);
        continue;
      }

      existing.name = sample.name;
      existing.role = sample.role;
      existing.password = sample.password;
      existing.phone = sample.phone;
      existing.address = sample.address;
      existing.marketingConsent = sample.marketingConsent;
      existing.tags = sample.tags;
      existing.isBanned = false;
      await existing.save();
      console.log(`Refreshed ${sample.role}: ${sample.email}`);
    }

    console.log('\nSample login credentials:');
    for (const { role, email, password } of SAMPLE_USERS) {
      console.log(`  ${role.padEnd(7)} ${email} / ${password}`);
    }

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Error seeding sample users:', error.message);
    process.exit(1);
  }
}

seedSampleUsers();

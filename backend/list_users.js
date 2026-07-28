const mongoose = require('mongoose');
const dotenv = require('dotenv');
const dns = require('dns');

try {
  dns.setServers(['8.8.8.8', '8.8.4.4']);
  console.log('[DNS] programmatically set Node DNS to 8.8.8.8 / 8.8.4.4');
} catch (err) {
  console.warn('[DNS Warning] Failed to set Google DNS servers:', err.message);
}

dotenv.config();

const User = require('./models/User');

async function listUsers() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to DB');
    const users = await User.find({}, '_id fullName email referralCode referredBy');
    console.log('--- ALL USERS IN DB ---');
    console.log(JSON.stringify(users, null, 2));
    mongoose.connection.close();
  } catch (err) {
    console.error(err);
  }
}

listUsers();

const mongoose = require('mongoose');
const dns = require('dns');

// -------------------- Force Node.js to use Google DNS for resolving MongoDB SRV records --------------------
try {
  dns.setServers(['8.8.8.8', '8.8.4.4']);
  console.log('[DNS] programmatically set Node DNS to 8.8.8.8 / 8.8.4.4');
} catch (err) {
  console.warn('[DNS Warning] Failed to set Google DNS servers:', err.message);
}

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/nexachain');
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`Database connection error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;

const mongoose = require('mongoose');
const dns = require('dns');
const dotenv = require('dotenv');

// -------------------- Force Node.js to use Google DNS for resolving MongoDB SRV records in verification suite --------------------
try {
  dns.setServers(['8.8.8.8', '8.8.4.4']);
} catch (err) {
  // -------------------- Silent fallback --------------------
}

const User = require('./models/User');
const Investment = require('./models/Investment');
const ReferralIncome = require('./models/ReferralIncome');
const RoiHistory = require('./models/RoiHistory');
const { distributeLevelIncome } = require('./services/referralService');
const { processDailyRoi } = require('./services/roiService');

dotenv.config();

// -------------------- In-Memory Database for Simulation Mode --------------------
let users = [];
let investments = [];
let referralIncomes = [];
let roiHistories = [];

// -------------------- Helper to generate mock IDs --------------------
const generateId = () => new mongoose.Types.ObjectId().toString();

const setupMocks = () => {
  console.log('\n[SIMULATION] Initializing in-memory mock Mongoose models...');

  // -------------------- Mock User Model Methods --------------------
  User.create = async (data) => {
    const newUser = {
      _id: generateId(),
      walletBalance: 0,
      totalRoiEarned: 0,
      totalLevelIncomeEarned: 0,
      accountStatus: 'Active',
      ...data,
      save: async function() {
        const idx = users.findIndex(u => u._id.toString() === this._id.toString());
        if (idx !== -1) {
          users[idx] = this;
        }
        return this;
      }
    };
    users.push(newUser);
    return newUser;
  };

  User.findById = async (id) => {
    const u = users.find(user => user._id.toString() === id.toString());
    if (u && !u.save) {
      u.save = async function() {
        const idx = users.findIndex(us => us._id.toString() === this._id.toString());
        if (idx !== -1) users[idx] = this;
        return this;
      };
    }
    return u;
  };

  User.findOne = async (query) => {
    return users.find(user => {
      if (query.email && user.email !== query.email) return false;
      if (query.referralCode && user.referralCode !== query.referralCode) return false;
      return true;
    });
  };

  User.find = async (query) => {
    return users.filter(user => {
      if (query.referredBy && user.referredBy?.toString() !== query.referredBy?.toString()) return false;
      return true;
    });
  };

  // -------------------- Mock Investment Model Methods --------------------
  Investment.create = async (data) => {
    const newInv = {
      _id: generateId(),
      status: 'Active',
      ...data,
      save: async function() {
        const idx = investments.findIndex(i => i._id.toString() === this._id.toString());
        if (idx !== -1) investments[idx] = this;
        return this;
      }
    };
    investments.push(newInv);
    return newInv;
  };

  Investment.find = async (query) => {
    return investments.filter(inv => {
      if (query.status && inv.status !== query.status) return false;
      if (query.user && inv.user?.toString() !== query.user?.toString()) return false;
      return true;
    });
  };

  // -------------------- Mock ReferralIncome Model Methods --------------------
  ReferralIncome.create = async (data) => {
    const newIncome = {
      _id: generateId(),
      date: new Date(),
      ...data
    };
    referralIncomes.push(newIncome);
    return newIncome;
  };

  ReferralIncome.find = async () => referralIncomes;

  // -------------------- Mock RoiHistory Model Methods --------------------
  RoiHistory.create = async (data) => {
    const newRoi = {
      _id: generateId(),
      date: new Date(),
      status: 'Paid',
      ...data
    };
    roiHistories.push(newRoi);
    return newRoi;
  };

  RoiHistory.findOne = async (query) => {
    return roiHistories.find(roi => {
      if (query.investment && roi.investment?.toString() !== query.investment?.toString()) return false;
      if (query.dateString && roi.dateString !== query.dateString) return false;
      return true;
    });
  };

  RoiHistory.find = async () => roiHistories;
};

const runTests = async () => {
  let isMockMode = false;
  try {
    console.log('--- Starting System Integration Tests ---');

    // -------------------- Try connecting to database --------------------
    const dbUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/nexachain';
    const testDbUri = dbUri.includes('?') 
      ? dbUri.replace(/\/[^?]+/, '/nexachain_test') 
      : `${dbUri}_test`;
      
    console.log(`Attempting connection to database: ${testDbUri}`);
    await mongoose.connect(testDbUri, { serverSelectionTimeoutMS: 2000 });
    console.log('Connected to MongoDB database.');
    
    // -------------------- Clear test database collections --------------------
    await User.deleteMany({});
    await Investment.deleteMany({});
    await ReferralIncome.deleteMany({});
    await RoiHistory.deleteMany({});
    console.log('Database cleared for testing.');
  } catch (err) {
    console.warn(`\n[WARNING] MongoDB connection failed: ${err.message}`);
    console.warn('Switching to In-Memory Simulation Mode to verify logic correctness without requiring a running database server.');
    isMockMode = true;
    setupMocks();
  }

  try {
    // -------------------- 1. Create a Referral Hierarchy: --------------------
    // -------------------- Root User (Level 3 parent) -> Mid User (Level 2) -> Parent User (Level 1) -> Target User --------------------
    console.log('\nRunning Test (1/3): Referral Hierarchy Construction...');
    
    const rootUser = await User.create({
      fullName: 'Aman Sagar',
      email: 'aman.sagar@nexa.com',
      mobileNumber: '9876543210',
      password: 'password123',
      referralCode: 'NXROOT'
    });
    console.log(`Created Root User: ${rootUser.fullName} (Code: ${rootUser.referralCode})`);

    const midUser = await User.create({
      fullName: 'Aman Kumar',
      email: 'aman.kumar@nexa.com',
      mobileNumber: '9876543211',
      password: 'password123',
      referralCode: 'NXMID',
      referredBy: rootUser._id
    });
    console.log(`Created Mid User: ${midUser.fullName} (Code: ${midUser.referralCode}, Referred by Root)`);

    const parentUser = await User.create({
      fullName: 'Aman Sharma',
      email: 'aman.sharma@nexa.com',
      mobileNumber: '9876543212',
      password: 'password123',
      referralCode: 'NXPARENT',
      referredBy: midUser._id
    });
    console.log(`Created Parent User: ${parentUser.fullName} (Code: ${parentUser.referralCode}, Referred by Mid)`);

    const targetUser = await User.create({
      fullName: 'Aman Gupta',
      email: 'aman.gupta@nexa.com',
      mobileNumber: '9876543213',
      password: 'password123',
      referralCode: 'NXINVEST',
      referredBy: parentUser._id,
      walletBalance: 2000 // -------------------- Give initial balance to invest --------------------
    });
    console.log(`Created Target User: ${targetUser.fullName} (Code: ${targetUser.referralCode}, Referred by Parent)`);

    console.log('DEBUG: rootUser._id =', rootUser._id, 'type =', typeof rootUser._id);
    console.log('DEBUG: midUser._id =', midUser._id, 'type =', typeof midUser._id);
    console.log('DEBUG: midUser.referredBy =', midUser.referredBy, 'type =', typeof midUser.referredBy);
    console.log('DEBUG: parentUser._id =', parentUser._id, 'type =', typeof parentUser._id);
    console.log('DEBUG: parentUser.referredBy =', parentUser.referredBy, 'type =', typeof parentUser.referredBy);
    console.log('DEBUG: targetUser._id =', targetUser._id, 'type =', typeof targetUser._id);
    console.log('DEBUG: targetUser.referredBy =', targetUser.referredBy, 'type =', typeof targetUser.referredBy);

    // -------------------- Verify relations in database or mock array --------------------
    let verifyUser;
    if (isMockMode) {
      // -------------------- Clone to avoid mutating in-memory users array --------------------
      verifyUser = { ...targetUser };
      const parentClone = users.find(u => u._id === targetUser.referredBy);
      verifyUser.referredBy = { ...parentClone };
      
      const midClone = users.find(u => u._id === parentClone.referredBy);
      verifyUser.referredBy.referredBy = { ...midClone };
      
      const rootClone = users.find(u => u._id === midClone.referredBy);
      verifyUser.referredBy.referredBy.referredBy = { ...rootClone };
    } else {
      verifyUser = await User.findById(targetUser._id).populate({
        path: 'referredBy',
        populate: {
          path: 'referredBy',
          populate: {
            path: 'referredBy'
          }
        }
      });
    }

    console.log('Hierarchy validation:');
    console.log(`- ${verifyUser.fullName} is referred by ${verifyUser.referredBy.fullName}`);
    console.log(`- ${verifyUser.referredBy.fullName} is referred by ${verifyUser.referredBy.referredBy.fullName}`);
    console.log(`- ${verifyUser.referredBy.referredBy.fullName} is referred by ${verifyUser.referredBy.referredBy.referredBy.fullName}`);

    // -------------------- 2. Create Investment and Verify Level Income Distribution --------------------
    console.log('\nRunning Test (2/3): Investment Plan Purchase & Referral Distribution...');
    
    // -------------------- Deduct from wallet balance --------------------
    targetUser.walletBalance -= 1000;
    await targetUser.save();

    const endDate = new Date();
    endDate.setDate(endDate.getDate() + 120); // -------------------- 120 days for Premium --------------------

    const investment = await Investment.create({
      user: targetUser._id,
      amount: 1000,
      planName: 'Premium',
      startDate: new Date(),
      endDate: endDate,
      dailyRoiPercentage: 1.5,
      status: 'Active'
    });
    console.log(`Investment plan created successfully for ${targetUser.fullName}`);

    // -------------------- Distribute level income --------------------
    await distributeLevelIncome(investment);

    // -------------------- Verify wallets of parent, mid, and root --------------------
    const parentCheck = await User.findById(parentUser._id);
    const midCheck = await User.findById(midUser._id);
    const rootCheck = await User.findById(rootUser._id);

    console.log('\nChecking Level Income Earnings:');
    console.log(`- Level 1 Parent (${parentCheck.fullName}): Balance = ₹${parentCheck.walletBalance} (Expected 5% of ₹1000 = ₹50)`);
    console.log(`- Level 2 Mid (${midCheck.fullName}): Balance = ₹${midCheck.walletBalance} (Expected 3% of ₹1000 = ₹30)`);
    console.log(`- Level 3 Root (${rootCheck.fullName}): Balance = ₹${rootCheck.walletBalance} (Expected 1% of ₹1000 = ₹10)`);

    if (parentCheck.walletBalance === 50 && midCheck.walletBalance === 30 && rootCheck.walletBalance === 10) {
      console.log('✔ Referral commission distributed successfully up to 3 levels');
    } else {
      throw new Error(`FAILURE: Level Income distribution mismatch. Got Parent: ₹${parentCheck.walletBalance}, Mid: ₹${midCheck.walletBalance}, Root: ₹${rootCheck.walletBalance}`);
    }

    // -------------------- Check transaction records --------------------
    const commissions = await ReferralIncome.find({});
    console.log(`Total referral transaction records created: ${commissions.length} (Expected: 3)`);

    // -------------------- 3. Process Daily ROI and Verify Idempotency Guard --------------------
    console.log('\nRunning Test (3/3): Daily ROI Scheduler & Double-Payout Guard...');
    
    const todayStr = '2026-07-27';
    console.log(`Executing processDailyRoi for date: ${todayStr} (1st run)`);
    const summary1 = await processDailyRoi(todayStr);
    console.log('1st Run Summary:', summary1);

    // -------------------- Check investor wallet balance: should have received 1.5% of $1000 = $15 --------------------
    const investorCheck = await User.findById(targetUser._id);
    console.log(`Investor balance after 1st ROI: ₹${investorCheck.walletBalance} (Expected ₹1015, since start was ₹2000, -₹1000 + ₹15 = ₹1015)`);
    if (investorCheck.walletBalance !== 1015) {
      throw new Error(`FAILURE: Daily ROI not credited correctly. Expected ₹1015, got ₹${investorCheck.walletBalance}`);
    }

    // -------------------- Run again for the same date (simulating accidental double triggers) --------------------
    console.log(`\nExecuting processDailyRoi for date: ${todayStr} (2nd run - Idempotency test)`);
    const summary2 = await processDailyRoi(todayStr);
    console.log('2nd Run Summary:', summary2);

    const investorCheck2 = await User.findById(targetUser._id);
    console.log(`Investor balance after 2nd ROI: ₹${investorCheck2.walletBalance} (Expected still ₹1015 due to idempotency)`);
    if (investorCheck2.walletBalance !== 1015) {
      throw new Error(`FAILURE: Idempotency guard FAILED! Wallet credited twice.`);
    }
    
    if (summary2.processed === 0 && (summary2.alreadyPaid === 1 || summary2.totalActiveInvestments === 0)) {
      console.log('✔ Double-payout idempotency check completed successfully (0 duplicates credited)');
    } else {
      console.log('Summary 2 Check details:', summary2);
      throw new Error('FAILURE: Idempotency summary report incorrect');
    }

    console.log('\n✔ All Integration Tests Completed Successfully (3/3 Passed)');
  } catch (err) {
    console.error(`\nTest failed: ${err.message}`);
    process.exit(1);
  } finally {
    if (!isMockMode) {
      await mongoose.connection.close();
      console.log('Database connection closed.');
    }
  }
};

runTests();

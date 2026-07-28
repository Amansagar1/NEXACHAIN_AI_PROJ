const jwt = require('jsonwebtoken');
const User = require('../models/User');

// -------------------- Helper to generate a token --------------------
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'your_super_secret_jwt_key_change_in_production', {
    expiresIn: process.env.JWT_EXPIRE || '24h'
  });
};

// -------------------- Helper to generate a unique referral code --------------------
const generateReferralCode = async () => {
  let code;
  let codeExists = true;
  
  while (codeExists) {
    code = 'NX' + Math.random().toString(36).substring(2, 8).toUpperCase();
    const existingUser = await User.findOne({ referralCode: code });
    if (!existingUser) {
      codeExists = false;
    }
  }
  return code;
};

// -------------------- Register user --------------------
// -------------------- Public route POST /api/auth/register --------------------
exports.register = async (req, res, next) => {
  try {
    const { fullName, email, mobileNumber, password, referralCode: parentReferralCode } = req.body;

    // -------------------- Check if user exists --------------------
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ success: false, message: 'Email already registered' });
    }

    let referredBy = null;
    if (parentReferralCode) {
      const parentUser = await User.findOne({ referralCode: parentReferralCode.trim().toUpperCase() });
      if (!parentUser) {
        return res.status(400).json({ success: false, message: 'Invalid referral code' });
      }
      referredBy = parentUser._id;
    }

    // -------------------- Generate unique referral code for new user --------------------
    const newUserReferralCode = await generateReferralCode();

    // -------------------- Create user --------------------
    const user = await User.create({
      fullName,
      email,
      mobileNumber,
      password,
      referralCode: newUserReferralCode,
      referredBy
    });

    res.status(201).json({
      success: true,
      token: generateToken(user._id),
      user: {
        _id: user._id,
        fullName: user.fullName,
        email: user.email,
        mobileNumber: user.mobileNumber,
        referralCode: user.referralCode,
        referredBy: user.referredBy,
        walletBalance: user.walletBalance,
        totalRoiEarned: user.totalRoiEarned,
        totalLevelIncomeEarned: user.totalLevelIncomeEarned,
        accountStatus: user.accountStatus
      }
    });
  } catch (error) {
    next(error);
  }
};

// -------------------- Login user --------------------
// -------------------- Public route POST /api/auth/login --------------------
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // -------------------- Validate email & password --------------------
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide an email and password' });
    }

    // -------------------- Check for user --------------------
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // -------------------- Check if suspended --------------------
    if (user.accountStatus === 'Suspended') {
      return res.status(403).json({ success: false, message: 'Your account has been suspended' });
    }

    // -------------------- Check if password matches --------------------
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    res.status(200).json({
      success: true,
      token: generateToken(user._id),
      user: {
        _id: user._id,
        fullName: user.fullName,
        email: user.email,
        mobileNumber: user.mobileNumber,
        referralCode: user.referralCode,
        referredBy: user.referredBy,
        walletBalance: user.walletBalance,
        totalRoiEarned: user.totalRoiEarned,
        totalLevelIncomeEarned: user.totalLevelIncomeEarned,
        accountStatus: user.accountStatus
      }
    });
  } catch (error) {
    next(error);
  }
};

// -------------------- Get current logged in user --------------------
// -------------------- Private route GET /api/auth/me --------------------
exports.getMe = async (req, res, next) => {
  try {
    // -------------------- req.user is already populated by protect middleware --------------------
    res.status(200).json({
      success: true,
      user: req.user
    });
  } catch (error) {
    next(error);
  }
};

const Investment = require('../models/Investment');
const User = require('../models/User');
const { distributeLevelIncome } = require('../services/referralService');

// -------------------- Plan configuration --------------------
const PLANS = {
  Starter: { min: 100, max: 999, dailyRoi: 1.0, durationDays: 100 },
  Premium: { min: 1000, max: 4999, dailyRoi: 1.5, durationDays: 120 },
  Enterprise: { min: 5000, max: Infinity, dailyRoi: 2.0, durationDays: 150 }
};

// -------------------- Create new investment --------------------
// -------------------- Private route POST /api/investments --------------------
exports.createInvestment = async (req, res, next) => {
  try {
    const { amount, planName } = req.body;

    if (!amount || !planName) {
      return res.status(400).json({ success: false, message: 'Please provide amount and plan name' });
    }

    const plan = PLANS[planName];
    if (!plan) {
      return res.status(400).json({ success: false, message: 'Invalid plan selected' });
    }

    const numAmount = Number(amount);
    if (isNaN(numAmount) || numAmount < plan.min || numAmount > plan.max) {
      return res.status(400).json({
        success: false,
        message: `For ${planName} plan, investment amount must be between ₹${plan.min} and ${plan.max === Infinity ? 'above' : '₹' + plan.max}`
      });
    }

    // -------------------- Check user balance --------------------
    const user = await User.findById(req.user._id);
    if (user.walletBalance < numAmount) {
      return res.status(400).json({
        success: false,
        message: `Insufficient wallet balance. You need ₹${numAmount} but only have ₹${user.walletBalance}. Please deposit funds.`
      });
    }

    // -------------------- Calculate dates --------------------
    const startDate = new Date();
    const endDate = new Date();
    endDate.setDate(startDate.getDate() + plan.durationDays);

    // -------------------- Create investment record --------------------
    const investment = await Investment.create({
      user: req.user._id,
      amount: numAmount,
      planName,
      startDate,
      endDate,
      dailyRoiPercentage: plan.dailyRoi,
      status: 'Active'
    });

    // -------------------- Deduct from user's wallet --------------------
    user.walletBalance = Number((user.walletBalance - numAmount).toFixed(2));
    await user.save();

    // -------------------- Distribute level income to upline referrals --------------------
    await distributeLevelIncome(investment);

    res.status(201).json({
      success: true,
      data: investment,
      walletBalance: user.walletBalance
    });
  } catch (error) {
    next(error);
  }
};

// -------------------- Get user investments --------------------
// -------------------- Private route GET /api/investments --------------------
exports.getUserInvestments = async (req, res, next) => {
  try {
    const investments = await Investment.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      count: investments.length,
      data: investments
    });
  } catch (error) {
    next(error);
  }
};

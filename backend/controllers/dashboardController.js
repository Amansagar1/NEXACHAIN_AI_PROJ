const User = require('../models/User');
const Investment = require('../models/Investment');
const RoiHistory = require('../models/RoiHistory');
const ReferralIncome = require('../models/ReferralIncome');

// -------------------- Get dashboard stats overview --------------------
// -------------------- Private route GET /api/dashboard/overview --------------------
exports.getOverview = async (req, res, next) => {
  try {
    const userId = req.user._id;

    // -------------------- Aggregate total investments --------------------
    const totalInvestmentsRes = await Investment.aggregate([
      { $match: { user: userId, status: { $ne: 'Cancelled' } } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);
    const totalInvestments = totalInvestmentsRes.length > 0 ? totalInvestmentsRes[0].total : 0;

    // -------------------- Get counts --------------------
    const activeInvestmentsCount = await Investment.countDocuments({ user: userId, status: 'Active' });

    // -------------------- User statistics --------------------
    const user = await User.findById(userId);

    res.status(200).json({
      success: true,
      data: {
        totalInvestments,
        totalRoiEarned: user.totalRoiEarned,
        totalLevelIncomeEarned: user.totalLevelIncomeEarned,
        walletBalance: user.walletBalance,
        activeInvestmentsCount,
        fullName: user.fullName,
        referralCode: user.referralCode
      }
    });
  } catch (error) {
    next(error);
  }
};

// -------------------- Get dashboard transaction history (Investments, ROI, Level Income) --------------------
// -------------------- Private route GET /api/dashboard/history --------------------
exports.getHistory = async (req, res, next) => {
  try {
    const userId = req.user._id;

    // -------------------- Fetch investment history --------------------
    const investments = await Investment.find({ user: userId }).sort({ createdAt: -1 });

    // -------------------- Fetch ROI history --------------------
    const roiHistory = await RoiHistory.find({ user: userId })
      .populate('investment', 'planName amount')
      .sort({ date: -1 });

    // -------------------- Fetch Level Income history --------------------
    const referralIncome = await ReferralIncome.find({ recipient: userId })
      .populate('sourceUser', 'fullName email')
      .populate('investment', 'planName amount')
      .sort({ date: -1 });

    res.status(200).json({
      success: true,
      data: {
        investments,
        roiHistory,
        referralIncome
      }
    });
  } catch (error) {
    next(error);
  }
};

// -------------------- Deposit dummy funds to wallet balance for testing --------------------
// -------------------- Private route POST /api/dashboard/deposit --------------------
exports.deposit = async (req, res, next) => {
  try {
    const { amount } = req.body;
    
    if (!amount || isNaN(amount) || Number(amount) <= 0) {
      return res.status(400).json({ success: false, message: 'Please provide a valid deposit amount' });
    }

    const user = await User.findById(req.user._id);
    user.walletBalance = Number((user.walletBalance + Number(amount)).toFixed(2));
    await user.save();

    res.status(200).json({
      success: true,
      message: `₹${amount} deposited successfully to your wallet`,
      walletBalance: user.walletBalance
    });
  } catch (error) {
    next(error);
  }
};

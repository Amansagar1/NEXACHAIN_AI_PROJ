const User = require('../models/User');
const { getReferralTree } = require('../services/referralService');

// -------------------- Get direct referrals --------------------
// -------------------- Private route GET /api/referrals/direct --------------------
exports.getDirectReferrals = async (req, res, next) => {
  try {
    const directReferrals = await User.find({ referredBy: req.user._id }).select('fullName email mobileNumber referralCode walletBalance totalRoiEarned totalLevelIncomeEarned accountStatus createdAt');
    res.status(200).json({
      success: true,
      count: directReferrals.length,
      data: directReferrals
    });
  } catch (error) {
    next(error);
  }
};

// -------------------- Get complete referral tree (hierarchical) --------------------
// -------------------- Private route GET /api/referrals/tree --------------------
exports.getCompleteReferralTree = async (req, res, next) => {
  try {
    const tree = await getReferralTree(req.user._id);
    res.status(200).json({
      success: true,
      data: tree
    });
  } catch (error) {
    next(error);
  }
};

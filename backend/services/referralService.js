const User = require('../models/User');
const ReferralIncome = require('../models/ReferralIncome');

// -------------------- Configuration for levels and their respective percentages --------------------
const LEVEL_COMMISSIONS = {
  1: 0.05, // -------------------- Level 1: 5% --------------------
  2: 0.03, // -------------------- Level 2: 3% --------------------
  3: 0.01  // -------------------- Level 3: 1% --------------------
};

/**
 * Distributes level income to parents up the hierarchy
 * @param {Object} investment - The investment document that triggered this commission
 */
const distributeLevelIncome = async (investment) => {
  try {
    // -------------------- Populate the investor user to get their referredBy field --------------------
    const investor = await User.findById(investment.user);
    if (!investor) {
      throw new Error(`Investor with ID ${investment.user} not found`);
    }

    let currentParentId = investor.referredBy;
    let currentLevel = 1;
    const maxLevel = Object.keys(LEVEL_COMMISSIONS).length;

    console.log(`Distributing referral income for investment of ₹${investment.amount} by ${investor.fullName}`);

    // -------------------- Traverse the hierarchy up to Max Level --------------------
    while (currentParentId && currentLevel <= maxLevel) {
      const parent = await User.findById(currentParentId);
      if (!parent) {
        console.log(`Parent user ID ${currentParentId} at Level ${currentLevel} not found. Stopping hierarchy traversal.`);
        break;
      }

      // -------------------- Check if parent account is suspended --------------------
      if (parent.accountStatus === 'Suspended') {
        console.log(`Parent user ${parent.fullName} (${parent.email}) is Suspended. Skipping level income credit.`);
      } else {
        // -------------------- Calculate income for this level --------------------
        const percentage = LEVEL_COMMISSIONS[currentLevel];
        const incomeAmount = Number((investment.amount * percentage).toFixed(2));

        // -------------------- Create ReferralIncome record --------------------
        await ReferralIncome.create({
          recipient: parent._id,
          sourceUser: investor._id,
          level: currentLevel,
          amount: incomeAmount,
          investment: investment._id,
          date: new Date()
        });

        // -------------------- Credit parent wallet and update stats --------------------
        parent.walletBalance = Number((parent.walletBalance + incomeAmount).toFixed(2));
        parent.totalLevelIncomeEarned = Number((parent.totalLevelIncomeEarned + incomeAmount).toFixed(2));
        await parent.save();

        console.log(`Credited ₹${incomeAmount} (Level ${currentLevel}) to parent user ${parent.fullName}`);
      }

      // -------------------- Move to next parent in hierarchy (grandparent, great-grandparent, etc.) --------------------
      currentParentId = parent.referredBy;
      currentLevel++;
    }
  } catch (error) {
    console.error(`Error distributing level income: ${error.message}`);
    throw error;
  }
};

/**
 * Traverses referral hierarchy downwards to construct a nested referral tree
 * @param {String} userId - The root user ID
 * @param {Number} maxDepth - The maximum depth to traverse (default 3 levels)
 * @returns {Object} Nested tree structure
 */
const getReferralTree = async (userId, maxDepth = 3) => {
  const traverse = async (id, currentDepth) => {
    if (currentDepth > maxDepth) return null;

    const user = await User.findById(id).select('fullName email mobileNumber referralCode walletBalance totalRoiEarned totalLevelIncomeEarned accountStatus');
    if (!user) return null;

    // -------------------- Find direct referrals (children) --------------------
    const directReferrals = await User.find({ referredBy: id }).select('_id');
    const children = [];

    for (const ref of directReferrals) {
      const childNode = await traverse(ref._id, currentDepth + 1);
      if (childNode) {
        children.push(childNode);
      }
    }

    return {
      _id: user._id,
      fullName: user.fullName,
      email: user.email,
      mobileNumber: user.mobileNumber,
      referralCode: user.referralCode,
      walletBalance: user.walletBalance,
      totalRoiEarned: user.totalRoiEarned,
      totalLevelIncomeEarned: user.totalLevelIncomeEarned,
      accountStatus: user.accountStatus,
      level: currentDepth,
      children
    };
  };

  return await traverse(userId, 0);
};

module.exports = {
  distributeLevelIncome,
  getReferralTree
};

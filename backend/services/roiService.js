const User = require('../models/User');
const Investment = require('../models/Investment');
const RoiHistory = require('../models/RoiHistory');

/**
 * Processes daily ROI for all active investments
 * @param {String} dateStr - Optional date string in YYYY-MM-DD format (defaults to today)
 * @returns {Object} Summary of processing results
 */
const processDailyRoi = async (dateStr) => {
  const todayStr = dateStr || new Date().toISOString().split('T')[0];
  console.log(`[ROI service] Starting daily ROI processing for date: ${todayStr}`);

  const activeInvestments = await Investment.find({ status: 'Active' });
  let processedCount = 0;
  let alreadyPaidCount = 0;
  let errorCount = 0;
  let totalDistributed = 0;

  for (const investment of activeInvestments) {
    try {
      // -------------------- 1. Idempotency Check: check if ROI is already paid for this investment on this date --------------------
      const existingRoi = await RoiHistory.findOne({
        investment: investment._id,
        dateString: todayStr
      });

      if (existingRoi) {
        alreadyPaidCount++;
        continue;
      }

      // -------------------- Find user --------------------
      const user = await User.findById(investment.user);
      if (!user) {
        console.error(`[ROI service] User not found for investment ${investment._id}`);
        errorCount++;
        continue;
      }

      // -------------------- Check if user is suspended --------------------
      if (user.accountStatus === 'Suspended') {
        console.log(`[ROI service] Skipping ROI for user ${user.fullName} because account is Suspended`);
        continue;
      }

      // -------------------- 2. Calculate daily ROI amount --------------------
      const dailyPercentage = investment.dailyRoiPercentage; // -------------------- e.g. 1.5% --------------------
      const roiAmount = Number((investment.amount * (dailyPercentage / 100)).toFixed(2));

      // -------------------- 3. Create RoiHistory entry (unique constraint on { investment, dateString } will throw if another process race occurs) --------------------
      await RoiHistory.create({
        user: user._id,
        investment: investment._id,
        amount: roiAmount,
        dateString: todayStr,
        date: new Date(),
        status: 'Paid'
      });

      // -------------------- 4. Update user balances --------------------
      user.walletBalance = Number((user.walletBalance + roiAmount).toFixed(2));
      user.totalRoiEarned = Number((user.totalRoiEarned + roiAmount).toFixed(2));
      await user.save();

      totalDistributed = Number((totalDistributed + roiAmount).toFixed(2));
      processedCount++;

      // -------------------- 5. Check if the investment has matured/ended --------------------
      const today = new Date();
      if (today >= new Date(investment.endDate)) {
        investment.status = 'Completed';
        await investment.save();
        console.log(`[ROI service] Investment ${investment._id} has reached end date and marked Completed.`);
      }

    } catch (error) {
      console.error(`[ROI service] Error processing investment ${investment._id}: ${error.message}`);
      errorCount++;
    }
  }

  const summary = {
    date: todayStr,
    totalActiveInvestments: activeInvestments.length,
    processed: processedCount,
    alreadyPaid: alreadyPaidCount,
    totalDistributed,
    errors: errorCount
  };

  console.log(`[ROI service] Finished daily ROI processing:`, summary);
  return summary;
};

module.exports = {
  processDailyRoi
};

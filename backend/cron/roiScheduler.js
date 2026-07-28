const cron = require('node-cron');
const { processDailyRoi } = require('../services/roiService');

const initRoiScheduler = () => {
  // -------------------- Cron schedule: Run daily at 12:00 AM --------------------
  // -------------------- Pattern: '0 0 * * *' --------------------
  cron.schedule('0 0 * * *', async () => {
    console.log('[Scheduler] Running scheduled daily ROI processing...');
    try {
      const todayStr = new Date().toISOString().split('T')[0];
      const summary = await processDailyRoi(todayStr);
      console.log('[Scheduler] Daily ROI completed successfully:', summary);
    } catch (error) {
      console.error('[Scheduler] Error running daily ROI scheduler:', error.message);
    }
  });

  console.log('[Scheduler] Daily ROI Cron Job initialized (runs at 12:00 AM every day)');
};

module.exports = { initRoiScheduler };

const express = require('express');
const { processDailyRoi } = require('../services/roiService');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// @desc    Manually trigger ROI calculation for testing
// @route   POST /api/cron/trigger-roi
// @access  Private
router.post('/trigger-roi', protect, async (req, res, next) => {
  try {
    const { date } = req.body;
    
    // Validate date format if provided (should be YYYY-MM-DD)
    if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ success: false, message: 'Invalid date format. Use YYYY-MM-DD.' });
    }

    const summary = await processDailyRoi(date);
    res.status(200).json({
      success: true,
      message: 'ROI processing executed successfully',
      data: summary
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

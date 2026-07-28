const express = require('express');
const { getDirectReferrals, getCompleteReferralTree } = require('../controllers/referralController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/direct', protect, getDirectReferrals);
router.get('/tree', protect, getCompleteReferralTree);

module.exports = router;

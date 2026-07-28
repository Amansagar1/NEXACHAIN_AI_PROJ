const express = require('express');
const { getOverview, getHistory, deposit } = require('../controllers/dashboardController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/overview', protect, getOverview);
router.get('/history', protect, getHistory);
router.post('/deposit', protect, deposit);

module.exports = router;

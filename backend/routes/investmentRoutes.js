const express = require('express');
const { createInvestment, getUserInvestments } = require('../controllers/investmentController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.route('/')
  .post(protect, createInvestment)
  .get(protect, getUserInvestments);

module.exports = router;

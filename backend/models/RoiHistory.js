const mongoose = require('mongoose');

const roiHistorySchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  investment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Investment',
    required: true,
    index: true
  },
  amount: {
    type: Number,
    required: true
  },
  date: {
    type: Date,
    default: Date.now,
    index: true
  },
  dateString: {
    type: String,
    required: true,
    trim: true
  },
  status: {
    type: String,
    enum: ['Paid', 'Failed'],
    default: 'Paid'
  }
}, {
  timestamps: true
});

// -------------------- Enforce idempotency: an investment can only have one ROI history entry per day string --------------------
roiHistorySchema.index({ investment: 1, dateString: 1 }, { unique: true });

module.exports = mongoose.model('RoiHistory', roiHistorySchema);

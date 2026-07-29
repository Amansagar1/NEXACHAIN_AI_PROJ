const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorMiddleware');
const { initRoiScheduler } = require('./cron/roiScheduler');

// -------------------- Load environment variables --------------------
dotenv.config();

// -------------------- Connect to Database --------------------
connectDB();

const app = express();

// -------------------- Middleware --------------------
app.use(cors({
  origin: [
    'http://localhost:3000',
    'https://nexachain-ai-proj.vercel.app',
    'https://nexachain-ai-proj-fta84h1qj-sagarssharma.vercel.app',
    'https://nexachain-ai-proj-osab.vercel.app'
  ],
  credentials: true
}));
app.use(express.json());

// -------------------- Base Route --------------------
app.get('/', (req, res) => {
  res.send('Nexachain AI API is running...');
});

// -------------------- Mount Routes --------------------
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/investments', require('./routes/investmentRoutes'));
app.use('/api/referrals', require('./routes/referralRoutes'));
app.use('/api/dashboard', require('./routes/dashboardRoutes'));
app.use('/api/cron', require('./routes/cronRoutes'));

// -------------------- Error Handler Middleware --------------------
app.use(errorHandler);

// -------------------- Initialize Scheduler --------------------
initRoiScheduler();

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});

// -------------------- Handle unhandled promise rejections --------------------
process.on('unhandledRejection', (err, promise) => {
  console.error(`Unhandled Rejection Error: ${err.message}`);
  // -------------------- Close server & exit process --------------------
  server.close(() => process.exit(1));
});

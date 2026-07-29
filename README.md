# NEXACHAIN AI 

A full-stack investment and multi-level referral platform built entirely using the MERN stack. This project was developed as part of the Nexachain AI technical assessment, covering database schema design, secure REST APIs, automated ROI scheduling, referral income logic, and a responsive React dashboard.

### 🌐 Live Deployment Links
- **Frontend (Vercel):** [https://nexachain-ai-proj.vercel.app](https://nexachain-ai-proj.vercel.app)
- **Backend API (Render/Railway):** [https://nexachain-ai-proj-osab.vercel.app](https://nexachain-ai-proj-osab.vercel.app)

---

## What This Project Does

Users can register on the platform, add funds to their wallet, and activate investment plans that earn them a daily return on investment. When a user refers someone who also invests, the referrer receives a percentage of the investment as commission — and this cascades up to three levels deep, so even the referrer's referrer benefits.

Everything runs automatically. A cron job fires every night at midnight, calculates the day's ROI for every active investment, and credits it directly to each user's wallet. The whole system is designed so that even if the scheduler accidentally runs twice, no one gets paid double.

---

## Tech Stack

**Backend**
- Node.js with Express.js
- MongoDB with Mongoose ODM
- JSON Web Tokens (JWT) for authentication
- bcryptjs for password hashing
- node-cron for task scheduling
- dotenv for environment configuration

**Frontend**
- Next.js 15 (React App Router)
- Tailwind CSS v4
- Axios for API calls
- React Hot Toast for notifications
- Lucide React for icons
- Custom SVG earnings chart (no external chart library needed)

---

## Project Structure

```
NEXACHAIN AI Proj/
├── backend/
│   ├── config/
│   │   └── db.js                   # MongoDB connection
│   ├── controllers/
│   │   ├── authController.js        # Register & login logic
│   │   ├── dashboardController.js   # Overview stats & deposit
│   │   ├── investmentController.js  # Create & list investments
│   │   └── referralController.js    # Direct referrals & tree
│   ├── cron/
│   │   └── roiScheduler.js          # Idempotent daily ROI cron job
│   ├── middleware/
│   │   ├── authMiddleware.js        # JWT route protection
│   │   └── errorMiddleware.js       # Global error handler
│   ├── models/
│   │   ├── User.js                  # User schema
│   │   ├── Investment.js            # Investment plan schema
│   │   ├── ReferralIncome.js        # Level commission records
│   │   └── RoiHistory.js            # Daily ROI transaction log
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── investmentRoutes.js
│   │   ├── referralRoutes.js
│   │   ├── dashboardRoutes.js
│   │   └── cronRoutes.js            # Manual ROI trigger (dev only)
│   ├── services/
│   │   ├── roiService.js            # Daily ROI calculation logic
│   │   └── referralService.js       # Multi-level commission distribution
│   ├── .env                         # Environment variables (not committed)
│   ├── package.json
│   └── server.js
│
└── frontend/
    ├── public/
    │   └── logo.png                 # Transparent Nexa Chain logo
    ├── src/
    │   ├── app/
    │   │   ├── dashboard/page.js    # Main dashboard UI
    │   │   ├── login/page.js        # Login page
    │   │   ├── register/page.js     # Registration page
    │   │   ├── globals.css
    │   │   └── layout.js
    │   ├── components/
    │   │   ├── Common/Navbar.jsx
    │   │   ├── Dashboard/EarningsChart.jsx
    │   │   └── Dashboard/ReferralTree.jsx
    │   └── context/
    │       └── AuthContext.js       # Auth state, JWT management
    ├── .env.local                   # Frontend env vars (not committed)
    └── package.json
```

---

## Getting Started

### Prerequisites

Make sure you have these installed on your machine before you begin:

- Node.js v18 or higher
- npm v9 or higher
- A MongoDB database (local or MongoDB Atlas)

---

### Step 1 — Clone the Repository

```bash
git clone https://github.com/Amansagar1/NEXACHAIN_AI_PROJ.git
cd "NEXACHAIN_AI_PROJ"
```

---

### Step 2 — Set Up the Backend

Navigate into the backend folder and install dependencies:

```bash
cd backend
npm install
```

Create a `.env` file in the `backend/` directory with the following variables:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string_here
JWT_SECRET=your_super_secret_jwt_key_here
NODE_ENV=development
```

> **MONGO_URI**: You can get this from MongoDB Atlas or use `mongodb://localhost:27017/nexachain` for a local instance.  
> **JWT_SECRET**: Use any long, random string. Something like `nexachain_jwt_2025_secret` works fine for development.

Start the backend server:

```bash
npm run dev
```

The API will be available at `http://localhost:5000`.

---

### Step 3 — Set Up the Frontend

Open a new terminal window, navigate to the frontend folder, and install dependencies:

```bash
cd frontend
npm install
```

Create a `.env.local` file in the `frontend/` directory:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
NEXT_PUBLIC_SHOW_DEBUG_ACTIONS=true
```

> Set `NEXT_PUBLIC_SHOW_DEBUG_ACTIONS=true` to show the "Run Cron" button on the dashboard, which lets you manually trigger the ROI distribution for testing. Set it to `false` for a clean production view.

Start the frontend development server:

```bash
npm run dev
```

The app will be available at `http://localhost:3000`.

---

## Environment Variables Reference

### Backend (`backend/.env`)

| Variable | Required | Description |
|----------|----------|-------------|
| `PORT` | No | Port the Express server listens on. Defaults to 5000. |
| `MONGO_URI` | Yes | Full MongoDB connection string |
| `JWT_SECRET` | Yes | Secret key used to sign and verify JWT tokens |
| `NODE_ENV` | No | Set to `production` in deployed environments |

### Frontend (`frontend/.env.local`)

| Variable | Required | Description |
|----------|----------|-------------|
| `NEXT_PUBLIC_API_URL` | Yes | Base URL of the backend API |
| `NEXT_PUBLIC_SHOW_DEBUG_ACTIONS` | No | Shows manual cron trigger button when `true` |

---

## API Documentation

All protected routes require the following header:

```
Authorization: Bearer <your_jwt_token>
```

---

### Authentication

#### `POST /api/auth/register`
Creates a new user account. Optionally accepts a referral code to link the user under a sponsor.

**Request Body:**
```json
{
  "fullName": "Aman Sagar",
  "email": "aman@example.com",
  "mobileNumber": "9876543210",
  "password": "securepassword123",
  "referralCode": "NX1234"
}
```

**Response:**
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5...",
  "user": {
    "_id": "...",
    "fullName": "Aman Sagar",
    "email": "aman@example.com",
    "referralCode": "NXABC12",
    "walletBalance": 0
  }
}
```

---

#### `POST /api/auth/login`
Authenticates a user and returns a JWT token.

**Request Body:**
```json
{
  "email": "aman@example.com",
  "password": "securepassword123"
}
```

**Response:**
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5...",
  "user": { ... }
}
```

---

### Dashboard

#### `GET /api/dashboard/overview` *(Protected)*
Returns a summary of the authenticated user's account — wallet balance, total investments, ROI earned, and referral income.

#### `GET /api/dashboard/history` *(Protected)*
Returns the full transaction history including all investments, ROI payout records, and referral commissions.

#### `POST /api/dashboard/deposit` *(Protected)*
Adds funds to the user's wallet for testing purposes. Simulates a payment gateway deposit.

**Request Body:**
```json
{ "amount": 5000 }
```

---

### Investments

#### `POST /api/investments` *(Protected)*
Creates a new investment under the logged-in user's account. Deducts the amount from the wallet and activates the plan.

**Request Body:**
```json
{
  "amount": 1000,
  "planName": "Premium"
}
```

Available plans: `Starter` (1.0% daily), `Premium` (1.5% daily), `Enterprise` (2.0% daily).

#### `GET /api/investments` *(Protected)*
Returns all investments belonging to the authenticated user.

---

### Referrals

#### `GET /api/referrals/direct` *(Protected)*
Returns a list of all users who registered using the current user's referral code.

#### `GET /api/referrals/tree` *(Protected)*
Returns the complete referral hierarchy as a nested tree structure, up to 3 levels deep.

---

### Cron (Developer Only)

#### `POST /api/cron/trigger-roi` *(Protected)*
Manually triggers the ROI distribution cycle. Useful during development to test ROI calculations without waiting until midnight. The process is idempotent — safe to call multiple times per day without double crediting.

**Response:**
```json
{
  "success": true,
  "data": {
    "processed": 4,
    "alreadyPaid": 1,
    "totalDistributed": 415.50
  }
}
```

---

## Business Logic — How It Works

### Daily ROI Distribution

The ROI scheduler runs every day at `00:00 AM` using `node-cron`. For each active investment that hasn't already received ROI today, it:

1. Calculates the daily return (`amount × dailyRoiPercentage / 100`)
2. Creates a ROI history record with today's date
3. Adds the amount to the user's wallet balance

To prevent duplicate crediting, the system checks whether a `RoiHistory` record already exists for that investment on the current calendar date before processing. If it does, it skips that investment entirely.

Plans automatically expire after their duration ends and get marked as `Completed`.

---

### Referral / Level Income

When a user makes an investment, the system walks up the referral tree (up to 3 levels) and distributes a percentage of the investment amount to each sponsor:

| Level | Commission Rate |
|-------|----------------|
| Level 1 (Direct Referrer) | 5% |
| Level 2 (Referrer's Referrer) | 3% |
| Level 3 (One More Level Up) | 2% |

Each distribution is recorded in the `ReferralIncome` collection and credited to that user's wallet balance.

---

## Assumptions Made During Development

1. **No real payment gateway** — The deposit API simulates fund loading directly into the wallet. In a production environment, this would be replaced with a payment provider integration (Razorpay, Stripe, etc.).

2. **Investment duration** — Plans are set to a fixed 30-day duration by default. The start and end dates are calculated at the time of investment creation.

3. **Referral code format** — Referral codes are auto-generated at registration as a 6-character alphanumeric string prefixed with `NX` (e.g., `NXABC12`).

4. **JWT expiry** — Tokens are set to expire after 7 days. Users are redirected to the login page automatically when the token becomes invalid.

5. **Referral depth** — The platform supports referral commission distribution up to 3 levels. Beyond level 3, no commission is distributed.

6. **Cron job requires persistent server** — Since the ROI scheduler runs inside the Node.js process using `node-cron`, it requires a long-running server environment. Serverless platforms like Vercel Functions are not suitable for the backend. Use Render, Railway, or a VPS for deployment.

7. **Single currency** — All monetary values are handled in Indian Rupees (₹ INR).

---

## Security Practices

- Passwords are hashed using **bcryptjs** with a salt factor of 10 before being stored in the database
- All sensitive routes are protected by JWT middleware that verifies token integrity on every request
- Environment variables (database URI, JWT secret) are never committed to the repository
- CORS is configured to restrict cross-origin requests in production
- Input validation is performed in controllers before any database operations

---

## Postman Collection

A ready-to-use Postman collection is included in the repository root:

📄 `nexachain_api_collection.json`

Import this file into Postman to get pre-configured requests for every API endpoint, including example request bodies and proper authorization headers.

---

## Author

**K. Aman Sagar**  
MERN Stack Developer  
GitHub: [github.com/Amansagar1](https://github.com/Amansagar1)

---

*Built with care for the Nexachain AI Technical Assessment.*

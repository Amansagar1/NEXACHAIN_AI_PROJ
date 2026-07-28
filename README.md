# Nexachain AI - Investment & Referral MERN Platform

A high-performance MERN-stack (MongoDB, Express, Next.js, Node.js) investment and referral-based platform featuring real-time automated daily ROI calculations (with idempotency safeguards) and a multi-level referral commission distribution system (3 levels deep).

---

## Folder Structure

```
d:/proj/NEXACHAIN AI Proj/
├── backend/                  # Node.js + Express.js API server
│   ├── config/               # Database configurations
│   ├── controllers/          # Request handler controllers
│   ├── cron/                 # automated cron job (node-cron)
│   ├── middleware/           # Auth and error handling middlewares
│   ├── models/               # Mongoose schema models
│   ├── routes/               # API route definitions
│   └── services/             # Core business logic services
│
└── frontend/                 # React + Next.js App Router Client
    ├── src/
    │   ├── components/       # Common visual components (Navbar, ReferralTree, Charts)
    │   ├── context/          # Global AuthContext & state management
    │   └── app/              # Next.js pages (Login, Register, Dashboard)
```

---

## Tech Stack & Highlights

- **Backend**: Node.js & Express.js with Mongoose ODM.
- **Frontend**: Next.js (React 19) App Router, custom dark-themed CSS system, and responsive SVG visual charts.
- **Security**: JWT-based authentication with router-level and API-level authorization guards.
- **Scheduler**: Automated cron using `node-cron` with a robust **idempotency guard** to prevent double-crediting.
- **Referral Hierarchy**: Real-time 3-level-deep upline distribution (Level 1: 5%, Level 2: 3%, Level 3: 1%).
- **Verification Suite**: Includes an in-memory simulation test script (`verify.js`) to validate logic automatically.

---

## Environment Variables

### Backend Configuration (`backend/.env`)
Create a `.env` file in the `backend/` directory:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/nexachain
JWT_SECRET=your_super_secret_jwt_key
JWT_EXPIRE=24h
NODE_ENV=development
```

### Frontend Configuration (`frontend/.env.local`)
Create a `.env.local` file in the `frontend/` directory:
```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

---

## Getting Started

### Prerequisites
- Node.js (v18+)
- MongoDB running locally (port 27017) or MongoDB Atlas connection URI.

### Installation & Run

1. **Clone and Navigate**:
   ```bash
   cd "d:/proj/NEXACHAIN AI Proj"
   ```

2. **Start Backend Server**:
   ```bash
   cd backend
   npm install
   # Run in development mode
   npm run dev
   ```

3. **Start Frontend Client**:
   ```bash
   cd ../frontend
   npm install
   # Run in development mode
   npm run dev
   ```
   Open `http://localhost:3000` in your browser.

4. **Run Verification Script**:
   To run backend tests locally (with fallback to an in-memory simulation if MongoDB is not running):
   ```bash
   cd backend
   node verify.js
   ```

---

## API Documentation

### Authentication APIs
* **POST `/api/auth/register`**: Registers a new user. Generates a unique referral code.
  - Body: `{ "fullName": "Aman Sagar", "email": "aman.sagar@example.com", "mobileNumber": "1234567890", "password": "securepassword", "referralCode": "NX1234" (optional) }`
* **POST `/api/auth/login`**: Authenticates user and returns JWT.
  - Body: `{ "email": "aman.sagar@example.com", "password": "securepassword" }`
* **GET `/api/auth/me`**: Returns profile of logged-in user (Private).

### Investment APIs
* **POST `/api/investments`**: Creates an investment and triggers referral commission (Private).
  - Body: `{ "amount": 1200, "planName": "Premium" }`
  - Validations:
    - **Starter Plan**: Min $100 - Max $999, Daily ROI: 1.0%, Duration: 100 Days.
    - **Premium Plan**: Min $1000 - Max $4999, Daily ROI: 1.5%, Duration: 120 Days.
    - **Enterprise Plan**: Min $5000+, Daily ROI: 2.0%, Duration: 150 Days.
* **GET `/api/investments`**: Retrieves all investments for the logged-in user (Private).

### Dashboard APIs
* **GET `/api/dashboard/overview`**: Returns card stats (total invested, balance, current ROI rate, total earnings) (Private).
* **GET `/api/dashboard/history`**: Returns transaction logs (investment logs, ROI logs, referral income logs) (Private).
* **POST `/api/dashboard/deposit`**: Simulator to deposit fake USD to test investment flow (Private).
  - Body: `{ "amount": 5000 }`

### Referral Network APIs
* **GET `/api/referrals/direct`**: Lists direct referrals (Private).
* **GET `/api/referrals/tree`**: Returns the complete 3-level-deep nested hierarchical tree starting from the user (Private).

### Developer Trigger APIs
* **POST `/api/cron/trigger-roi`**: Manually fires the daily ROI scheduler (Private).
  - Body: `{ "date": "2026-07-27" (optional) }`

---

## Assumptions & Design Decisions

1. **Wallet Integration**: Since an investment requires capital, users starting with $0 must first deposit funds to purchase a plan. We added a "Deposit Simulator" in the dashboard.
2. **Referral Commission trigger**: Level commissions (5%, 3%, 1%) are calculated based on the investor's principal purchase and are distributed instantly to the upline parents' wallet balances upon investment creation.
3. **Idempotency Safeguard**: In `RoiHistory`, a unique compound index `{ investment: 1, dateString: 1 }` is defined in MongoDB. If the scheduler is executed multiple times in the same day, duplicate database entries fail, preventing double-crediting.
4. **Suspended Accounts**: Suspended users are bypassed during both level income distribution and daily ROI processing, protecting the platform integrity.

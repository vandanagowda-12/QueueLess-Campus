# QueueLess Campus

**Predict Your Waiting Time. Save Your Valuable Time.**

QueueLess Campus is an intelligent, real-time campus queue monitoring, waiting-time prediction, virtual token, and administration platform designed for college facilities including the **Canteen**, **Xerox Shop**, **Administrative Office**, **Library**, and **Fees Counter**.

---

## Key Features

### Student Experience
- **Authentication & Demo Access**: Splash screen, Welcome flow, Student Registration (`Full Name`, `College Email`, `Student ID`, `Password`), Login, Password Reset, Profile management, plus one-tap **Student Demo Login** and **Admin Demo Login**.
- **Live Campus Queues**: Real-time monitoring cards showing queue counts, congestion levels (Low / Moderate / High / Critical), open/closed status, average service times, and live update timestamps.
- **Intelligent Waiting-Time Prediction**: Uses `(People Ahead × Avg Service Time) ÷ Active Counters` with active counter speed weighting and historical session refinement when recorded data is available.
- **Smart Recommendations**: Automatically compares open campus services, recommends the fastest option, lists alternatives, and lets students compare two or more locations side by side (never recommending closed services).
- **Virtual Queue & Digital Tokens**: Duplicate-free token issuance, live position tracking (`Waiting`, `Approaching`, `Called`, `Serving`, `Completed`, `Cancelled`, `Missed`), QR code verification ticket, and token history.
- **QR Verification & Camera Scanning**: Generates scannable QR verification codes (`QLC-...`) and includes a live browser camera scanner (`html5-qrcode`) with manual fallback.
- **Smart Notifications & Student Reporting**: Unread notification centre, browser notification support when permitted, queue issue reporting (with optional image attachment), and 5-star post-service feedback.

### Admin Control Centre
- **Operational Dashboard**: Real-time KPIs for campus locations, active counters, people waiting, active tokens, pending reports, and completed tokens.
- **Location & Counter Management**: Add/edit/remove locations, open/close services, set service speeds, and add/toggle multiple counters per facility.
- **Queue & Token Management**: Adjust queue counts, call next token directly to a counter, update token statuses, and scan/verify student QR tokens.
- **Reports, Notifications, Analytics & Settings**: Approve/reject/resolve student reports, broadcast announcements, inspect Today / This Week / This Month charts & prediction accuracy, configure congestion thresholds, and reset demonstration data.

---

## Project Architecture

```text
├── server.ts                      # Express server + Vite middleware + /api/tokens/allocate + /api/download-source ZIP
├── firebase.json                  # Firebase Realtime Database & Hosting config
├── database.rules.json            # Role-based Firebase RTDB security rules
├── public/firebase-messaging-sw.js
├── src/
│   ├── models/types.ts            # TypeScript models matching RTDB nodes
│   ├── utils/queueCalculations.ts # Waiting-time formula, congestion & recommendations
│   ├── services/
│   │   ├── firebaseConfig.ts      # Safe Firebase RTDB / Auth / Messaging initializer
│   │   ├── seedData.ts            # Initial demonstration dataset
│   │   └── dataService.ts         # Unified RTDB + localStorage Demo persistence
│   ├── hooks/useQueueLessStore.tsx
│   ├── components/                # Reusable Material-inspired UI & charts
│   ├── pages/                     # 34 complete Student & Admin screens
│   ├── styles/theme.css
│   └── App.tsx
└── README.md
```

---

## Running Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server on port `3000`:
   ```bash
   npm run dev
   ```
3. Build for production:
   ```bash
   npm run build
   ```

## Enabling Live Firebase Realtime Database (Optional)

The app runs immediately in **Persistent Demonstration Mode** using `localStorage` + `BroadcastChannel` sync without needing external keys.

To connect your own Firebase project:
1. Copy `.env.example` to `.env` and fill in your `VITE_FIREBASE_*` credentials.
2. Deploy `database.rules.json` to your Firebase Realtime Database.
3. Optionally configure `FIREBASE_FCM_SERVER_KEY` on the server for background FCM push dispatch.

<div align="center">

# 🚗 HubDrive

### *Pick up here. Drop off anywhere.*

**India's first hub-to-hub vehicle rental platform — rent from one city, drop off in another.**

[![Node.js](https://img.shields.io/badge/Node.js-18+-339933?style=flat&logo=node.js&logoColor=white)](https://nodejs.org)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=flat&logo=react&logoColor=black)](https://react.dev)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=flat&logo=mongodb&logoColor=white)](https://mongodb.com)
[![Socket.io](https://img.shields.io/badge/Socket.io-4.x-010101?style=flat&logo=socket.io)](https://socket.io)
[![License](https://img.shields.io/badge/License-MIT-blue?style=flat)](LICENSE)

[Features](#-features) • [Tech Stack](#-tech-stack) • [Getting Started](#-getting-started) • [API Docs](#-api-reference) • [Flow](#-booking-flow) • [Screenshots](#-screenshots)

</div>

---

## 🌟 What Makes HubDrive Unique

Traditional rental platforms require you to return the vehicle to the same location. **HubDrive eliminates that constraint.**

- Customer picks up a car in **Varanasi** → drops it off in **Jaipur**
- The Jaipur rental service vendor **receives** the vehicle into their fleet
- The vehicle is now **available in Jaipur** for the next customer
- The network **self-balances** across cities automatically

This creates a decentralised, inter-city rental network operated by independent vendors — no central fleet management needed.

---

## ✨ Features

### For Customers
- 🔍 **City-first search** — browse by source city, choose a rental service, pick a vehicle
- 🗺️ **One-way trips** — pick up in any city, drop off in any other city
- 📅 **Time-based billing** — pay by the hour (rounded up to full days)
- 💳 **Multiple payment methods** — Wallet, Razorpay (UPI/Card), Cash
- 💰 **Smart wallet** — top up via Razorpay, withdraw to UPI/bank account
- 🔐 **Firebase phone OTP** + Google OAuth login
- 📄 **KYC verification** — upload Driving Licence + Aadhaar
- 📦 **Handover media** — upload photos/video at pickup and dropoff
- ⭐ **Ratings** — rate vendors after each trip
- 💬 **3-way chat** — communicate with both source and destination vendors

### For Vendors
- 🏪 **Register your rental service** — any city, any address
- 🚗 **Fleet management** — add, edit, delete vehicles with custom pricing and security deposits
- 📋 **2-step booking approval** — review customer KYC, assign destination vendor, approve/decline
- 📸 **Handover media review** — compare pickup vs dropoff photos
- 🔧 **Manual deposit release** — full refund, or deduct for damages
- 📊 **Revenue dashboard** — monthly chart, active bookings, fleet status
- 🔔 **Real-time notifications** — Socket.io powered live updates
- 💸 **Instant payouts** — earnings credited on trip completion

### For Platform
- 💰 **Platform fee collection** — configurable % automatically credited to admin wallet
- 📈 **Network analytics** — top routes, total trips, revenue across all cities
- 🛡️ **Rate limiting** — protect API from abuse
- 🔒 **Helmet + CORS** — production-ready security headers

---

## 🛠 Tech Stack

### Backend
| Technology | Purpose |
|---|---|
| **Node.js + Express 4** | REST API server |
| **MongoDB + Mongoose** | Database + ODM |
| **Socket.io 4** | Real-time chat, notifications, live tracking |
| **JWT + bcryptjs** | Authentication + password hashing |
| **Passport.js** | Google OAuth 2.0 strategy |
| **Firebase Admin SDK** | Phone OTP verification |
| **Razorpay** | Payment gateway (top-up + payouts) |
| **Multer** | File upload handling |
| **Helmet + express-rate-limit** | Security middleware |

### Frontend
| Technology | Purpose |
|---|---|
| **React 18 + Vite** | UI framework + build tool |
| **Redux Toolkit** | Global state management |
| **React Router v6** | Client-side routing |
| **Socket.io Client** | Real-time communication |
| **Firebase SDK** | Phone OTP on client |
| **Axios** | HTTP client |
| **Tailwind CSS** | Utility-first styling |
| **Lucide React** | Icon library |
| **React Hot Toast** | Toast notifications |
| **date-fns** | Date formatting |

---

## 📁 Project Structure

```
hubdrive/
├── server/                          # Node.js backend
│   ├── config/
│   │   ├── db.js                    # MongoDB connection
│   │   ├── cloudinary.js            # Cloudinary setup
│   │   ├── firebase.config.js       # Firebase Admin SDK
│   │   ├── passport.config.js       # Google OAuth strategy
│   │   └── firebase-service-account.json  # ← you add this
│   ├── controllers/
│   │   ├── auth.controller.js       # Register, login, Google callback
│   │   ├── otp.controller.js        # Firebase phone OTP
│   │   ├── booking.controller.js    # Full booking lifecycle
│   │   ├── handover.controller.js   # Pickup/dropoff media, damage reports
│   │   ├── payment.controller.js    # Razorpay top-up + payouts
│   │   ├── vehicle.controller.js    # Fleet CRUD
│   │   ├── kyc.controller.js        # KYC submission + verification
│   │   └── chat.controller.js       # Chat history
│   ├── models/
│   │   ├── User.model.js            # Customer + Vendor schemas
│   │   ├── Vehicle.model.js         # Vehicle + hub relocation
│   │   └── Booking.model.js         # Full booking FSM
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── booking.routes.js
│   │   ├── vehicle.routes.js
│   │   ├── vendor.routes.js         # City search, vendor lookup
│   │   ├── payment.routes.js
│   │   ├── kyc.routes.js
│   │   └── chat.routes.js
│   ├── middleware/
│   │   ├── auth.middleware.js       # JWT protect
│   │   ├── role.middleware.js       # vendorOnly, customerOnly, requireKYC
│   │   └── upload.middleware.js     # Multer for images + videos
│   ├── sockets/
│   │   ├── chat.socket.js           # 3-way real-time chat
│   │   └── tracking.socket.js       # Live GPS tracking
│   ├── utils/
│   │   ├── calculatePrice.js        # Time-based billing (ceil to full day)
│   │   ├── generateToken.js
│   │   ├── seeder.js                # 30 vendors × 10 cities demo data
│   │   └── ocrExtract.js
│   ├── server.js                    # Express app entry point
│   └── package.json
│
└── client/                          # React frontend
    ├── src/
    │   ├── pages/
    │   │   ├── Landing.jsx           # Public landing with network stats
    │   │   ├── Login.jsx             # Email + Phone OTP + Google login
    │   │   ├── Register.jsx          # Registration with vendor service setup
    │   │   ├── Dashboard.jsx         # Customer dashboard
    │   │   ├── VehiclesPage.jsx      # City → Service → Vehicles browse flow
    │   │   ├── BookingPage.jsx       # Booking form + destination picker
    │   │   ├── BookingsPage.jsx      # All bookings with full action set
    │   │   ├── VendorPanel.jsx       # Vendor overview + pending requests
    │   │   ├── ChatPage.jsx          # 3-way chat interface
    │   │   ├── KYCPage.jsx           # KYC document upload
    │   │   ├── WalletPage.jsx        # Top-up + withdrawal
    │   │   ├── TrackingPage.jsx      # Live vehicle tracking
    │   │   └── VerifyPhonePage.jsx   # Phone verification for Google users
    │   ├── components/
    │   │   ├── ui/                   # Navbar, Modal, Loader
    │   │   ├── vendor/               # BookingDetailModal, FleetTable
    │   │   ├── booking/              # HandoverUpload, DamageReport, RatingModal
    │   │   ├── kyc/                  # DocumentUpload, OCRPreview
    │   │   └── map/                  # HubMap, VehicleMarker
    │   ├── store/
    │   │   └── slices/               # authSlice, bookingSlice, vehicleSlice, chatSlice
    │   ├── hooks/
    │   │   ├── useAuth.js
    │   │   ├── useSocket.js
    │   │   └── useMapbox.js
    │   ├── services/
    │   │   ├── api.js                # Axios instance with interceptors
    │   │   └── firebase.js           # Firebase client SDK
    │   └── utils/
    │       ├── formatters.js
    │       └── validators.js
    └── package.json
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- MongoDB Atlas account (free tier works)
- Razorpay account (test mode)
- Firebase project with Phone Authentication enabled
- Google Cloud OAuth 2.0 credentials

### 1. Clone the repository

```bash
git clone https://github.com/yourusername/hubdrive.git
cd hubdrive
```

### 2. Install dependencies

```bash
# Backend
cd server
npm install

# Frontend
cd ../client
npm install
```

### 3. Configure environment variables

Create `server/.env`:

```env
# ── Database ──────────────────────────────────────────────────────────────────
MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/hubdrive

# ── Auth ──────────────────────────────────────────────────────────────────────
JWT_SECRET=your_super_secret_jwt_key_min_32_chars
JWT_EXPIRES_IN=7d

# ── Server ────────────────────────────────────────────────────────────────────
PORT=5000
NODE_ENV=development
CLIENT_URL=*

# ── Google OAuth ──────────────────────────────────────────────────────────────
GOOGLE_CLIENT_ID=your_client_id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-your_secret
GOOGLE_CALLBACK_URL=http://localhost:5000/api/auth/google/callback

# ── Razorpay ──────────────────────────────────────────────────────────────────
RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxx
RAZORPAY_KEY_SECRET=your_razorpay_secret
RAZORPAY_ACCOUNT_NUMBER=your_razorpay_account  # Optional, for payouts

# ── Cloudinary (optional — local storage used if not set) ────────────────────
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# ── Platform ──────────────────────────────────────────────────────────────────
SECURITY_DEPOSIT=2000
PLATFORM_FEE_PERCENT=10
PLATFORM_ACCOUNT_EMAIL=admin@yourdomain.com  # Receives platform fees
```

Create `client/.env`:

```env
# API
VITE_API_BASE_URL=            # Leave empty — auto-detects from window.location.hostname

# Firebase
VITE_FIREBASE_API_KEY=AIzaSy...
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123:web:abc...
```

### 4. Set up Firebase (for phone OTP)

1. Go to [console.firebase.google.com](https://console.firebase.google.com)
2. Create a project → Authentication → Sign-in method → Enable **Phone**
3. Project Settings → Service Accounts → **Generate new private key**
4. Save the downloaded JSON as `server/config/firebase-service-account.json`
5. Add `config/firebase-service-account.json` to your `.gitignore`

### 5. Seed the database

```bash
cd server
npm run seed
```

This creates:
- 1 demo customer
- **30 vendors** across 10 cities (3 rental services per city)
- **60 vehicles** (2 per vendor)
- 1 sample completed booking (Mumbai → Pune)

### 6. Run the application

```bash
# Terminal 1 — Backend
cd server
npm run dev
# → http://localhost:5000

# Terminal 2 — Frontend
cd client
npm run dev
# → http://localhost:5173
```

### Access on other devices (same network)

Vite will print a **Network URL** like `http://192.168.1.x:5173` — open that on any device on your network. The API auto-discovers the right IP via `window.location.hostname`.

---

## 👤 Demo Accounts

After seeding:

| Role | Email | Password |
|---|---|---|
| Customer (KYC verified) | `customer@demo.com` | `demo123` |
| Mumbai Rides (vendor) | `mumbai.rides@demo.com` | `demo123` |
| Mumbai Wheels (vendor) | `mumbai.wheels@demo.com` | `demo123` |
| Pune Rides (vendor) | `pune.rides@demo.com` | `demo123` |
| Varanasi Rides (vendor) | `varanasi.rides@demo.com` | `demo123` |
| Jaipur Rides (vendor) | `jaipur.rides@demo.com` | `demo123` |

**Pattern:** `{city}.{rides|wheels|motors}@demo.com` / `demo123`

All 10 cities: Mumbai, Pune, Delhi, Bangalore, Hyderabad, Chennai, Jaipur, Goa, Varanasi, Agra

---

## 📖 Booking Flow

```
                    CUSTOMER
                       │
           1. Search source city
           2. Pick rental service
           3. Browse vehicles
           4. Select vehicle
           5. Choose destination city + rental service
           6. Set pickup & return date/time
           7. Choose payment method
           8. Confirm booking
                       │
                       ▼
              [status: pending]
                       │
              SOURCE VENDOR
              Reviews customer KYC
              Selects destination vendor
              Clicks "Approve & Forward"
                       │
                       ▼
       [status: awaiting_destination_vendor]
                       │
           DESTINATION VENDOR
           Reviews booking details
           Sees source vendor + customer info
           Approves or Declines
           (if declined → source vendor picks another)
                       │
                       ▼
               [status: active]
                       │
              CUSTOMER picks up vehicle
              Uploads pickup photos/video
                       │
                       ▼
              [status: in_transit]
                       │
           CUSTOMER drops vehicle at
           destination rental service
           Marks as dropped
                       │
                       ▼
        [status: dropped_at_destination]
                       │
           DESTINATION VENDOR
           Verifies vehicle received
           Uploads dropoff photos/video
           Compares with pickup media
           Raises damage report if needed
           Marks vehicle as received
                       │
                       ▼
       [status: completed_by_destination]
           Vehicle now in destination fleet ⭐
           Source vendor paid (rental - fee)
           Platform fee credited to admin
                       │
           SOURCE VENDOR
           Reviews trip completion
           Releases security deposit
           (full refund or deduct for damage)
                       │
                       ▼
               [status: completed]
           Customer deposit returned
           Both parties can now rate ⭐
```

---

## 🌐 API Reference

### Authentication
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register (customer or vendor) |
| POST | `/api/auth/login` | Email/password login |
| GET | `/api/auth/google` | Initiate Google OAuth |
| GET | `/api/auth/google/callback` | Google OAuth callback |
| POST | `/api/auth/register-with-phone` | Register with Firebase phone OTP |
| POST | `/api/auth/verify-phone` | Login with phone OTP |
| POST | `/api/auth/link-phone` | Add phone to existing account |
| GET | `/api/auth/me` | Get current user profile |
| PUT | `/api/auth/profile` | Update profile + bank details |
| PATCH | `/api/auth/wallet` | Top up wallet |

### Vehicles
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/vehicles` | Browse vehicles (filter by city, category, vendorId) |
| GET | `/api/vehicles/hubs` | Cities with available vehicles |
| GET | `/api/vehicles/vendor/my-fleet` | Own fleet + vehicles currently at hub |
| POST | `/api/vehicles` | Add vehicle (vendor) |
| GET | `/api/vehicles/:id` | Vehicle details |
| PUT | `/api/vehicles/:id` | Update vehicle |
| PATCH | `/api/vehicles/:id/availability` | Toggle availability |
| DELETE | `/api/vehicles/:id` | Soft delete |

### Vendors
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/vendors/search?city=Mumbai` | Find rental services in a city |
| GET | `/api/vendors/cities` | All cities with registered vendors |
| GET | `/api/vendors/cities-with-vehicles` | Cities with available vehicles + counts |
| GET | `/api/vendors/my-hub` | Current vendor's rental service info |

### Bookings
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/bookings` | Customer + KYC | Create booking |
| GET | `/api/bookings/my` | Customer | My bookings |
| GET | `/api/bookings/vendor` | Vendor | Fleet bookings (start + end vendor) |
| PATCH | `/api/bookings/:id/start-vendor-action` | Vendor | Approve (with endVendorId) or decline |
| PATCH | `/api/bookings/:id/end-vendor-action` | Vendor | Destination vendor approve/decline |
| PATCH | `/api/bookings/:id/status` | Both | Update to in_transit or cancelled |
| PATCH | `/api/bookings/:id/mark-dropped` | Customer | Mark vehicle dropped at destination |
| PATCH | `/api/bookings/:id/mark-received` | Vendor | Destination vendor confirms receipt |
| PATCH | `/api/bookings/:id/release-deposit` | Vendor | Manually release deposit (±damage) |
| POST | `/api/bookings/:id/pickup-media` | Both | Upload pickup photos/video |
| POST | `/api/bookings/:id/dropoff-media` | Both | Upload dropoff photos/video |
| GET | `/api/bookings/:id/media` | Both | Get all handover media |
| POST | `/api/bookings/:id/damage-report` | Vendor | Raise damage claim |
| POST | `/api/bookings/:id/rate` | Both | Submit rating (1–5 stars) |
| GET | `/api/bookings/network-stats` | Public | Platform analytics |

### Payments
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/payment/create-order` | Create Razorpay order for wallet top-up |
| POST | `/api/payment/verify` | Verify payment + credit wallet |
| POST | `/api/payment/save-bank` | Save UPI ID or bank account |
| POST | `/api/payment/withdraw` | Withdraw wallet balance to bank |

### KYC
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/kyc/submit` | Upload DL + Aadhaar |
| GET | `/api/kyc/status` | Get own KYC status |
| GET | `/api/kyc/pending` | Pending reviews (vendor/admin) |
| PATCH | `/api/kyc/:userId/verify` | Approve KYC |
| PATCH | `/api/kyc/:userId/reject` | Reject KYC |

---

## 💰 Money Flow

```
BOOKING CREATED (wallet payment)
  Customer pays:  Rental cost (deducted immediately)
                + Security deposit (locked in wallet)

TRIP COMPLETED (mark-received)
  Source vendor gets:  Rental - Platform fee  (e.g. ₹1,800 - ₹180 = ₹1,620)
  Platform gets:       Platform fee           (e.g. ₹180  → admin wallet)
  Customer:            Security deposit still locked

DEPOSIT RELEASED (release-deposit)
  Full release:        Customer gets full deposit back
  With damage:         Customer gets deposit - damage, vendor gets damage amount

CANCELLATION
  Full refund:         Rental + deposit returned to customer
```

---

## ⚙️ Configuration Reference

| Variable | Default | Description |
|---|---|---|
| `PLATFORM_FEE_PERCENT` | `10` | % taken from each completed trip |
| `SECURITY_DEPOSIT` | `2000` | Global fallback deposit (per-vehicle overrides this) |
| `PLATFORM_ACCOUNT_EMAIL` | — | Email of admin account that receives platform fees |
| `RAZORPAY_ACCOUNT_NUMBER` | — | Required for Razorpay Payouts API (withdrawals) |

---

## 🔌 Socket.io Events

### Client → Server
| Event | Payload | Description |
|---|---|---|
| `join_room` | `{ bookingId }` | Join booking chat room |
| `leave_room` | `{ bookingId }` | Leave room |
| `send_message` | `{ bookingId, content }` | Send message to all parties |
| `typing` | `{ bookingId, isTyping }` | Typing indicator |

### Server → Client
| Event | Description |
|---|---|
| `room_history` | Full message history + participants |
| `receive_message` | New message from any party |
| `typing` | Another user is typing |
| `new_booking_request` | Vendor: new booking arrived |
| `booking_status_change` | Status update notification |
| `destination_vendor_request` | End vendor: assigned to receive vehicle |
| `destination_vendor_declined` | Start vendor: end vendor declined |
| `vehicle_dropped` | End vendor: customer dropped vehicle |
| `ready_to_release_deposit` | Start vendor: ready to release deposit |
| `deposit_released` | Customer: deposit processed |
| `vehicle_arriving` | End vendor: vehicle is coming |
| `damage_report` | Customer: damage claim raised |
| `new_message_notification` | Background tab notification |

---

## 🏗 Deployment

### Backend (Railway / Render / EC2)

```bash
npm run start   # production
npm run dev     # development with nodemon
```

Set environment variables in your hosting platform dashboard.

### Frontend (Vercel / Netlify)

```bash
npm run build   # outputs to dist/
```

Set in Vercel/Netlify:
```
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
# etc.
```

For production, also set in `server/.env`:
```env
GOOGLE_CALLBACK_URL=https://your-api-domain.com/api/auth/google/callback
CLIENT_URL=https://your-frontend-domain.com
NODE_ENV=production
```

---

## 🔒 Security

- **JWT** — all protected routes require `Authorization: Bearer <token>`
- **Razorpay HMAC** — payment signatures verified server-side before crediting wallet
- **Firebase ID Token** — phone OTP tokens verified via Firebase Admin SDK
- **Rate limiting** — 200 req/15min globally, 1000 req/15min on auth routes
- **Helmet** — security headers (CSP, HSTS, etc.)
- **KYC gate** — customers must verify identity before booking
- **Role guards** — `vendorOnly`, `customerOnly` middleware on sensitive routes
- **Deposit safety** — security deposits locked in DB, can only be released by source vendor

---

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch: `git checkout -b feature/amazing-feature`
3. Commit your changes: `git commit -m 'Add amazing feature'`
4. Push to the branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

---

## 👨‍💻 Author

Built with ❤️ for the Indian rental market.

> *HubDrive — Because returning to the same city is so last decade.*

</div>
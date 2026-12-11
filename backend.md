# Backend Architecture - Adventurer

## Technology Stack

- **Core Framework:** Node.js + Express 5 + TypeScript
- **Database:** Google Firebase Admin SDK (Cloud Firestore)
- **Authentication:** JWT (`jsonwebtoken`), `bcryptjs`, HttpOnly cookies, Google OAuth 2.0 (`google-auth-library`) with CSRF `state` validation and one-time exchange codes
- **Media Storage:** Cloudinary (`cloudinary` + `multer`)
- **Payments:** Razorpay (`razorpay`) with HMAC-SHA256 signature verification (dev-only mock fallback outside production)
- **Artificial Intelligence:** Google Gemini (`@google/genai`, default `gemini-2.5-flash`)
- **Geo-Location:** Haversine distance calculations (`src/utils/geo.ts`) over Firestore `Famous_Places`
- **Security:** Custom security headers middleware, in-memory sliding-window rate limiting, CORS origin allowlist, RBAC role guards (`checkRole`)

## Application Structure

```text
backend/
├── src/
│   ├── index.ts              # Express app, CORS, security headers, rate limiters, routes, JSON error handlers
│   ├── config/
│   │   ├── firebase.ts       # Firebase Admin initialization (env JSON or local firebase_key.json)
│   │   └── cloudinary.ts     # Cloudinary SDK configuration
│   ├── middleware/
│   │   ├── auth.ts           # JWT verification, sliding cookie refresh, role checks
│   │   └── security.ts       # Security headers & per-IP rate limiter
│   ├── routes/
│   │   ├── authRoutes.ts     # /register, /login, /logout, /me, /forgot-password, /reset-password, /google/*
│   │   ├── userRoutes.ts     # /api/user/profile, /api/user/profile/update, /api/user/:id/public-profile
│   │   ├── trekRoutes.ts     # /api/listings, /api/my-listings (organizer-only)
│   │   ├── marketplaceRoutes.ts # /api/guides, /api/guides/:id/reviews, /api/bookings/guide-reserve, /api/users/onboarding-progression
│   │   ├── postRoutes.ts     # /api/posts, /api/posts/:id/like, /api/posts/:id/comment
│   │   ├── blogRoutes.ts     # /api/blogs, /api/blogs/:id/comment
│   │   ├── uploadRoutes.ts   # /api/upload (authenticated Cloudinary media upload)
│   │   ├── paymentRoutes.ts  # /api/payment/create-order, /api/payment/verify
│   │   ├── locationRoutes.ts # /api/nearby-spots
│   │   ├── chatbotRoutes.ts  # /chatbot (authenticated Gemini travel assistant)
│   │   ├── contactRoutes.ts  # /contact
│   │   └── userQueryRoutes.ts# /api/user-query (POST public, GET admin-only)
│   └── utils/
│       └── geo.ts            # Haversine distance & nearby Famous_Places lookup
└── scripts/
    ├── migrateImages.ts      # Upload local public/assets media to Cloudinary
    └── replaceAssets.ts      # Replace /assets/* references across frontend source with Cloudinary URLs
```

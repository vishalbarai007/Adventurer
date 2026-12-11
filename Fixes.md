# Adventurer — Complete Security, Bug & UI/UX Fixes Changelog

This document records every issue resolved across **P0 (Critical)**, **P1 (High)**, **P2 (Medium)**, and **P3 (Low)** priorities from the full-stack audit of the Adventurer application (`backend/` and `frontend/`), along with root causes, exact file-level changes, and live verification results.

---

## Verification Summary (Before vs. After)

| Check | Before Fixes | After Fixes |
| --- | --- | --- |
| Backend TypeScript (`tsc --noEmit` & `npm run build`) | Passed (with unchecked `any` & security gaps) | **Pass (0 errors)** |
| Frontend TypeScript (`tsc -b`) | Passed with hidden runtime mismatches | **Pass (0 errors)** |
| Frontend ESLint (`npm run lint`) | **Failed — 100 problems (81 errors, 19 warnings)** | **Pass — 0 errors** (3 standard Shadcn `react-refresh` warnings) |
| Frontend Production Build (`vite build`) | Bundled unused 2.1 MB CSS asset (`pexels-ofir-eliav-...`) | **Pass** (unused 2.1 MB image excluded) |
| `GET /api/user/profile` (unauth) | `404` HTML (missing route) | **`401` JSON** (`Unauthorized: No token provided`) |
| `GET /api/user-query` (unauth) | `200` leaking PII queries publicly | **`401` JSON** (admin-only) |
| `POST /api/upload` & `POST /chatbot` (unauth) | Publicly callable without auth | **`401` JSON** |
| `POST /login` `{}` & `POST /contact` `{}` | `500 Internal Server Error` | **`400 Bad Request` JSON** |
| `POST /api/nearby-spots` (invalid coordinates) | `200` with null/coerced values | **`400 Bad Request` JSON** |
| `POST /api/nearby-spots` (Mumbai) | `SiddhivinayakTemple` returned empty `name` | All spots return valid human-readable `name` |
| `POST /forgot-password` | Returned `resetLink` & `resetToken` in JSON | Returns generic `200` message only (no token leak) |
| `GET /nonexistent` | Express HTML 404 page | **JSON `404`** (`{"error":"Endpoint not found"}`) |
| Protected Frontend Routes (11 routes, unauth) | Accessible / leaked 401s & mock IDs | **11/11 redirect cleanly to `/login?redirect=...`** |
| `/destinations/forts` | Rendered `"Category Not Found"` | **Renders Forts catalog (22 images, 0 errors)** |
| Uncaught JS Exceptions across 25 routes | `Uncaught Error: ra` (Google Translate), broken 404s | **0 uncaught JS errors, 0 broken images** |
| Mobile Horizontal Overflow (`390x844`) | `485px–629px` overflow on multiple pages | **`390 / 390` exact fit across all tested pages** |

---

## P0 — Critical Security, Auth, Routing & Broken Core Flows

### P0.1 — Backend Security & Authentication Hardening
1. **Password Reset Token Leakage & Account Enumeration (`backend/src/routes/authRoutes.ts`, `frontend/src/pages/ForgotPasswordPage.tsx`)**
   - **Root Cause:** `POST /forgot-password` returned `resetLink` and `resetToken` directly in the HTTP response body (enabling full account takeover by anyone knowing an email address), and `ForgotPasswordPage.tsx` rendered those values in the UI. `/login` also revealed whether an email existed.
   - **Fix:** Stripped `resetLink` and `resetToken` from the API response and UI; returned a uniform `200` message on `/forgot-password` and a uniform `401 Invalid email or password` on `/login`. Added email normalization (`.trim().toLowerCase()`), regex validation, password length `>= 8`, and strict `ALLOWED_ROLES` (`traveler`, `organizer`, `guide`).
2. **Google OAuth CSRF & JWT-in-URL Token Leak (`backend/src/routes/authRoutes.ts`, `frontend/src/services/authService.ts`, `frontend/src/contexts/AuthContext.tsx`)**
   - **Root Cause:** `/google/login` had no CSRF `state` verification and `/google/callback` redirected with `?token=<JWT>` in browser history/referer logs.
   - **Fix:** Generated a cryptographic `oauth_state` stored in an HttpOnly cookie on `/google/login` and verified it in `/google/callback`. Replaced JWT-in-URL with a short-lived one-time `?oauth_code=` exchanged via `POST /google/exchange`, which `AuthContext` exchanges before calling `checkAuth()` and strips from the URL via `history.replaceState`.
3. **JWT Secret Fallback & Cookie `sameSite` Mismatch (`backend/src/middleware/auth.ts`, `backend/src/config/firebase.ts`)**
   - **Root Cause:** Production fell back to a weak default JWT secret; sliding session refresh used `sameSite: 'strict'` while login used `'lax'`/`'none'`; `firebase.ts` read `firebase_key.json` without checking existence.
   - **Fix:** Fail fast in production if `SECRET_KEY` is missing; unified cookie helpers (`setAuthCookie`, `clearAuthCookie`, `getAuthCookieOptions`) with consistent `sameSite` (`'none'` in prod, `'lax'` in dev); added `fs.existsSync` guard with explicit startup error in `firebase.ts`.
4. **Missing Profile & Public Profile API Endpoints (`backend/src/routes/userRoutes.ts`)**
   - **Root Cause:** Frontend called `GET /api/user/profile`, `PUT /api/user/profile`, and `GET /api/user/:id/public-profile`, which returned 404.
   - **Fix:** Implemented all three endpoints with strict field allowlisting on updates (preserving server-controlled `isVerified` and syncing personal fields into `travelerProfile`) and safe public projections on `/:id/public-profile`.
5. **PII / Password Hash Exposure on Public Guides & Unauthenticated Admin/Upload/AI Endpoints (`backend/src/routes/marketplaceRoutes.ts`, `uploadRoutes.ts`, `userQueryRoutes.ts`, `chatbotRoutes.ts`)**
   - **Root Cause:** `GET /api/guides` returned raw Firestore user docs; `GET /api/user-query`, `POST /api/upload`, and `POST /chatbot` lacked authentication.
   - **Fix:** Whitelisted safe public fields on `GET /api/guides` and filtered `isActiveListing !== false`; protected `GET /api/user-query` with `authenticateToken` + `checkRole(['admin'])`; protected `POST /api/upload` (with strict image/video MIME allowlist) and `POST /chatbot` (with `<= 1000` char cap and proper `systemInstruction` separation) with `authenticateToken`.
6. **IDOR & Client-Controlled Pricing/Roles (`backend/src/routes/trekRoutes.ts`, `marketplaceRoutes.ts`, `postRoutes.ts`)**
   - **Root Cause:** `GET /api/my-listings` and `POST /api/listings` trusted `userId` from query/body; `POST /api/bookings/guide-reserve` trusted client-submitted `amountPaid`; `POST /api/users/onboarding-progression` trusted client `role`; `POST /api/posts` trusted client `userId`/`authorName`.
   - **Fix:** Derived `userId` and `role` strictly from `req.user` and Firestore user records; derived `amountPaid` from the guide's server-side `pricePerTrek`; blocked self-booking and past dates; added `checkRole(['organizer'])` on organizer listing mutations and public `GET /api/listings`.
7. **Payment Signature & Input Validation (`backend/src/routes/paymentRoutes.ts`, `contactRoutes.ts`, `locationRoutes.ts`, `backend/src/index.ts`, `backend/src/middleware/security.ts`)**
   - **Root Cause:** Payment verification had no HMAC check; empty payloads crashed Firestore with 500; invalid coordinates passed through; security headers, JSON size limits, rate limits, and JSON 404/error handlers were missing.
   - **Fix:** Implemented real Razorpay `orders.create` + timing-safe HMAC-SHA256 verification (gating mock fallback to `NODE_ENV !== 'production'`); validated contact/query/coordinate inputs returning `400`; added `securityHeaders` (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `HSTS` in prod, removed `X-Powered-By`), sliding-window per-IP rate limiters, `express.json({ limit: '1mb' })`, unified CORS allowlist, and JSON 404/error middleware.

### P0.2 — Frontend Auth Guards, Routing & Core Flows
1. **Unprotected Post-Login Workspace & Blocking Onboarding Gate (`frontend/src/components/post-login/PostLoginLayout.tsx`, `frontend/src/App.tsx`)**
   - **Root Cause:** Post-login pages rendered without checking authentication, while a global `OnboardingWrapper` blocked public pages. `/onboarding` had no route guard, `/chat` had no index route, and the `*` 404 route ordering was fragile.
   - **Fix:** Added auth redirect guard in `PostLoginLayout` redirecting unauthenticated users to `/login?redirect=...`; removed global blocking `OnboardingWrapper`; wrapped `/onboarding` in `<ProtectedRoute>`; added `/chat` index route; placed `*` 404 route last; mounted `<ThemeProvider>` and a single global `<Toaster />` in `App.tsx`; made geolocation lazy (`useUserLocation`).
2. **Broken Login/Onboarding Validation, Infinite Skip Loop & Missing Token Storage (`frontend/src/components/auth/LoginForm.tsx`, `OnboardingWizard.tsx`, `OrganizerOnboarding.tsx`, `services/authService.ts`)**
   - **Root Cause:** `jwt_token` was not saved consistently after auth; `OnboardingWizard` skipped validation on continue and re-triggered endlessly after skipping; `/register` 201 handling failed; `?redirect=` was ignored; broken external icon URLs (`magnific.com`/Vecteezy) caused 404s.
   - **Fix:** Persisted `jwt_token` consistently; wired `handleSubmit` validation; persisted `onboardingDismissed` on skip; honored `?redirect=` and role-based post-login redirects; replaced broken icons; cleanly disabled unimplemented Apple OAuth button; made copyright year dynamic.
3. **Broken Navigation, Links & Missing Fallback Asset (`frontend/public/placeholder.svg`, `frontend/index.html`, `NavigationMenu.tsx`, `UsefulLinks.tsx`, `Header.tsx`, `Sidebar.tsx`, `AdventureGallery.tsx`, `DestinationCategory.tsx`, `CarousalData.json`)**
   - **Root Cause:** 15 references to missing `/placeholder.svg` caused 404s; navbar hid at `scrollY === 0`; `/features`, `/seasonal_destinations`, `/destinations/treks`, `/destinations/forts`, and `#` placeholders were dead/404; `CarousalData.json` linked to `https://example.com/...`; Sidebar lacked a Log Out button and routed `My Chats` incorrectly.
   - **Fix:** Added `public/placeholder.svg`; fixed `index.html` asset paths, OG/Twitter tags, typo (`"escrows booking"`), and Google Fonts; kept `NavigationMenu` visible at scroll top, removed `/features` 404, fixed external Weather link and invalid `<p><div>` nesting; fixed `UsefulLinks` routes; added Log Out and role-filtered Partner Dashboard to `Sidebar`; fixed `Header` `/destinations/trekking` link and search/notifications; normalized `DestinationCategory` slugs including `"forts"` and `"treks"` alias; replaced all `example.com` URLs in `CarousalData.json`.
4. **Google Translate Crash (`Uncaught Error: ra`) (`frontend/src/components/common/LanguageSwitcher.tsx`)**
   - **Root Cause:** Multiple mounts injected duplicate scripts/IDs and a global `MutationObserver` mutated DOM nodes while Google Translate initialized.
   - **Fix:** Implemented singleton script/style loader, unique `useId()` container ID, removed global `MutationObserver`, and wrapped `TranslateElement` initialization in `try/catch`.
5. **Hardcoded Users, Mock Chats & Unpersisted Uploads (`frontend/src/pages/ChatPage.tsx`, `Posts.tsx`, `ProfileHeader.tsx`, `UploadModal.tsx`, `firebaseConfig.ts`)**
   - **Root Cause:** `ChatPage` hardcoded `"traveler_123"` and loaded all Firestore chats; `Posts.tsx` displayed hardcoded sample posts/avatars, `"Invalid Date"`, and `NaN` OSM iframes; `ProfileHeader` showed hardcoded `_VishalBarai_` bio and 404 `Trekking_ibimmf.png`; `UploadModal` uploaded media without creating a post record.
   - **Fix:** Wired `ChatPage` to `useAuth().user.id` with `where("participants", "array-contains", currentUserId)`, removed mock chats, added `isFirebaseConfigured` guard and responsive mobile drawer; wired `Posts.tsx` to live `/api/posts`, `/api/posts/:id/like`, and `/api/posts/:id/comment` with ISO timestamps; cleaned `ProfileHeader` and fixed `<button>` inside `<Link>`; wired `UploadModal` to persist via `POST /api/posts` and render `<video controls>` for videos.

---

## P1 — High-Priority Features, Data Integrity & Integrations

1. **Settings Page (`frontend/src/pages/Setting.tsx`)**
   - Wired controlled form state, profile photo upload (`/api/upload`) and `PUT /api/user/profile`, General Settings persistence, `useTheme()` light/dark/system switcher, Privacy & Security, and Help & Support panels. Upgraded DiceBear v4 URLs to v7 and removed duplicate local `<Toaster />`.
2. **Profile & Business Dashboard (`frontend/src/pages/Profile.tsx`, `BusinessDashboard.tsx`)**
   - Filtered traveler bookings strictly by `act.travelerId === user.id` and guide bookings by `act.guideId === userId`; replaced `confirm()`/`alert()` with accessible modal + toast; wired `SavedGrid` and `TaggedTab`; added `organizer`/`guide` role guard and removed `"mock_user"` in `BusinessDashboard`; added submit loading/error state and `slots` field to Create Listing modal.
3. **Guide Marketplace & Trek Details (`frontend/src/pages/GuideMarketplace.tsx`, `TrekDetails.tsx`)**
   - Synced booking modal price to `guideProfile.pricePerTrek`; called `checkAuth()` post-booking; debounced filters; blocked past dates (`min={today}`) and self-booking; added Guide Reviews modal (`GET /api/guides/:id/reviews`).
   - Updated `TrekDetails` to load live `GET /api/listings` merged with featured treks; fixed `handleInquire` navigation to `/chat/<chatId>`; removed hardcoded `"Vishal Barai"` Razorpay prefill; prevented duplicate Razorpay script injection; fixed Cash booking toast dismissal; skipped `/public-profile` fetch for mock `org_*` IDs.
4. **Maps, Nearby Spots & AI ChatBot (`frontend/src/pages/map.tsx`, `ExplorePlaces.tsx`, `ChatBot.tsx`)**
   - Replaced raw `axios`/`fetch` with centralized `httpClient`; debounced map radius slider; guarded `Number(spot.rating || 0).toFixed(1)`; added distinct user/spot DivIcon pins and responsive `flex-col lg:flex-row` layout.
   - Wrapped `ChatBot` input in `<form>` (Enter submits), switched to `httpClient.post("/chatbot")`, removed duplicate `"Thinking..."`/`"Typing..."` states, and added auto-scroll.
5. **Blogs, Categories, Hero, Tips & Timeline Widgets (`BlogsCarousel.tsx`, `BlogsDataLeft.tsx`, `BlogsDataRight.tsx`, `BlogModal.tsx`, `Categories.tsx`, `CatagoriesData.json`, `ScrollDownButton.tsx`, `HeroCTA.tsx`, `TravelTips.tsx`, `Suggestions.tsx`, `UserTimelineModal.tsx`, `ChangeDisplay.tsx`, `AnimatedTestimonialsDemo.tsx`, `AuthModal.tsx`, `MobileNavbar.tsx`, `PostGrid.tsx`)**
   - Wired `"Read Article"` and `"Copy Code"` promo actions; replaced `via.placeholder.com`; added error/retry/empty states and backdrop/Escape modal close; mapped all 8 categories to valid `/destinations/<slug>` routes; fixed `ScrollDownButton` target scroll and memoized particles; made `HeroCTA` and `TravelTips` auth-aware; wired real `user.activity` into `UserTimelineModal`, fixed missing image references (`Beach1`, `Mountains1`, `Yug.png`), added file-size guard in `ChangeDisplay`, error banner in `AuthModal`, and `group-hover` overlays in `PostGrid`.
6. **Backend Data & Geospatial Fixes (`backend/src/routes/blogRoutes.ts`, `postRoutes.ts`, `utils/geo.ts`)**
   - Switched blog comments to atomic `FieldValue.arrayUnion` with length caps; normalized Firestore timestamps to ISO strings on posts; derived fallback spot `name` from Firestore `doc.id` when `Place_Name` is absent (fixing `SiddhivinayakTemple`).
7. **Dataset Cleanup (`CouponsData.json`, `ExplorePlaces.json`, `ImageGalleryItems.json`, `solo-travel.json`, `seasonalData.ts`)**
   - Deduplicated Oyo/FabHotels coupons and fixed Trivago entry; removed duplicate Wildlife Safari entry with mismatched Bungee description; corrected spellings (`Alibaug`, `Sahyadri`, `Bhandardara`) and Nashik image.

---

## P2 — UI/UX Polish, Mobile Layout, Accessibility & SEO

1. **SEO & PWA Metadata (`frontend/src/hooks/useSEO.ts`, `public/manifest.json`, `public/robots.txt`, `public/sitemap.xml`, `pages/Login_page.tsx`, `pages/Blogs.tsx`, `pages/destinations.tsx`, `pages/Pre_login_homepage.tsx`, `pages/About_us.tsx`, `pages/Contact_us.tsx`, `pages/ResetPasswordPage.tsx`, `pages/NotFound.tsx`)**
   - Prevented duplicate `| ADVENTURER` title suffixes; added `noindex` on auth/reset pages and `Disallow` entries in `robots.txt`; fixed `manifest.json` PNG MIME type, dimensions (`1188x1188`), and `start_url: "/"`; added all 9 `/destinations/<category>` routes to `sitemap.xml`; added `useSEO` to `Login_page.tsx` and `ForgotPasswordPage.tsx`.
2. **Mobile Responsiveness & Zero Horizontal Overflow (`FeatureShowcase.tsx`, `infinite-moving-cards.tsx`, `AdventurerParallax.tsx`, `ExploreAdventures.tsx`, `BlogsLanding.tsx`, `AppShowcase.tsx`, `CouponsAndDeals.tsx`, `ImageGallery.tsx`, `Destinations.tsx`)**
   - Added `overflow-hidden` to `FeatureShowcase` (fixing the `600px` radial glow that caused a `495px` mobile layout expansion on `/welcome`); constrained `InfiniteMovingCards` card width on mobile (`w-[300px] sm:w-[400px] max-w-[85vw]`); fixed `ImageGallery` `50% + 60% = 110%` flex width to `lg:w-1/2` each and added `playsInline` on `<video>`; added dark scrims and responsive controls to `Destinations.tsx` carousel while fixing unmount timeout crashes and stale closures.
3. **Contact, Footer & About Contrast/Layout (`Footer.tsx`, `SocialMedia.tsx`, `ContactInfo.tsx`, `ContactFormFooter.tsx`, `ContactUsForm.tsx`, `ContactPageForm.tsx`, `Contact_us.tsx`, `About_us.tsx`, `AboutUsTitle.tsx`, `AboutUsLeftContent.tsx`)**
   - Standardized canonical contact details across all components (`hello@adventurer.com`, `+91 77096 92329`, `Andheri, Mumbai, Maharashtra, India`); eliminated duplicate `id="footer-social-media"`; omitted `target="_blank"` on `mailto:` links; stacked `ContactUsImage` + `ContactInfo` cleanly beside `ContactUsForm` with `pt-24` top clearance; switched `ContactFormFooter` to `httpClient` with timeout cleanup and `aria-label`s; fixed broken Google Maps embed in `ContactPageForm` using OpenStreetMap; improved text contrast on `About_us` (`#4b3826` background with `#FFF9F2`/`#ffaa1c` accents).
4. **Accessibility, Memory Leaks & Component Stability (`ResetPasswordPage.tsx`, `SplashScreen.tsx`, `StatsCounter.tsx`, `SavedGrid.tsx`, `TaggedTab.tsx`, `CreateOptionsModal.tsx`, `cached-image.tsx`, `carousel.tsx`, `animated-testimonials.tsx`, `navigation-menu.tsx`, `multi-step-loader.tsx`)**
   - Added `htmlFor`/`id` and `aria-label`s on password forms and icon buttons; changed fixed `height: 100vh; overflow: hidden` to `minHeight: 100vh`; added Skip button and deterministic delays to `SplashScreen` (~2.8s total instead of 7.5s); killed GSAP tweens on `StatsCounter` unmount; fixed `group-hover` overlays in `SavedGrid`/`TaggedTab`; added Escape/backdrop close and ARIA dialog attributes to `CreateOptionsModal`; eliminated `CachedImage` `onError` infinite loop and console spam; prevented React StrictMode double-cloning in `InfiniteMovingCards`; cleaned up `api?.off("reInit", onSelect)` in `carousel.tsx`; removed `Math.random()` during render in `animated-testimonials.tsx`; resolved conflicting Tailwind classes in `navigation-menu.tsx`; switched `multi-step-loader.tsx` from `"motion/react"` to `"framer-motion"`.

---

## P3 — Code Hygiene, CSS Conflicts, Tooling & Documentation

1. **CSS Architecture Fixes (`frontend/src/App.css`, `frontend/src/styles/LoginForm.css`, `frontend/src/styles/custom-scrollbar.css`)**
   - Removed unlayered `* { margin: 0%; padding: 0%; }` that broke Tailwind spacing utilities; changed `body { overflow-x: hidden }` to `overflow-x: clip` (preserving `position: sticky`); removed unused `.Pre_login_homepage_content` CSS background (preventing Vite from bundling a 2.1 MB unused image); replaced broken `.Counter` relative image path with the migrated Cloudinary URL; removed dead `@keyframes image` reference and `.scaleImage` no-op.
   - Scoped `input[type=range]` rules in `LoginForm.css` to `.adv-root input[type=range]` and removed render-blocking `@import` for Inter (loaded via `<link>` in `index.html`).
   - Cleaned up contradictory `.scrollbar-left` and duplicate `.scrollbar-hide` rules in `custom-scrollbar.css`.
2. **Tailwind, ESLint, Vite & Package Config (`tailwind.config.js`, `components.json`, `eslint.config.js`, `vite.config.ts`, `package.json`, `.gitignore`)**
   - Removed duplicate `content`/`darkMode` keys, unused Next.js paths, and circular `var(--...)` variable generation in `addVariablesForColors` in `tailwind.config.js`.
   - Pointed `components.json` `"css"` to `"src/index.css"`.
   - Split `ignores: ['dist', 'node_modules']` into a standalone global ignore object in `eslint.config.js`.
   - Removed insecure `fs.strict: false` from `vite.config.ts`.
   - Removed obsolete Flask `"start-api"` script and CRA `"proxy"` field from `frontend/package.json`.
   - Added `backend/src/**/*.d.ts*` and `frontend/stats.html` to `.gitignore`.
3. **Migration Scripts & Environment Template (`backend/scripts/migrateImages.ts`, `backend/scripts/replaceAssets.ts`, `frontend/.env.example`)**
   - Removed unused Firebase side-effect import and added media extension filtering in `migrateImages.ts`.
   - Expanded `replaceAssets.ts` to scan `.json`, `.css`, and `.html` files and use `replaceAll`.
   - Created `frontend/.env.example` documenting all required `VITE_*` variables.
4. **Dead / Duplicate File Cleanup & Architecture Docs (`backend.md`, `frontend.md`)**
   - Verified zero references and removed 15 dead/duplicate files: `Forts.json`, `BlogsData.json`, `Pre_login_destination_page_CaraoselData.json`, `src/api/chat/route.ts`, `webpack.config.js`, `app/globals.css`, `src/robot.ts`, `scrollbar.css`, `preloginmenubar.css`, `ThemeProvider.tsx`, `ProfileContext.tsx`, `SearchBar.tsx`, `PreHomepageCards.tsx`, `public/assets/.txt`, duplicate `public/assets/pexels-dreamypixel-580151.jpg`, plus stray compiled `backend/src/**/*.d.ts*` artifacts.
   - Updated `backend.md` and `frontend.md` to accurately reflect the current Node/Express 5/TypeScript + React 18/Vite architecture.
5. **ESLint Zero-Error Cleanup (`LoginForm.tsx`, `OnboardingWizard.tsx`, `ContactPageForm.tsx`, `types/schema.ts`, `Profile.tsx`)**
   - Replaced all remaining `@typescript-eslint/no-explicit-any` violations with strict generic `react-hook-form` types (`UseFormRegister<FormInputs>`, `RegisterOptions<FormInputs, K>`), `unknown` error narrowing, and typed `UserDocument` fields, bringing `npm run lint` from 81 errors to **0 errors**.

---

## Environment & Operational Notes

- **Frontend Environment Variables:** Copy `frontend/.env.example` to `frontend/.env` and configure `VITE_FIREBASE_*` keys to enable live Firestore 1:1 chat, `VITE_GOOGLE_CLIENT_ID` for Google One Tap, and `VITE_RAZORPAY_KEY_ID` (paired with `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` in `backend/.env`) for live Razorpay payments in production.
- **Unused Raw Media in `frontend/src/assets/`:** Raw media directories under `frontend/src/assets/` were intentionally preserved untouched on disk to avoid deleting local source assets, while unused CSS references to them were removed so they are no longer bundled into `dist/`.

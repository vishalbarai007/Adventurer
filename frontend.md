# Frontend Architecture - Adventurer

## Technology Stack

- **Core:** React 18, Vite 5, TypeScript 5
- **State Management:** React Context API (`AuthContext`, `ThemeContext`, `LocationContext`), Zustand
- **Styling:** Tailwind CSS 3, CSS custom properties, `custom-scrollbar.css`
- **Animations:** Framer Motion, GSAP (`ScrollTrigger`), AOS
- **UI Components:** Shadcn/ui, Radix UI Primitives, Lucide React, React Icons, Tabler Icons
- **Routing:** React Router DOM v6 (`BrowserRouter`, lazy-loaded pages, `PostLoginLayout` & `ProtectedRoute` guards)
- **Maps:** React Leaflet + Leaflet
- **Data Fetching & Realtime:** Centralized Axios `httpClient` (`services/httpClient.ts`) + Firebase Web SDK (`firebaseConfig.ts`) for 1:1 Firestore chat

## Directory Structure

```text
frontend/
├── .env.example          # Required VITE_* environment variables
├── public/               # Static assets, manifest.json, robots.txt, sitemap.xml, placeholder.svg
├── src/
│   ├── firebaseConfig.ts # Firebase Web SDK initialization & configuration guard
│   ├── components/       # Organized by domain (about, auth, blog, chat, common, contact, destinations, home, parallax, post-login, profile, ui)
│   ├── contexts/         # AuthContext, ThemeContext
│   ├── data/             # Destination category JSON datasets & seasonal data
│   ├── hooks/            # useSEO, useAOS, useParallaxEffect, etc.
│   ├── pages/            # Route-level pages (lazy-loaded in App.tsx)
│   ├── services/         # httpClient, authService
│   ├── styles/           # index.css, custom-scrollbar.css, footer.css, LoginForm.css
│   ├── types/            # Shared TypeScript interfaces (auth, posts, schema)
│   ├── App.tsx           # Providers, routes, and lazy LocationContext
│   └── main.tsx          # React DOM entry point
├── package.json
├── tailwind.config.js
└── vite.config.ts
```

## Key Patterns

- **Authentication & Guards:** `AuthContext` exchanges one-time OAuth codes (`?oauth_code=`), checks `/me`, and backs `ProtectedRoute` and `PostLoginLayout`, redirecting unauthenticated visitors to `/login?redirect=...`.
- **Lazy Geolocation:** `LocationContext` (`useUserLocation`) requests browser geolocation on demand when map/nearby views mount rather than prompting on the initial landing screen.
- **Realtime Chat:** `ChatPage` uses Firestore `onSnapshot` filtered by `where("participants", "array-contains", user.id)` so users only read conversations they belong to.

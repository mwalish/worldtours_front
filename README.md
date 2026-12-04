# WorldTours Web

React 19 + Vite 6 + Tailwind 3 front end for the WorldTours API (`/api/v1`). Evolved in place from the Pathfinder app.

## Run

```bash
cp .env.example .env     # VITE_API_URL=http://localhost:8000
npm install              # react, vite, plugin-react, router, axios and vitest are on "latest"
npm run dev              # http://localhost:3000  (matches the backend's CORS_ALLOWED_ORIGINS)
npm test                 # vitest
npm run build
```

Backend: set `FRONTEND_URL=http://localhost:3000` so password-reset and verify-email links open `/reset-password` and `/verify-email`.

## Design system (v3)
* **Tailwind 3** tokens in `tailwind.config.js`: warm neutrals (`ink`, `sand`) and ONE accent (deep acacia green, available as `clay` or `accent`). Fonts: Fraunces (headings) + Instrument Sans.
* **Bootstrap Icons** (`<Icon name="compass" />`, `<SectorIcon sector="stay" />`) and **Framer Motion** (`src/lib/motion.jsx`: page transitions, staggered cards, modals, menus; respects "reduce motion").
* Shared UI kit in `src/components/ui.jsx`; button/input/card classes in `src/index.css`. To re-theme, change the colour values in `tailwind.config.js`.
* Two layouts: the public site (`components/Layout.jsx`) and dashboards with a sidebar (`components/Shell.jsx`) for partners, the Super Admin and support.

## Areas (who sees what)
| Who | Routes |
|---|---|
| Everyone | `/` `/search` `/listings/:id` `/plan` `/support` `/trips/shared/:token` |
| Traveler | `/bookings/:ref` `/account/{bookings,saved,trips,messages,notifications,profile}` |
| Partner (company members) | `/become-a-partner` `/provider/{,bookings,listings,listings/new,listings/:id,earnings,reviews,inbox,settings}`: staff see bookings, listings, reviews and inbox; managers and owners also see overview, earnings and settings |
| Support agent | `/admin/support` only |
| **Super Admin** | `/admin/{,companies,users,money,support,sectors,settings,audit}`; "Partners → Open their dashboard" enters **support mode** (a banner shows it; every write is audit-logged) |

After signing in people land on their own home: Super Admin `/admin`, support `/admin/support`, partners `/provider`, travelers `/`. Menus and routes are role-aware (`lib/auth.jsx`: `can(permission)`), and the API enforces the same rules.

Requires Node 20.19+ (current Vite). Tailwind is kept on v3 (`tailwind.config.js` + PostCSS); Tailwind v4 uses a different setup.
Once it installs cleanly, run `npm ls --depth=0` and replace `latest` with the resolved `^x.y.z` versions so builds stay reproducible.

## How it is built

- `src/lib/api.js` is the only file that talks to the backend. Access token refreshes automatically (rotating refresh token, single-flight); a failed refresh signs the user out.
- Currency: the header switcher stores `wt_currency`; listing reads send `?currency=`, so cards show converted prices. Quotes and bookings stay in the listing's own currency.
- Provider calls under `manage/` send `X-Company-Id` from the company picker.
- Booking widget calls `/listings/:id/availability/` (debounced) and shows the exact server quote before you reserve.
- Payments: M-Pesa STK push (polls `/payments/:id/`) and Stripe card (loads Stripe.js using the publishable key from `/payments/config/`).
- Styling: see Design system above.
- Routes for provider and admin are code-split.

## Not done yet (phase 3)
Maps view, AI recommendations beyond the backend heuristic, community/reviews feed, PWA offline mode, i18n.

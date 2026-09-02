# AETHER — Neural Intent Engine

A futuristic 2050 ultra-luxury spatial interface for autonomous intent execution. Built with React, TypeScript, Vite, Tailwind CSS, and Framer Motion.

## Features

- **Local-first authentication** — Sign up, log in, and persist sessions entirely in the browser via localStorage. No network dependency, no "Failed to fetch" errors.
- **Live webhook integration** — Connects to a Make.com webhook endpoint for card fetching and intent execution.
- **Biometric hold-to-execute** — Press and hold the biometric button to 100% to trigger an execution payload.
- **Tier ranking system** — Bronze, Silver, Gold, and Platinum badges based on execution count.
- **2050 ultra-luxury UI** — Pitch-black backgrounds, frosted glassmorphic cards, cyan/violet edge glows, spring-physics animations.
- **Fully responsive** — Optimized for iOS and Android with tap-highlight removal, input zoom prevention, and touch-action controls.

## Architecture

```
src/
├── App.tsx                  # Root component, tab routing, state orchestration
├── index.css                # Global styles, mobile fixes, scrollbar, slider styling
├── main.tsx                 # Entry point
├── components/
│   ├── AuthScreen.tsx        # Sign-in / sign-up with local vault
│   ├── Canvas.tsx           # Swipeable intent cards with hold-to-execute
│   ├── Header.tsx           # Sticky header with telemetry ticker
│   ├── Navigation.tsx       # Bottom tab bar with spring animations
│   ├── Profile.tsx          # User profile, tier badges, preference sliders
│   ├── Wallet.tsx           # Savings ledger and activity log
│   ├── Automations.tsx      # Background agent toggles
│   ├── ExecutionModal.tsx   # Terminal-style execution animation
│   ├── CommandPalette.tsx   # Cmd+K command search
│   ├── ProModal.tsx         # Pro upgrade modal
│   ├── Toast.tsx            # Glow toast notifications
│   ├── Skeletons.tsx       # Loading skeleton components
│   ├── AgentLog.tsx         # Live inter-agent message feed
│   ├── NeuralPulse.tsx      # Animated waveform bars
│   ├── NeuralGraph.tsx      # Neural network visualization
│   ├── DataGlobe.tsx        # Rotating data globe
│   ├── PredictiveInsights.tsx # Predictive forecast cards
│   ├── QuantumDecision.tsx  # Quantum probability selector
│   ├── CarbonImpact.tsx     # Carbon savings metrics
│   └── VoiceCommand.tsx     # Voice command interface
├── lib/
│   ├── auth.ts              # Local auth: signUp, signIn, getSession, signOut
│   ├── useAuth.ts           # React hook wrapping auth.ts
│   ├── webhook.ts           # Make.com webhook POST helpers
│   ├── supabase.ts          # Supabase client (for Stripe edge functions)
│   ├── constants.ts         # Intent cards, terminal logs
│   ├── predictive.ts        # Predictive insights, agent messages, extended cards
│   ├── tracking.ts          # Interaction event logging to localStorage
│   └── types.ts             # TypeScript interfaces
└── supabase/
    ├── config.toml           # Supabase project config
    ├── functions/
    │   ├── stripe-checkout/  # Edge function for Stripe checkout
    │   └── stripe-webhook/   # Edge function for Stripe webhooks
    └── migrations/           # Database schema migrations
```

## Authentication & Local Storage Fallback

AETHER uses a **local-first authentication** strategy:

1. **Sign up** — Creates a user record in `localStorage` under the `aether_users` key. Passwords are hashed with a simple hash function (not cryptographically secure — sufficient for a local-only demo). The user session is stored under `aether_session`.

2. **Sign in** — Looks up the user by email in localStorage, verifies the password hash, and sets the session.

3. **Session persistence** — On app load, `useAuth` reads `aether_session` from localStorage. If present, the user is automatically logged in.

4. **Per-user data** — Agents, executions, and config are stored under keys suffixed with the user ID (e.g., `aether_agents_local-1234567890-abc`), so multiple users on the same device get isolated data.

5. **Sign out** — Clears the session key. User data remains for next login.

### Why local auth?

The original Supabase auth was causing "Failed to fetch" errors in restricted network environments. Local auth ensures the app always works, regardless of network conditions. The Supabase client remains available for Stripe edge functions.

## Make.com Webhook Setup

The app communicates with a Make.com webhook endpoint for two actions:

### 1. Fetch Cards (on app load)

When the canvas loads, the app sends:

```json
{
  "action": "FETCH_CARDS",
  "user_id": "pulse_user_01"
}
```

If the webhook is slow or unreachable (5-second timeout), the app falls back to pre-loaded intent cards so the UI never breaks.

### 2. Execute Card (on biometric hold complete)

When the user holds the biometric button to 100%:

```json
{
  "action": "EXECUTE_CARD",
  "user_id": "pulse_user_01",
  "card_id": "card-1",
  "card_title": "Optimal Recovery & Court Slot",
  "base_price": 12.0,
  "convenience_fee": 2.5,
  "total_billed": 14.5,
  "timestamp": "2026-09-01T12:00:00.000Z"
}
```

### Configuring the webhook URL

The webhook URL is set in `src/lib/webhook.ts`:

```typescript
const WEBHOOK_URL = 'https://hook.eu1.make.com/ual2uo1h5w3hdmbp2dbm5p4r9y2h1esv';
```

To change it, update this constant. The Make.com scenario should:

1. Accept POST requests with JSON body.
2. Route based on the `action` field (`FETCH_CARDS` or `EXECUTE_CARD`).
3. Return a JSON response (any shape — the app doesn't depend on the response body for the fallback to work).

## Getting Started

### Prerequisites

- Node.js 18+ (recommended: 20+)
- npm or your preferred package manager

### Installation

```bash
npm install
```

### Development

The dev server runs automatically in Bolt. For local development outside Bolt:

```bash
npm run dev
```

Open `http://localhost:5173` in your browser.

### Build

```bash
npm run build
```

Output is generated in `dist/`.

### Type Check

```bash
npm run typecheck
```

## Deployment

### Deploy to Vercel

1. **Install the Vercel CLI** (optional, or use the Vercel dashboard):

   ```bash
   npm i -g vercel
   ```

2. **Build the project**:

   ```bash
   npm run build
   ```

3. **Deploy via CLI**:

   ```bash
   vercel
   ```

   Follow the prompts. Vercel auto-detects Vite. Use these settings:
   - **Framework preset**: Vite
   - **Build command**: `npm run build`
   - **Output directory**: `dist`
   - **Install command**: `npm install`

4. **Or deploy via Vercel dashboard**:
   - Go to [vercel.com](https://vercel.com) and sign in.
   - Click **Add New** > **Project**.
   - Import your Git repository (or drag-and-drop the `dist/` folder).
   - Vercel will auto-detect Vite settings.
   - Click **Deploy**.

5. **Set environment variables** (if needed):
   - In the Vercel dashboard, go to **Settings** > **Environment Variables**.
   - Add `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, etc. if you re-enable Supabase auth.

### Deploy to Netlify

1. **Build the project**:

   ```bash
   npm run build
   ```

2. **Deploy via Netlify CLI**:

   ```bash
   npm i -g netlify-cli
   netlify deploy
   ```

   Use these settings:
   - **Build command**: `npm run build`
   - **Publish directory**: `dist`

3. **Or deploy via Netlify dashboard**:
   - Go to [app.netlify.com](https://app.netlify.com) and sign in.
   - Click **Add new site** > **Import an existing project**.
   - Connect your Git repository.
   - Set build command to `npm run build` and publish directory to `dist`.
   - Click **Deploy site**.

4. **Set environment variables**:
   - In the Netlify dashboard, go to **Site settings** > **Environment variables**.
   - Add any `VITE_` prefixed variables needed for Supabase or Stripe.

### SPA Routing Note

This is a single-page app with no client-side router. No special redirect rules are needed for Vercel or Netlify — the app serves a single `index.html`.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | React 18 |
| Build tool | Vite 5 |
| Language | TypeScript 5 |
| Styling | Tailwind CSS 3 |
| Animations | Framer Motion 13 |
| Icons | Lucide React |
| Backend (optional) | Supabase (auth, edge functions, database) |
| Payments (optional) | Stripe via Supabase edge functions |
| Webhook | Make.com |

## License

This is a private project. All rights reserved.

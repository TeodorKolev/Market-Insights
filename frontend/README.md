# Market Insights — Frontend

React + Vite + TypeScript frontend for the Market Insights app.

## Stack

- **React 18** with TypeScript
- **Vite** — dev server and build
- **TanStack Query** — API state, caching, loading/error states
- **react-hook-form** — search form
- **oidc-client-ts** — Authorization Code + PKCE flow against Keycloak
- **Tailwind CSS v4** via `@tailwindcss/vite` (no config file needed)

## Dev server

```bash
npm install
npm run dev       # http://localhost:5173
```

Requires the backend stack running (`docker compose up` from the repo root) or the env vars set manually:

```bash
VITE_KEYCLOAK_ISSUER=http://localhost:8080/realms/market-insights
VITE_KEYCLOAK_CLIENT_ID=market-insights-frontend
VITE_API_BASE_URL=http://localhost:8000
```

## Other commands

```bash
npm run build     # tsc + vite build → dist/
npm run lint      # eslint
npx tsc --noEmit  # type-check only
```

## Auth flow

`src/auth/oidc.ts` exports a singleton `userManager` (oidc-client-ts `UserManager`). On load, `App.tsx` calls `userManager.getUser()` — if no session exists the user is redirected to Keycloak. The `/callback` route completes the PKCE exchange and stores the token in `sessionStorage`.

Every API call goes through `src/api/client.ts` which injects the Bearer token from `userManager.getUser()`.

## API calls

A single SSE connection is opened per search via `useSearch(symbol)` in `src/api/search.ts`:

```
GET /api/search/{symbol}  (text/event-stream)
  event: market      → renders AssetCard immediately (~1-2 s)
  event: prediction  → renders PredictionCard when ready (~15 s on cache miss)
  event: error       → market fetch failed
  event: prediction_error → AI failed, market card still shown
```

`@microsoft/fetch-event-source` is used instead of native `EventSource` because native `EventSource` does not support custom request headers (needed for the Bearer token).

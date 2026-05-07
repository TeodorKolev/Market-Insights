# Market Insights

A full-stack market data app. Users sign in via Keycloak, search for a crypto asset, and receive a normalized price snapshot plus an AI-generated outlook.

## Architecture

```
Browser (React + Vite, :5173)
  │  Authorization Code + PKCE
  ▼
Keycloak (:8080)  ─── issues JWT
  │
  ▼
Service A — API Gateway (:8000)  validates JWT, fans out
  ├── Service B — Market Data (:8001)  CoinGecko + SQLite cache
  └── Service C — AI Prediction (:8002)  Gemini + SQLite cache
```

| Component | Technology |
|---|---|
| Frontend | React 18, Vite, TanStack Query, react-hook-form, oidc-client-ts |
| Services | FastAPI, Pydantic v2, SQLAlchemy async, aiosqlite |
| Auth | Keycloak 24 (OIDC, Authorization Code + PKCE) |
| Market data | CoinGecko API (Demo tier) |
| AI | Google Gemini (configurable model) |
| Infra | Docker Compose |

---

## Prerequisites

- Docker and Docker Compose
- A CoinGecko API key (free Demo tier at [coingecko.com](https://www.coingecko.com/en/api))
- A Gemini API key (free at [aistudio.google.com](https://aistudio.google.com))

---

## Quick Start

### 1. Clone and configure

```bash
git clone <repo-url>
cd market-insights
cp .env.example .env
```

Edit `.env` and fill in your keys:

```bash
COINGECKO_API_KEY=your_coingecko_key
GEMINI_API_KEY=your_gemini_key
```

### 2. Start everything

```bash
docker compose up --build
```

First boot takes ~60 seconds — Keycloak needs to start and import the realm.

### 3. Open the app

Go to **http://localhost:5173**

You will be redirected to Keycloak. Log in with the test user:

```
Username: testuser
Password: testpass123
```

Search for any crypto symbol: `BTC`, `ETH`, `SOL`, `DOGE`, etc.

---

## Running services locally (without Docker)

### Prerequisites

```bash
python --version  # 3.11+
node --version    # 20+
```

### Service B — Market Data

```bash
cd services/market
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
mkdir -p data
COINGECKO_API_KEY=your_key \
DATABASE_URL=sqlite+aiosqlite:///./data/market.db \
uvicorn app.main:app --port 8001 --reload
```

### Service C — AI Prediction

```bash
cd services/ai
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
mkdir -p data
GEMINI_API_KEY=your_key \
GEMINI_MODEL=gemini-3.1-flash-lite-preview \
DATABASE_URL=sqlite+aiosqlite:///./data/ai.db \
uvicorn app.main:app --port 8002 --reload
```

### Service A — Gateway

```bash
cd services/gateway
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
KEYCLOAK_ISSUER=http://localhost:8080/realms/market-insights \
MARKET_SERVICE_URL=http://localhost:8001 \
AI_SERVICE_URL=http://localhost:8002 \
uvicorn app.main:app --port 8000 --reload
```

### Frontend

```bash
cd frontend
cp ../.env.example .env   # then set VITE_* vars
npm install
npm run dev
```

---

## Environment Variables

| Variable | Service | Description |
|---|---|---|
| `KEYCLOAK_ISSUER` | gateway | Keycloak realm URL |
| `KEYCLOAK_CLIENT_ID` | gateway | OIDC client ID |
| `MARKET_SERVICE_URL` | gateway | Internal URL for Service B |
| `AI_SERVICE_URL` | gateway | Internal URL for Service C |
| `COINGECKO_API_KEY` | market | Demo API key |
| `CACHE_TTL_SECONDS` | market | Market data cache TTL (default: 120) |
| `GEMINI_API_KEY` | ai | Gemini API key |
| `GEMINI_MODEL` | ai | Model name (default: `gemini-3.1-flash-lite-preview`) |
| `VITE_KEYCLOAK_ISSUER` | frontend | Keycloak issuer (browser-visible) |
| `VITE_KEYCLOAK_CLIENT_ID` | frontend | OIDC client ID |
| `VITE_API_BASE_URL` | frontend | Gateway URL |

---

## API Reference

### GET /health (all services)

```
HTTP 200  {"status": "ok"}
```

### GET /api/search/{symbol} (gateway — requires Bearer token)

Returns a Server-Sent Events stream. Two events are emitted in sequence:

```bash
curl -H "Authorization: Bearer <token>" \
  -H "Accept: text/event-stream" \
  "http://localhost:8000/api/search/BTC"
```

Stream:
```
event: market
data: {"symbol":"BTC","coingecko_id":"bitcoin","name":"Bitcoin","current_price":65432.10,...}

event: prediction
data: {"symbol":"BTC","sentiment":"neutral","summary":"Bitcoin shows modest consolidation...","disclaimer":"AI-generated analysis. Not financial advice.","generated_at":"2025-05-05T12:00:00Z","model_used":"gemini-3.1-flash-lite-preview"}
```

On error:
```
event: error
data: {"detail": "Asset 'XYZ' not found"}
```

On AI failure only (market data still delivered):
```
event: prediction_error
data: {"detail": "AI prediction timed out"}
```

### GET /market/{symbol} (Service B — internal, no auth)

```bash
curl "http://localhost:8001/market/ETH"
```

### POST /predict (Service C — internal, no auth)

```bash
curl -X POST "http://localhost:8002/predict" \
  -H "Content-Type: application/json" \
  -d '{"symbol":"ETH","coingecko_id":"ethereum","name":"Ethereum",...}'
```

---

## Keycloak Admin

Admin console: **http://localhost:8080**  
Credentials: `admin` / `admin` (set via `KC_BOOTSTRAP_ADMIN_*` in `.env`)

The `market-insights` realm and `testuser` are automatically imported from `keycloak/realm-export.json` on first boot.

---

## AWS Deployment Notes

- All Dockerfiles use multi-stage builds — push images directly to ECR
- Replace `KEYCLOAK_ISSUER` with AWS Cognito issuer URL (same OIDC protocol)
- Replace SQLite `DATABASE_URL` with `postgresql+asyncpg://` for RDS (1-line change per service)
- Health endpoints (`/health`) are ready for ALB target group checks
- All secrets via env vars → use SSM Parameter Store / Secrets Manager

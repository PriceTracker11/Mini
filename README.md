# PriceTrack

**Tagline:** Compare smarter. Track prices. Buy when the price is right.

PriceTrack is a full-stack MERN (MongoDB, Express.js, React, Node.js) JavaScript web application for multi-store price comparison, historical price tracking, delivery intelligence, customer reviews, and personal shopping analytics.

## Tech Stack (JavaScript Only)

- **Frontend:** React 18, Vite, Tailwind CSS v4, React Router DOM, Axios, TanStack Query, Recharts, i18next / react-i18next (English, Hindi, Telugu), Lucide React, Socket.IO Client
- **Backend:** Node.js, Express.js (CommonJS), Mongoose, JWT, bcryptjs, express-validator, Helmet, CORS, Rate Limiting, Node-cron, Nodemailer, Socket.IO
- **Database:** MongoDB (Local Windows Service or MongoDB Atlas)
- **Testing:** Vitest, Supertest, MongoDB Memory Server, React Testing Library

## Windows 11 Setup & Execution

### Prerequisites

1. **Node.js LTS** (v20+ or v22+)
2. **MongoDB Community Server** (running locally on `127.0.0.1:27017`) or a **MongoDB Atlas** connection string.
3. **VS Code** (optional, recommended).

Docker and Redis are **not** required.

### 1. Install Dependencies

```powershell
npm run install:all
```

### 2. Configure Environment Variables

Copy `.env.example` values into `server/.env` and `client/.env`:

- `server/.env`:
  - `MONGODB_URI=mongodb://127.0.0.1:27017/pricetrack` (or your MongoDB Atlas URI)
  - `JWT_SECRET=your_secret_key`
  - `CLIENT_URL=http://localhost:5173`
- `client/.env`:
  - `VITE_API_URL=http://localhost:5000/api`
  - `VITE_SOCKET_URL=http://localhost:5000`

### 3. Seed Sample Database

```powershell
npm run seed
```

Default seeded accounts (for local demonstration):
- **Demo User:** `demo@pricetrack.local` / `Demo@123`
- **Admin User:** `admin@pricetrack.local` / `Admin@123`

### 4. Run Development Servers

Start both Express backend (`http://localhost:5000`) and React Vite frontend (`http://localhost:5173`) concurrently:

```powershell
npm run dev
```

Or run them separately:

```powershell
# Terminal 1 (Backend)
cd server
npm run dev

# Terminal 2 (Frontend)
cd client
npm run dev
```

### 5. Run Tests

```powershell
npm test
```

- Backend tests use Vitest + Supertest + `mongodb-memory-server`.
- Frontend tests use Vitest + React Testing Library + jsdom.

### 6. Production Build

```powershell
npm run build
```

## External Integrations & Provider Notes

All external data providers are optional. When credentials are not configured in `server/.env`, PriceTrack uses clearly labelled sample adapters or fallback providers:

| Integration | Env Variables | Fallback Behavior |
|---|---|---|
| Amazon Creators API | `AMAZON_CREATORS_ACCESS_KEY`, `AMAZON_CREATORS_SECRET_KEY`, `AMAZON_PARTNER_TAG` | Sample Amazon India adapter (`isSampleData: true`) |
| Flipkart Affiliate API | `FLIPKART_AFFILIATE_ID`, `FLIPKART_AFFILIATE_TOKEN` | Sample Flipkart adapter (`isSampleData: true`) |
| Bright Data / Decodo / Scrapingdog / Easyparser / Apify | `BRIGHTDATA_API_KEY`, `DECODO_API_KEY`, `SCRAPINGDOG_API_KEY`, `EASYPARSER_API_KEY`, `APIFY_API_TOKEN` | Provider-independent adapter architecture ready for paid credentials |
| Exchange Rate API | `EXCHANGE_RATE_API_URL` | Defaults to `open.er-api.com` with cached MongoDB & reference fallback |
| Reverse Geocoding | `GEOCODING_API_URL` | Nominatim OpenStreetMap with manual PIN-code entry fallback |
| Email Notifications (Nodemailer) | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | In-app Socket.IO notifications continue working without SMTP |
| AI Shopping Assistant | `AI_PROVIDER`, `AI_API_KEY`, `AI_MODEL` | Database-grounded query parser & statistical price analysis |

## Deployment (Without Docker)

- **Database:** Create a MongoDB Atlas cluster and set `MONGODB_URI` in the backend environment.
- **Backend (Render / Railway / VPS):** Deploy `server/` with `npm install` and `npm start`. Set `CLIENT_URL` to your deployed frontend origin for CORS.
- **Frontend (Vercel / Netlify):** Deploy `client/` with build command `npm run build`, output directory `dist`, and environment variables `VITE_API_URL` and `VITE_SOCKET_URL` pointing to your deployed backend URL.

# SCENTORA — The Art of Fragrance

A premium perfume e-commerce storefront and REST API, designed around a refined, editorial luxury aesthetic.

## Monorepo structure

```
.
├── frontend/   # React + Vite storefront (Vercel)
└── backend/    # Node.js + Express API (Render)
```

## Features

### Storefront
- Responsive luxury-inspired homepage and product catalogue
- Product category filters, search and price sorting
- Shopping bag with quantity controls and persistent cart
- Checkout form that submits an order request to the API
- API connection status with a preview catalogue fallback

### API
- Health endpoint: `GET /api/health`
- Product catalogue: `GET /api/products`
- Product detail: `GET /api/products/:id`
- Order request: `POST /api/orders`

> **Project status:** Initial assessment build. The catalogue currently uses sample products and imagery. Orders are held in server memory; configure a persistent database and a payment provider before accepting real customer orders.

## Run locally

### 1. Start the backend

```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

The API runs at `http://localhost:5000`.

### 2. Start the frontend

In a second terminal:

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

The Vite development server runs at `http://localhost:5173`.

Set `VITE_API_URL=http://localhost:5000` in `frontend/.env`.

## Deployment

### Backend — Render
1. Create a **Web Service** and connect this repository.
2. Set the root directory to `backend`.
3. Build command: `npm install`.
4. Start command: `npm start`.
5. Add `FRONTEND_URL` with your deployed Vercel origin.

### Frontend — Vercel
1. Import this repository into Vercel.
2. Set the root directory to `frontend`.
3. Framework preset: **Vite**.
4. Build command: `npm run build`.
5. Output directory: `dist`.
6. Add `VITE_API_URL` with your deployed Render service URL, then redeploy.

Verify the deployed API at `<your-render-url>/api/health` and confirm the storefront reports its API as connected.

## Technology

- React 18 and Vite
- Vanilla CSS and Lucide icons
- Node.js and Express
- REST API with CORS configuration

## Important production work

Before using this as a real shop, add persistent storage, authentication and authorization, server-side stock and price validation, payment integration, order management, input validation, rate limiting, and privacy/terms pages. Replace sample catalogue content with original brand-approved product details and licensed imagery.

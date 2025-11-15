# HupTech Price Manager — Backend

Backend service for managing Shopify product prices, with MongoDB history storage and Shopify Admin GraphQL API.

## Tech stack
- Node.js + Express
- MongoDB (Mongoose)
- Shopify Admin GraphQL API 2024-10

## Prerequisites
- Node.js 18+
- MongoDB running locally or in the cloud
- Shopify development store with a custom app installed

## Shopify app configuration
1. In your dev store admin: Settings → Apps and sales channels → Develop apps → Create app.
2. Configuration → Admin API access scopes:
   - read_products
   - write_products
3. Save. Then API credentials → Install app / Update app scopes.
4. Reveal token once and copy the Admin API access token (starts with `shpat_`).

## Environment
Copy `.env.example` to `.env` and set values:

```
PORT=4000
MONGODB_URI=mongodb://localhost:27017/huptech_price_manager
SHOPIFY_STORE_DOMAIN=yourstore.myshopify.com
SHOPIFY_ADMIN_ACCESS_TOKEN=shpat_...
SHOPIFY_API_VERSION=2024-10
CLIENT_ORIGIN=http://localhost:5173
```

Notes:
- `SHOPIFY_STORE_DOMAIN` must be the bare domain (no protocol, no `/admin`).
- After changing `.env`, restart the server.

## Install & run
```
npm install
npm run dev   # or: npm start
```
Server: http://localhost:4000

Health check:
```
GET /api/health  -> { "status": "ok" }
```

## REST API
- `GET /api/products?limit=100`
  - Lists products (first variant price included).
- `GET /api/products/:id`
  - Product detail with images, variants, and the last 5 prices per variant.
- `PUT /api/products/:id/price`
  - Body: `{ "variantId": "gid://shopify/ProductVariant/...", "newPrice": 55.00 }`
  - Updates Shopify variant price and appends previous price to MongoDB, keeping last 5.

Path `:id` is a Shopify product GID and must be URL-encoded.

## Troubleshooting
- 401 Unauthorized (direct Shopify calls): Wrong token, app not installed, or wrong store domain.
- "Field 'productVariantUpdate' doesn't exist": App not granted `write_products` on this store. Save scopes and Install/Update app scopes, then use the Admin token.
- CORS error in browser: set `CLIENT_ORIGIN` to your frontend URL.
- Mongo connection errors: ensure Mongo is running and `MONGODB_URI` is correct.

## Project structure
```
src/
  config/
    env.js           # loads dotenv, exposes config
    shopify.js       # GraphQL client
  controllers/
    productsController.js
  models/
    PriceHistory.js
  routes/
    products.js
  services/
    productService.js
  index.js
```

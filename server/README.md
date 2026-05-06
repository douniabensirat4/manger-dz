# Manger.dz Backend

This folder is the visible backend for the project. It is a small Node API that can use your Supabase project:

```txt
https://wnihecsnpkyxwhvzmjmt.supabase.co
```

If you do not provide a Supabase key, the API falls back to in-memory demo data.

## Supabase Setup

1. Open your Supabase project.
2. Go to SQL Editor.
3. Run `server/schema.sql`.
4. Run `server/seed.sql` to insert the demo restaurants.
5. Copy `server/.env.example` to `.env` or export these variables in your terminal.
6. Add your server key.

Recommended local backend env:

```bash
export SUPABASE_URL="https://wnihecsnpkyxwhvzmjmt.supabase.co"
export SUPABASE_SERVICE_ROLE_KEY="your_service_role_key_here"
```

Use the service role key only in the backend. Never put it in frontend code.

## Run It

```bash
node server/index.js
```

The API runs on:

```txt
http://localhost:4000
```

## Routes

```txt
GET    /health
GET    /restaurants?lat=35.6977&lng=-0.6337&radius=3&category=All&price=All&rating=0&q=
GET    /restaurants/:id
GET    /favorites/:userId
POST   /favorites
DELETE /favorites/:userId/:restaurantId
POST   /ratings
```

`GET /health` tells you if the backend is using Supabase or memory:

```json
{
  "ok": true,
  "backend": "supabase",
  "supabaseUrl": "https://wnihecsnpkyxwhvzmjmt.supabase.co"
}
```

## Example Requests

```bash
curl "http://localhost:4000/restaurants?radius=3"
```

```bash
curl -X POST "http://localhost:4000/favorites" \
  -H "Content-Type: application/json" \
  -d '{"userId":"guest","restaurantId":"dar-el-bahia"}'
```

```bash
curl -X POST "http://localhost:4000/ratings" \
  -H "Content-Type: application/json" \
  -d '{"userId":"guest","restaurantId":"dar-el-bahia","rating":5}'
```

## Database

`schema.sql` contains the database structure for Supabase/PostgreSQL.
`seed.sql` contains the starter restaurant data.

For production, use Supabase or PostgreSQL with PostGIS so radius search is handled by the database instead of JavaScript.
# Coupon Management - Simple API (Assignment)

## Project Overview
This is a simple in-memory coupon management service that:
- Allows creating coupons (`POST /api/coupons`)
- Lists coupons (`GET /api/coupons`)
- Returns the best applicable coupon for a given user + cart (`POST /api/coupons/best`)
- Demo login endpoint required by assignment (`POST /api/auth/login`)

The service implements eligibility rules and deterministic best-coupon selection:
1. Highest discount
2. If tie → earliest endDate
3. If still tie → lexicographically smaller code

## Tech Stack
- Node.js (v18+)
- Express
- In-memory storage (no DB)

## How to Run

### Prerequisites
- Node.js v18 or later
- npm

### Setup & Start
```bash
# clone repo (or copy files)
cd coupon-system
npm install
npm start
# or for development with auto-reload
# npm run dev
```

Service will be available at `http://localhost:3000`.

## API Endpoints

### Demo login (required by assignment)
**POST** `/api/auth/login`
Body:
```json
{
  "email": "hire-me@anshumat.org",
  "password": "HireMe@2025!"
}
```
Response contains a `user` object with `userId`, `userTier`, `country`, `lifetimeSpend`, `ordersPlaced`.

### Create Coupon
**POST** `/api/coupons`
Body: coupon object (see sample in repo). Duplicate `code` -> request rejected.

### List Coupons
**GET** `/api/coupons`

### Best Coupon
**POST** `/api/coupons/best`
Body:
```json
{
  "user": { "userId": "u123", "userTier": "NEW", "country": "IN", "lifetimeSpend": 1200, "ordersPlaced": 2 },
  "cart": { "items": [ { "productId": "p1", "category": "electronics", "unitPrice": 1500, "quantity": 1 }, ... ] }
}
```
Response: `{ bestCoupon: { coupon: {...}, discount: 123.45, cartValue: ... } }` or `null`.

## README Notes
- Duplicate coupon codes are rejected.
- The `best` endpoint does NOT consume a coupon usage. To mark a coupon used, call the `consumeCouponForUser` helper in service or extend API to handle order completion.
- Seed data includes `hire-me@anshumat.org` demo login and a few sample coupons.

## AI Usage Note
I used AI to help structure the project and produce initial code; I adapted the logic to match the assignment spec.

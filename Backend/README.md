# POP Tracker Backend

Express + MongoDB (Mongoose) REST API for **POPTrack**. Specification: `api-schema.json`. Database: **`popTracker`** on Atlas (see `.env`).

## Setup

```bash
npm install
```

Copy `.env.example` → `.env` and set:

- `MONGO_URI` – Atlas connection string (includes `/popTracker`)
- `JWT_SECRET` / `JWT_REFRESH_SECRET` – long random strings (32+ chars each)
- `PORT` – default **5055** (auto-increments if busy)
- `BCRYPT_ROUNDS` – default `10`

## Run

```bash
npm start
# or
npm run dev
```

### Seed dev users (Coordinator + POP)

Creates or updates users with known credentials (same identifiers as the frontend mock):

```bash
npm run seed
```

| Role | Identifier | Password |
|------|------------|----------|
| Coordinator | `coordinator@vnrvjiet.in` | `coordinator123` |
| POP | `POP001` or `pop001@vnrvjiet.in` | `pop123` |

Requires valid `MONGO_URI` in `.env`. Re-running updates passwords if users already exist.

## Postman

Import **`POP_Tracker_API.postman_collection.json`** (Collection v2.1). Set **`baseUrl`** / **`serverUrl`** if your port differs from `5055`. Run **Auth > Login (Coordinator)** or **Login (POP)** — the Tests script saves **`accessToken`** and **`refreshToken`** to collection variables. Fill **`userId`**, **`lectureId`**, **`paymentId`**, etc. from API responses when testing nested routes.

- Health: `GET /`
- API base: **`/api/v1`**

## Auth

- **Login:** `POST /api/v1/auth/login`  
  Body: `{ "identifier": "<email | popId | employeeId>", "password": "..." }`  
  Response includes **`token`** and **`refreshToken`**.

- **Protected routes:** header  
  `Authorization: Bearer <access_token>`

- JWT payload includes: **`userId`**, **`role`**, **`email`**, **`department`**, **`name`**, **`popId`**, **`employeeId`**, plus `jti`, `type`, `iat`, `exp`.

## Main routes (all under `/api/v1`)

| Area | Prefix | Notes |
|------|--------|--------|
| Auth | `/auth` | login, refresh, logout, me, change-password, forgot/reset password |
| Users | `/users` | Coordinator CRUD, `/users/pops` (Coordinator + HOD) |
| Lectures | `/lectures` | Create/update/cancel; POP completes via `PATCH .../complete` |
| Payments | `/payments` | `/payments/summary`, `/payments/lecture/:lectureId`, mark-paid, confirm-received |
| Dashboard | `/dashboard/coordinator`, `/hod`, `/pop` | Role-specific |
| Profile | `/profile` | Profile + base64 image |
| Notifications | `/notifications` | Includes `unread-count`, `read-all` |
| Departments | `/departments` | List + Coordinator create/update |
| Audit logs | `/audit-logs` | Coordinator + HOD |
| Settings | `/settings` | Coordinator |
| Reports | `/reports/monthly`, `/pop-performance`, `/payments` | JSON (csv/pdf noted in spec) |

## Project layout

- `constants/` – enums & error codes
- `config/` – DB, free port helper
- `controllers/` – request handlers
- `middleware/` – `authenticate`, `authorize`, `validate`, `errorHandler`
- `models/` – Mongoose schemas
- `routes/v1/` – route modules
- `services/` – audit log & notifications helpers
- `utils/` – JWT, bcrypt helpers, responses
- `validators/schemas.js` – Joi schemas

## Security

- Passwords hashed with **bcrypt** (`BCRYPT_ROUNDS`).
- Never commit `.env` (contains secrets and DB password).

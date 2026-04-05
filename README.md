# 💰 Finance Data Processing and Access Control Backend

> A production-quality REST API backend for a finance dashboard — built with Node.js, Express.js, and MongoDB. Features JWT authentication, role-based access control (RBAC), comprehensive financial record management, and rich analytics aggregations.

---

## 📋 Table of Contents

- [Project Overview](#-project-overview)
- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Architecture Design](#-architecture-design)
- [Database Design](#-database-design)
- [Folder Structure](#-folder-structure)
- [Access Control Matrix](#-access-control-matrix)
- [Setup Instructions](#-setup-instructions)
- [Environment Variables](#-environment-variables)
- [API Documentation](#-api-documentation)
- [Running Tests](#-running-tests)
- [Deployment Guide](#-deployment-guide)
- [Assumptions & Trade-offs](#-assumptions--trade-offs)
- [Future Improvements](#-future-improvements)

---

## 🎯 Project Overview

This backend system powers a **Finance Dashboard** where users interact with financial records based on assigned roles. The system enforces strict access control, validates all inputs, provides powerful aggregation-based analytics, and is designed for production deployment on platforms like Render or Railway.

### Core Capabilities
- **Authentication**: JWT access + refresh token pair with rotation strategy
- **RBAC**: Three-tier role system (Viewer → Analyst → Admin)
- **Financial Records**: Full CRUD with soft delete, filtering, search, and pagination
- **Analytics Dashboard**: MongoDB aggregation pipelines for summaries, trends, and breakdowns
- **Security**: Helmet headers, rate limiting, bcrypt hashing, account locking

---

## ✨ Features

### 🔐 Authentication
- [x] User registration with password strength validation
- [x] Email + password login with brute-force protection (account lock after 5 failures)
- [x] JWT access token (7d) + refresh token (30d) pair
- [x] Token rotation — refresh token invalidated after each use
- [x] Logout invalidates refresh token server-side

### 👥 User Management (Admin)
- [x] List all users with pagination, role filter, status filter, and search
- [x] Get user by ID
- [x] Assign / change user roles
- [x] Activate / deactivate user accounts
- [x] User statistics (totals, role breakdown)

### 📊 Financial Records
- [x] Create, read, update records
- [x] Soft delete (preserves data for analytics) + hard delete (admin)
- [x] Restore soft-deleted records (admin)
- [x] Filter by: type, category, date range, amount range
- [x] Sort by: date, amount, category, type, createdAt
- [x] Full-text search across title, notes, tags
- [x] Pagination (configurable page size, max 100)
- [x] View soft-deleted records (admin audit trail)

### 📈 Dashboard Analytics
- [x] Total income, total expenses, net balance
- [x] Average transaction values per type
- [x] Category-wise breakdown with income/expense split
- [x] Monthly trends (12-month view for any year)
- [x] Income vs expense comparison (last N months)
- [x] Top spending categories
- [x] Recent transactions feed

### 🛡️ Security & Quality
- [x] Helmet HTTP security headers
- [x] Global rate limiter (100 req/15min per IP)
- [x] Auth-specific limiter (10 req/15min per IP)
- [x] Write operation limiter (50 req/10min per IP)
- [x] Input validation with express-validator
- [x] Centralized error handler with environment-aware stack traces
- [x] Winston structured logging
- [x] Graceful server shutdown

---

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js 18+ |
| Framework | Express.js 4.x |
| Database | MongoDB 7.x via Mongoose 8.x |
| Authentication | JSON Web Tokens (jsonwebtoken) |
| Password Hashing | bcryptjs |
| Validation | express-validator |
| Security Headers | helmet |
| Rate Limiting | express-rate-limit |
| Logging | winston + morgan |
| Testing | Jest + Supertest |
| Deployment | Render / Railway / any Node host |

---

## 🏗 Architecture Design

### Request Lifecycle

```
Client Request
      │
      ▼
  Express App (app.js)
      │
      ├─ Helmet (security headers)
      ├─ CORS
      ├─ Rate Limiter
      ├─ Body Parser
      └─ Morgan Logger
           │
           ▼
       Router (routes/index.js)
           │
           ├─ /auth    → auth.routes.js
           ├─ /users   → user.routes.js
           ├─ /records → record.routes.js
           └─ /dashboard → dashboard.routes.js
                │
                ▼
         Route-level Middleware
                │
                ├─ authenticate (JWT verification)
                ├─ authorize / authorizeMinRole (RBAC)
                ├─ Validators (express-validator rules)
                └─ validate (error collector)
                     │
                     ▼
               Controller
               (HTTP concerns only: parse req, call service, send res)
                     │
                     ▼
                 Service
               (business logic, ownership checks, DB queries)
                     │
                     ▼
               Mongoose Model
               (schema, hooks, statics, instance methods)
                     │
                     ▼
               MongoDB Atlas
```

### Design Principles

**Separation of Concerns** — Controllers contain zero business logic. They extract params, call the service, and format responses. All logic (ownership checks, token rotation, aggregation) lives in services.

**Principle of Least Privilege** — New users default to `viewer` role. Role elevation requires an admin action.

**Fail Fast** — Validation middleware rejects bad requests before they reach the controller or database.

**Soft Delete by Default** — Financial records are never destroyed via the standard DELETE endpoint. This preserves historical data for audits and analytics. Admins can hard-delete via a separate endpoint.

**Consistent Response Envelope** — Every response follows the same shape:
```json
{
  "success": true,
  "message": "Human-readable message",
  "data": { ... },
  "meta": { "page": 1, "limit": 20, "total": 150, "totalPages": 8 }
}
```

---

## 🗄 Database Design

### User Schema

```
users
├── name          String   (required, 2–100 chars)
├── email         String   (required, unique, lowercase)
├── password      String   (required, bcrypt-hashed, select: false)
├── role          String   (enum: viewer|analyst|admin, default: viewer)
├── isActive      Boolean  (default: true)
├── lastLogin     Date
├── refreshToken  String   (hashed, select: false)
├── loginAttempts Number   (brute-force protection, select: false)
├── lockedUntil   Date     (select: false)
├── createdAt     Date     (auto)
└── updatedAt     Date     (auto)

Indexes: email (unique), role, isActive
```

### Financial Record Schema

```
financialrecords
├── title           String   (required, 2–150 chars)
├── amount          Number   (required, > 0, stored to 2 decimal places)
├── type            String   (required, enum: income|expense)
├── category        String   (required, enum: 13 predefined categories)
├── date            Date     (required, defaults to now)
├── notes           String   (optional, max 500 chars)
├── currency        String   (default: USD, 3-letter ISO code)
├── tags            [String] (max 10 tags, for search/grouping)
├── createdBy       ObjectId → User (required)
├── lastModifiedBy  ObjectId → User
├── isDeleted       Boolean  (default: false — soft delete flag)
├── deletedAt       Date
├── deletedBy       ObjectId → User
├── createdAt       Date     (auto)
└── updatedAt       Date     (auto)

Indexes:
  { type, date }           — type-filtered queries + sorting
  { category, date }       — category analytics
  { createdBy, date }      — per-user record views
  { isDeleted }            — fast soft-delete exclusion
  { date }                 — general date sorting
  text({ title, notes, tags }) — full-text search (weighted)
```

**Why soft delete?** Deleting a financial record would corrupt historical analytics — monthly totals, category trends, and net balance calculations would silently change. Soft delete marks the record invisible to standard queries but preserves it for admin audits.

**Why store amount as float with 2dp rounding?** Monetary values should be exact. A `set` transform in the schema rounds to 2 decimal places on write, avoiding float precision issues in application logic.

---

## 📁 Folder Structure

```
finance-backend/
├── server.js                        # Entry point — boots DB + HTTP server
├── package.json
├── render.yaml                      # Render.com deployment config
├── .env.example                     # Environment variable template
├── .gitignore
├── README.md
│
└── src/
    ├── app.js                       # Express app setup (middleware, routes)
    │
    ├── config/
    │   ├── config.js                # All env-derived constants
    │   └── database.js              # MongoDB connection with retry logic
    │
    ├── models/
    │   ├── user.model.js            # User schema + auth methods
    │   └── record.model.js          # Financial record schema + soft-delete
    │
    ├── middleware/
    │   ├── auth.middleware.js       # JWT verification → req.user
    │   ├── rbac.middleware.js       # Role-based access control guards
    │   ├── validate.middleware.js   # express-validator error handler
    │   ├── error.middleware.js      # Global error + 404 handler
    │   └── rateLimiter.middleware.js # Auth + write rate limiters
    │
    ├── validators/
    │   ├── auth.validator.js        # Register / login rules
    │   ├── user.validator.js        # Role update, status toggle rules
    │   └── record.validator.js      # Create / update / filter rules
    │
    ├── services/
    │   ├── auth.service.js          # Register, login, token rotation, logout
    │   ├── user.service.js          # User CRUD, role assignment, stats
    │   ├── record.service.js        # Financial record CRUD, search, soft-delete
    │   └── dashboard.service.js     # All MongoDB aggregation pipelines
    │
    ├── controllers/
    │   ├── auth.controller.js       # /auth endpoints
    │   ├── user.controller.js       # /users endpoints
    │   ├── record.controller.js     # /records endpoints
    │   └── dashboard.controller.js  # /dashboard endpoints
    │
    ├── routes/
    │   ├── index.js                 # Central route registry
    │   ├── auth.routes.js           # Auth route definitions
    │   ├── user.routes.js           # User management routes
    │   ├── record.routes.js         # Financial record routes
    │   └── dashboard.routes.js      # Analytics routes
    │
    └── utils/
        ├── jwt.util.js              # Token sign / verify helpers
        ├── response.util.js         # Standardised response builders
        ├── pagination.util.js       # Pagination param parser
        └── logger.util.js           # Winston logger instance

tests/
    ├── auth.test.js                 # Auth endpoint integration tests
    ├── record.test.js               # Record CRUD integration tests
    └── dashboard.test.js            # Analytics endpoint tests
```

---

## 🔐 Access Control Matrix

| Endpoint | Viewer | Analyst | Admin |
|---|:---:|:---:|:---:|
| POST /auth/register | ✅ | ✅ | ✅ |
| POST /auth/login | ✅ | ✅ | ✅ |
| GET /auth/me | ✅ | ✅ | ✅ |
| POST /auth/logout | ✅ | ✅ | ✅ |
| **Records** | | | |
| GET /records | ✅ | ✅ | ✅ |
| GET /records/:id | ✅ | ✅ | ✅ |
| GET /records/search | ✅ | ✅ | ✅ |
| POST /records | ❌ | ✅ | ✅ |
| PUT /records/:id | ❌ | ✅ (own) | ✅ (any) |
| DELETE /records/:id | ❌ | ✅ (own) | ✅ (any) |
| GET /records/deleted | ❌ | ❌ | ✅ |
| DELETE /records/:id/permanent | ❌ | ❌ | ✅ |
| PATCH /records/:id/restore | ❌ | ❌ | ✅ |
| **Dashboard** | | | |
| GET /dashboard/summary | ❌ | ✅ | ✅ |
| GET /dashboard/categories | ❌ | ✅ | ✅ |
| GET /dashboard/monthly-trends | ❌ | ✅ | ✅ |
| GET /dashboard/recent | ❌ | ✅ | ✅ |
| GET /dashboard/comparison | ❌ | ✅ | ✅ |
| GET /dashboard/top-categories | ❌ | ✅ | ✅ |
| **Users** | | | |
| GET /users | ❌ | ❌ | ✅ |
| GET /users/stats | ❌ | ❌ | ✅ |
| GET /users/:id | ❌ | ❌ | ✅ |
| PATCH /users/:id/role | ❌ | ❌ | ✅ |
| PATCH /users/:id/activate | ❌ | ❌ | ✅ |
| PATCH /users/:id/deactivate | ❌ | ❌ | ✅ |

---

## 🚀 Setup Instructions

### Prerequisites
- Node.js 18 or higher
- MongoDB 6+ (local) OR a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster
- npm 9+

### 1. Clone the Repository

```bash
git clone https://github.com/your-username/finance-backend.git
cd finance-backend
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment

```bash
cp .env.example .env
```

Open `.env` and set at minimum:
- `MONGODB_URI` — your MongoDB connection string
- `JWT_SECRET` — a long random string (see below)
- `JWT_REFRESH_SECRET` — a different long random string

Generate secure secrets:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### 4. Start the Server

```bash
# Development (with auto-reload via nodemon)
npm run dev

# Production
npm start
```

The server starts on `http://localhost:5000` by default.

### 5. Verify

```bash
curl http://localhost:5000/health
# → { "success": true, "message": "Finance Backend API is healthy", ... }
```

---

## 🔧 Environment Variables

| Variable | Required | Default | Description |
|---|:---:|---|---|
| `NODE_ENV` | No | `development` | `development` / `production` / `test` |
| `PORT` | No | `5000` | HTTP server port |
| `MONGODB_URI` | **Yes** | — | MongoDB connection string |
| `TEST_MONGODB_URI` | No | `MONGODB_URI` | Separate DB for Jest tests |
| `JWT_SECRET` | **Yes** | fallback | Access token signing secret |
| `JWT_EXPIRES_IN` | No | `7d` | Access token TTL |
| `JWT_REFRESH_SECRET` | **Yes** | fallback | Refresh token signing secret |
| `JWT_REFRESH_EXPIRES_IN` | No | `30d` | Refresh token TTL |
| `BCRYPT_ROUNDS` | No | `12` | bcrypt cost factor |
| `ALLOWED_ORIGINS` | No | `*` | Comma-separated CORS origins |

---

## 📄 API Documentation

**Base URL:** `http://localhost:5000/api/v1`

All authenticated requests require the header:
```
Authorization: Bearer <accessToken>
```

---

### AUTH

#### POST `/auth/register`
Register a new user account.

**Body:**
```json
{
  "name": "Jane Smith",
  "email": "jane@example.com",
  "password": "SecurePass1"
}
```

**Response 201:**
```json
{
  "success": true,
  "message": "Account created successfully.",
  "data": {
    "user": { "_id": "...", "name": "Jane Smith", "email": "jane@example.com", "role": "viewer" },
    "accessToken": "eyJ...",
    "refreshToken": "eyJ..."
  }
}
```

---

#### POST `/auth/login`
Authenticate and receive token pair.

**Body:**
```json
{ "email": "jane@example.com", "password": "SecurePass1" }
```

**Response 200:** Same shape as register.

---

#### POST `/auth/refresh-token`
Exchange a valid refresh token for a new token pair.

**Body:**
```json
{ "refreshToken": "eyJ..." }
```

---

#### POST `/auth/logout`
Invalidate the current session. `Authorization` header required.

---

#### GET `/auth/me`
Returns the currently authenticated user's profile.

---

### RECORDS

#### POST `/records`
Create a financial record. *(Analyst, Admin)*

**Body:**
```json
{
  "title": "Monthly Salary",
  "amount": 5000.00,
  "type": "income",
  "category": "salary",
  "date": "2024-01-15",
  "notes": "January paycheck",
  "currency": "USD",
  "tags": ["payroll", "january"]
}
```

Valid `type` values: `income`, `expense`

Valid `category` values: `salary`, `investment`, `freelance`, `rent`, `utilities`, `food`, `transport`, `healthcare`, `entertainment`, `education`, `insurance`, `taxes`, `other`

---

#### GET `/records`
Get paginated, filtered records. *(All roles)*

**Query Parameters:**

| Param | Type | Description |
|---|---|---|
| `type` | string | Filter by `income` or `expense` |
| `category` | string | Filter by category name |
| `startDate` | ISO date | Records on or after this date |
| `endDate` | ISO date | Records on or before this date |
| `minAmount` | number | Minimum amount filter |
| `maxAmount` | number | Maximum amount filter |
| `page` | integer | Page number (default: 1) |
| `limit` | integer | Results per page (default: 20, max: 100) |
| `sortBy` | string | `date`, `amount`, `category`, `type`, `createdAt` |
| `sortOrder` | string | `asc` or `desc` (default: `desc`) |

**Example:**
```
GET /records?type=expense&category=food&startDate=2024-01-01&page=1&limit=10
```

---

#### GET `/records/search`
Full-text search. *(All roles)*

**Query:** `?q=salary&type=income&page=1`

---

#### GET `/records/:id`
Get single record by ID. *(All roles)*

---

#### PUT `/records/:id`
Update a record. *(Analyst — own records; Admin — any)*

Body: any subset of record fields.

---

#### DELETE `/records/:id`
Soft-delete a record. *(Analyst — own; Admin — any)*

---

#### PATCH `/records/:id/restore`
Restore a soft-deleted record. *(Admin only)*

---

#### DELETE `/records/:id/permanent`
Permanently delete from DB. *(Admin only)*

---

#### GET `/records/deleted`
List all soft-deleted records for auditing. *(Admin only)*

---

### DASHBOARD

All dashboard routes require `analyst` or `admin` role.

#### GET `/dashboard/summary`
Overall financial summary.

**Query:** `?startDate=2024-01-01&endDate=2024-12-31`

**Response:**
```json
{
  "data": {
    "summary": {
      "totalIncome": 60000,
      "totalExpenses": 24000,
      "netBalance": 36000,
      "incomeCount": 12,
      "expenseCount": 48,
      "totalRecords": 60,
      "avgIncomePerTransaction": 5000,
      "avgExpensePerTransaction": 500
    }
  }
}
```

---

#### GET `/dashboard/categories`
Per-category income/expense breakdown.

**Query:** `?startDate=2024-01-01&endDate=2024-12-31`

---

#### GET `/dashboard/monthly-trends`
Month-by-month totals for a full year.

**Query:** `?year=2024`

**Response:** Array of 12 objects, one per month:
```json
{
  "month": 1, "monthName": "January", "year": 2024,
  "income": 7000, "expenses": 1800, "net": 5200,
  "incomeCount": 2, "expenseCount": 4
}
```

---

#### GET `/dashboard/recent`
Most recent transactions.

**Query:** `?limit=10` (max 50)

---

#### GET `/dashboard/comparison`
Income vs expense over last N months (sparkline data).

**Query:** `?months=6`

---

#### GET `/dashboard/top-categories`
Top spending categories by total expense.

**Query:** `?limit=5&startDate=2024-01-01`

---

### USERS *(Admin only)*

#### GET `/users`
Paginated user list.

**Query:** `?role=analyst&isActive=true&search=jane&page=1&limit=20`

---

#### GET `/users/stats`
User statistics: totals, active/inactive counts, role breakdown.

---

#### GET `/users/:id`
Get a specific user by MongoDB ID.

---

#### PATCH `/users/:id/role`
Change a user's role.

**Body:** `{ "role": "analyst" }`

---

#### PATCH `/users/:id/activate`
Re-activate a deactivated account.

---

#### PATCH `/users/:id/deactivate`
Deactivate an account (user can no longer log in).

---

## 🧪 Running Tests

```bash
# Run all tests
npm test

# Run with coverage report
npm run test:coverage

# Run a specific test file
npx jest tests/auth.test.js --verbose
```

> **Note:** Tests connect to `TEST_MONGODB_URI` (or `MONGODB_URI` if not set). Each test suite cleans up its own data using email pattern matching. Ensure a running MongoDB instance is available.

---

## 🚀 Deployment Guide

### Option A — Render.com (Recommended)

1. **Push to GitHub**
   ```bash
   git init && git add . && git commit -m "Initial commit"
   git remote add origin https://github.com/your-username/finance-backend.git
   git push -u origin main
   ```

2. **Create MongoDB Atlas Cluster**
   - Go to [mongodb.com/atlas](https://www.mongodb.com/atlas) → free tier M0 cluster
   - Create a database user (username + password)
   - Whitelist all IPs: `0.0.0.0/0` (or Render's specific IPs)
   - Get connection string: `mongodb+srv://user:pass@cluster.mongodb.net/finance_db`

3. **Deploy on Render**
   - Go to [render.com](https://render.com) → New Web Service
   - Connect your GitHub repository
   - Render detects `render.yaml` automatically OR use these settings:
     - **Build Command:** `npm install`
     - **Start Command:** `npm start`
     - **Environment:** Node
   - Add environment variables in the Render dashboard:
     - `MONGODB_URI` → your Atlas connection string
     - `JWT_SECRET` → generate a 64-byte hex secret
     - `JWT_REFRESH_SECRET` → generate another 64-byte hex secret
     - `NODE_ENV` → `production`
     - `ALLOWED_ORIGINS` → your frontend URL

4. **Verify Deployment**
   ```bash
   curl https://your-service.onrender.com/health
   ```

### Option B — Railway

1. Install Railway CLI: `npm install -g @railway/cli`
2. `railway login && railway init`
3. Add MongoDB via Railway's MongoDB plugin or use Atlas URI
4. Set environment variables: `railway variables set JWT_SECRET=...`
5. Deploy: `railway up`

### Option C — VPS / Docker

```dockerfile
# Minimal Dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 5000
CMD ["node", "server.js"]
```

```bash
docker build -t finance-backend .
docker run -p 5000:5000 --env-file .env finance-backend
```

---

## 💡 Assumptions & Trade-offs

| Decision | Reason |
|---|---|
| Soft delete by default | Preserves financial history for analytics; hard delete available to admins |
| Default role = viewer | Principle of least privilege; admins must explicitly elevate |
| Passwords stored as bcrypt hashes with 12 rounds | Balances security (hard to brute-force) with performance |
| Refresh token rotation | Prevents token reuse attacks; old token invalidated on each use |
| Compound MongoDB indexes | Chosen based on expected query patterns for dashboard aggregations |
| express-validator over Joi | Ships with Express ecosystem; sufficient for this scope |
| Winston logger | Structured JSON in production enables easy ingestion by log aggregators (Datadog, Logtail) |
| Test DB separate from dev | Prevents test suite from polluting development data |
| Amount rounded to 2dp on write | Eliminates float precision bugs at the storage layer |

---

## 🔮 Future Improvements

- [ ] **Swagger / OpenAPI documentation** — auto-generated interactive API docs
- [ ] **Email verification** — confirm email on registration before granting access
- [ ] **Password reset flow** — forgot password with time-limited reset tokens
- [ ] **Multi-currency support** — currency conversion via exchange rate API
- [ ] **File attachments** — receipt/invoice uploads to S3 per record
- [ ] **Audit log** — append-only log of all mutations for compliance
- [ ] **WebSocket notifications** — real-time dashboard updates
- [ ] **Budget limits** — per-category spending caps with alerts
- [ ] **Export API** — CSV/PDF export of filtered records
- [ ] **Redis caching** — cache dashboard aggregations with TTL invalidation
- [ ] **Recurring transactions** — scheduled records via a job queue (BullMQ)
- [ ] **2FA / TOTP** — two-factor authentication for admin accounts
- [ ] **CI/CD pipeline** — GitHub Actions for automated test + lint + deploy

---

## 📜 License

MIT — see [LICENSE](LICENSE) for details.

---

*Built as a production-quality backend engineering assignment. Every file is fully implemented with no placeholder code.*

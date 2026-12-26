# InternTrack — Phase 1 Architecture & Plan

## 1. Project Overview
- **Goal**: Help students track internship applications, statuses, deadlines, and follow-ups in one place.
- **Stack**: MongoDB + Mongoose, Express.js, React (Vite + React Router + Axios), Node.js (JavaScript only).
- **Styling**: Plain CSS with CSS custom properties (zero extra build config, easy to explain line by line).
- **Auth Approach**: Stateless JWT sent via `Authorization: Bearer <token>` header; passwords hashed with `bcrypt` (10 salt rounds).

---

## 2. Folder Structure

```text
InternTrack/
├── .gitignore
├── PLAN.md
├── README.md                        # Phase 6
├── TESTING.md                       # Phase 6
├── client/
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── index.css
│       ├── api/                     # Axios instance + auth/application API calls
│       ├── components/              # Reusable UI components (Navbar, Modal, Cards, etc.)
│       ├── context/                 # AuthContext (user, token, login/logout)
│       ├── pages/                   # LoginPage, RegisterPage, DashboardPage
│       └── utils/                   # Constants, date helpers, client validation
└── server/
    ├── .env.example
    ├── package.json
    ├── jest.config.js
    ├── app.js                       # Express app (helmet, cors, routes, error handler)
    ├── server.js                    # Bootstraps env, MongoDB connection, HTTP server
    ├── config/                      # Database connection logic
    ├── models/                      # Mongoose schemas (User, Application)
    ├── controllers/                 # Route handlers (auth, applications)
    ├── routes/                      # Express routers
    ├── middleware/                  # Auth guard, rate limiter, validation runner, error handler
    ├── validators/                  # Pure JS input validation rules
    └── tests/                       # Jest + Supertest + mongodb-memory-server specs
```

---

## 3. Database Schema (MongoDB / Mongoose)

### `User` (`users`)
| Field | Type | Rules | Purpose |
|---|---|---|---|
| `_id` | ObjectId | Auto | Unique user ID |
| `name` | String | Required, trimmed, 2–60 chars | Display name |
| `email` | String | Required, unique index, lowercase, trimmed, valid email | Login identifier |
| `password` | String | Required, min 6 chars, `select: false`, bcrypt hashed | Secure credential |
| `createdAt` | Date | Auto (`timestamps: true`) | Audit timestamp |
| `updatedAt` | Date | Auto (`timestamps: true`) | Audit timestamp |

### `Application` (`applications`)
| Field | Type | Rules | Purpose |
|---|---|---|---|
| `_id` | ObjectId | Auto | Unique application ID |
| `user` | ObjectId | `ref: 'User'`, required, indexed | Ownership enforcement |
| `company` | String | Required, trimmed, max 100 chars | Company name |
| `role` | String | Required, trimmed, max 100 chars | Internship title |
| `jobLink` | String | Optional, trimmed, valid `http/https` URL if present, max 500 chars | Posting URL |
| `location` | String | Optional, trimmed, max 100 chars | City or Remote |
| `status` | String | Enum: `Saved`, `Applied`, `Assessment`, `Interview`, `Offer`, `Rejected`; default `Saved` | Pipeline stage |
| `appliedDate` | Date | Optional (`null` by default) | Date submitted |
| `deadline` | Date | Optional (`null` by default) | Submission / OA deadline |
| `followUpDate` | Date | Optional (`null` by default) | Next follow-up date |
| `notes` | String | Optional, trimmed, max 2000 chars | Notes / recruiter info |
| `createdAt` | Date | Auto (`timestamps: true`) | Default sort field |
| `updatedAt` | Date | Auto (`timestamps: true`) | Last updated |

**Compound Indexes on `Application`**:
- `{ user: 1, createdAt: -1 }` — fast default list + pagination
- `{ user: 1, status: 1 }` — status filtering and counts
- `{ user: 1, deadline: 1 }` — upcoming 7-day deadlines query
- `{ user: 1, followUpDate: 1 }` — overdue follow-ups query

---

## 4. REST API Contract

### Standard Response Envelope
- Success: `{ "success": true, "message": "...", "data": { ... } }`
- Error: `{ "success": false, "message": "...", "errors": { "field": "..." } }`

### Endpoints

| Method | Endpoint | Access | Request / Query | Response Codes | Purpose |
|---|---|---|---|---|---|
| `GET` | `/api/health` | Public | — | `200` | Server & DB health check |
| `POST` | `/api/auth/register` | Public (rate-limited) | Body: `{ name, email, password }` | `201`, `400`, `409`, `429` | Register user & issue JWT |
| `POST` | `/api/auth/login` | Public (rate-limited) | Body: `{ email, password }` | `200`, `400`, `401`, `429` | Authenticate & issue JWT |
| `GET` | `/api/auth/me` | Protected | Header: `Authorization: Bearer <token>` | `200`, `401` | Return current user |
| `POST` | `/api/auth/logout` | Protected | Header: `Authorization: Bearer <token>` | `200`, `401` | Confirm logout (client clears token) |
| `GET` | `/api/applications/stats` | Protected | — | `200`, `401` | Status counts, 7-day deadlines, overdue follow-ups |
| `GET` | `/api/applications` | Protected | Query: `search`, `status`, `sortBy`, `order`, `page`, `limit` | `200`, `400`, `401` | Paginated, filtered, sorted user applications |
| `POST` | `/api/applications` | Protected | Body: application fields | `201`, `400`, `401` | Create application for current user |
| `GET` | `/api/applications/:id` | Protected (owner) | Param: `id` | `200`, `400`, `401`, `403`, `404` | Get single application |
| `PUT` | `/api/applications/:id` | Protected (owner) | Param: `id`, Body: updatable fields | `200`, `400`, `401`, `403`, `404` | Update application or status |
| `DELETE` | `/api/applications/:id` | Protected (owner) | Param: `id` | `200`, `400`, `401`, `403`, `404` | Delete application |

### Business Rules for Stats & Security
1. **Ownership**: List & stats always filter by `user: req.user.id`. Single-item read/update/delete validates `ObjectId` (`400`), checks existence (`404`), and enforces `application.user.toString() === req.user.id` (`403`).
2. **Upcoming Deadlines (next 7 days)**: Applications owned by user where `status` is active (not `Offer` or `Rejected`) and `deadline` is between UTC start of today (`00:00:00.000Z`) and end of day +7.
3. **Overdue Follow-ups**: Applications owned by user where `status` is active (not `Offer` or `Rejected`) and `followUpDate` is strictly before UTC start of today (`< startOfToday`).
4. **Security**: `helmet`, `cors` locked to `CLIENT_URL`, `express-rate-limit` on auth endpoints, central error handler catching CastError (`400`), duplicate key `11000` (`409`), JWT `TokenExpiredError`/`JsonWebTokenError` (`401`), DB failures (`500`), and unknown routes (`404`).

---

## 5. Phase Roadmap
- **Phase 1**: Plan, folder structure, database schema, API list (current)
- **Phase 2**: Backend setup (`server/`), `.env.example`, Express security middleware, User model, JWT + bcrypt auth
- **Phase 3**: Application model, validators, CRUD controller, search/filter/sort/pagination, dashboard stats
- **Phase 4**: React (Vite) frontend, auth flow, dashboard, CRUD modal, states, responsive plain CSS
- **Phase 5**: Jest + Supertest + `mongodb-memory-server` automated tests, manual verification & bug fixes
- **Phase 6**: `README.md` (with Mermaid + Code0 empty templates + Antigravity note), `TESTING.md`, final review, 15 interview Q&As

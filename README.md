# InternTrack

InternTrack is a full-stack MERN (MongoDB, Express, React, Node.js) internship application tracker designed to help students stay on top of application statuses, upcoming deadlines, and overdue follow-ups in one organized dashboard.

> **AI Tooling Transparency**: Built with assistance from **Antigravity** (architecture, implementation, debugging, and verification) alongside **Code0** (sections 8 and 9 below are reserved for my own Code0 VS Code extension workflow).

---

## 1. Project Description

Students applying to dozens of internships often lose track of where they applied, what stage each application is in, which assessments or application deadlines are due soon, and whom they still need to follow up with. InternTrack solves this with per-user authentication, full application management, fast search/filtering/sorting/pagination, and an actionable deadline & follow-up dashboard.

---

## 2. Features and Functionality

- **User Authentication & Isolation**
  - Register, login, session verification (`/api/auth/me`), and logout using JWT (`Bearer` tokens) and `bcrypt` password hashing.
  - Every user can view, edit, and delete only their own internship applications.
- **Application Management (CRUD)**
  - Create, view, edit, and delete applications with: `company`, `role`, `jobLink`, `location`, `status` (`Saved`, `Applied`, `Assessment`, `Interview`, `Offer`, `Rejected`), `appliedDate`, `deadline`, `followUpDate`, and `notes`.
  - Quick inline stage selector on every application card plus a full View/Edit modal.
  - Two-step inline delete confirmation (`Delete` → `Confirm / Cancel`) to prevent accidental deletion.
- **Search, Filter, Sort & Pagination**
  - Debounced case-insensitive search across `company` and `role` (regex-safe).
  - Filter by status (`All` or any of the 6 stages, also clickable from the dashboard status cards).
  - Sort by newest added, applied date, deadline, or follow-up date.
  - Server-side pagination with Next/Previous controls.
- **Dashboard & Reminders**
  - Live counts per status plus total applications.
  - **Deadlines in Next 7 Days** panel (active applications due within 7 days).
  - **Overdue Follow-ups** panel (active applications whose follow-up date has passed).
- **Responsive UI & Error Handling**
  - Plain CSS responsive layout (`desktop`, `tablet`, `mobile <=640px`) with loading spinners, empty states, dismissible success/error alerts, and client + server validation.

---

## 3. Technologies Used

- **Frontend**: React 19 (Vite), React Router (`react-router-dom`), Axios, Plain CSS
- **Backend**: Node.js, Express 5, Mongoose (MongoDB), `bcrypt`, `jsonwebtoken`, `dotenv`, `cors`, `helmet`, `express-rate-limit`
- **Testing**: Jest, Supertest, `mongodb-memory-server`

---

## 4. Architecture

### System Flow

```mermaid
flowchart LR
    U["Student Browser (React + Vite)"] -->|"HTTPS / JSON + Bearer JWT"| API["Express REST API"]
    API -->|"helmet + cors + rateLimit"| AUTH["Auth Routes (/api/auth)"]
    API -->|"protect JWT middleware"| APPS["Application Routes (/api/applications)"]
    AUTH -->|"Mongoose User Model"| DB[("MongoDB")]
    APPS -->|"Owner Check + Mongoose Application Model"| DB
    API -->|"Central Error Handler"| ERR["Uniform JSON Errors (400/401/403/404/409/500)"]
```

### Folder Structure

```text
InternTrack/
├── .gitignore
├── PLAN.md
├── README.md
├── TESTING.md
├── client/
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── public/favicon.svg
│   └── src/
│       ├── api/            # Axios client & auth/application API calls
│       ├── components/     # Navbar, ProtectedRoute, StatsPanel, Filters, Card, Modal, Pagination
│       ├── context/        # AuthContext (session restoration & auth helpers)
│       ├── pages/          # LoginPage, RegisterPage, DashboardPage
│       ├── utils/          # Constants, UTC date helpers, client validation
│       ├── App.jsx
│       ├── main.jsx
│       └── index.css
└── server/
    ├── .env.example
    ├── package.json
    ├── jest.config.js
    ├── app.js              # Express app setup (middleware, routes, error handler)
    ├── server.js           # Loads env, connects MongoDB, starts HTTP server
    ├── config/             # db.js (Mongoose connection)
    ├── controllers/        # authController.js, applicationController.js
    ├── middleware/         # authMiddleware, rateLimiter, validateRequest, errorMiddleware
    ├── models/             # User.js, Application.js
    ├── routes/             # authRoutes.js, applicationRoutes.js
    ├── validators/         # authValidator.js, applicationValidator.js
    └── tests/              # setup.js, auth.test.js, applications.test.js
```

### REST API Reference

| Method | Endpoint | Auth | Description | Status Codes |
|---|---|---|---|---|
| `GET` | `/api/health` | Public | Server & database connectivity check | `200` |
| `POST` | `/api/auth/register` | Public (rate-limited) | Register user and return JWT | `201`, `400`, `409`, `429` |
| `POST` | `/api/auth/login` | Public (rate-limited) | Login with email/password and return JWT | `200`, `400`, `401`, `429` |
| `GET` | `/api/auth/me` | Protected | Return current authenticated user | `200`, `401` |
| `POST` | `/api/auth/logout` | Protected | Confirm logout (client clears JWT) | `200`, `401` |
| `GET` | `/api/applications/stats` | Protected | Status counts, 7-day deadlines, overdue follow-ups | `200`, `401` |
| `GET` | `/api/applications` | Protected | List own applications (`search`, `status`, `sortBy`, `order`, `page`, `limit`) | `200`, `400`, `401` |
| `POST` | `/api/applications` | Protected | Create a new application | `201`, `400`, `401` |
| `GET` | `/api/applications/:id` | Protected (owner) | Get one application by ID | `200`, `400`, `401`, `403`, `404` |
| `PUT` | `/api/applications/:id` | Protected (owner) | Update application fields or status | `200`, `400`, `401`, `403`, `404` |
| `DELETE` | `/api/applications/:id` | Protected (owner) | Delete application | `200`, `400`, `401`, `403`, `404` |

---

## 5. Setup and Installation

### Prerequisites
- Node.js (v18+ recommended; verified on Node v24.15.0)
- MongoDB running locally on `mongodb://127.0.0.1:27017` or a MongoDB Atlas connection URI

### 1. Clone and Install Dependencies
```bash
git clone <your-repo-url>
cd InternTrack

cd server
npm install

cd ../client
npm install
```

### 2. Configure Environment Variables

Create `server/.env` from `server/.env.example`:
```bash
cp server/.env.example server/.env
```
Update `server/.env` with your local/Atlas MongoDB URI and a strong random `JWT_SECRET`:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/interntrack
JWT_SECRET=replace_with_a_long_random_secret_key
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

Create `client/.env` from `client/.env.example`:
```bash
cp client/.env.example client/.env
```
```env
VITE_API_URL=http://localhost:5000/api
```

---

## 6. How to Run and Test

### Start Backend Server
```bash
cd server
npm run dev
# Runs on http://localhost:5000
```

### Start Frontend App
```bash
cd client
npm run dev
# Runs on http://localhost:5173
```

### Run Automated API Tests
```bash
cd server
npm test
```

### Build Frontend for Production
```bash
cd client
npm run build
```

See [TESTING.md](./TESTING.md) for the full automated test breakdown, manual test checklist, bugs found and fixed, and known limitations.

---

## 7. Screenshots

*(Placeholders — add real screenshots after running locally)*

- **Login / Register View**: `![Login Screen](./docs/screenshots/login.png)`
- **Dashboard Overview & Reminders**: `![Dashboard Overview](./docs/screenshots/dashboard.png)`
- **Add / Edit Application Modal**: `![Application Modal](./docs/screenshots/modal.png)`
- **Mobile Responsive View**: `![Mobile View](./docs/screenshots/mobile.png)`

---

## 8. AI Development Experience with Code0

- **Overall Workflow:** Used Code0 as an AI-powered development assistant in VS Code to understand code, explore implementation approaches, debug issues, and improve different parts of the InternTrack project. Also used Antigravity during the development process for architecture, implementation, and debugging.

- **What Worked Well:** Code0 helped in understanding unfamiliar code, identifying potential bugs, suggesting improvements, and explaining backend and frontend logic. It was useful for working with React components, Express APIs, authentication, and database operations.

- **What Required Manual Review / Verification:** AI-generated suggestions were not accepted blindly. I manually reviewed the code, checked API responses, verified database operations, tested authentication and authorization, and ensured that frontend functionality worked correctly. Automated tests were also executed using Jest and Supertest.

- **Key Lessons Learned:**
  - AI tools can speed up development and reduce debugging time.
  - Understanding generated code is important before implementing it.
  - Manual testing and verification are necessary to ensure correctness.
  - Writing clear prompts helps obtain more relevant technical suggestions.
  - AI should support problem-solving rather than replace fundamental programming knowledge.

*Note: Antigravity was also used during development.*

---

## 9. Specific Tasks Done with Code0

### Task 1: Backend API Development
- **Task**: Worked on developing REST APIs for internship application management, including creating, updating, retrieving, and deleting application records.
- **How Code0 helped**: Assisted in understanding API implementation, reviewing controller logic, and identifying potential issues in request handling.
- **What I verified**: Tested API endpoints using valid and invalid inputs and checked appropriate HTTP status codes and responses.
- **Final outcome**: Implemented and verified functional CRUD APIs for managing internship applications.

### Task 2: User Authentication and Security
- **Task**: Implemented user registration, login, JWT authentication, and protected routes.
- **How Code0 helped**: Assisted in reviewing authentication logic, understanding JWT middleware, and identifying potential security issues.
- **What I verified**: Checked password hashing, token validation, unauthorized access, and user-specific data access.
- **Final outcome**: Established secure authentication and access control for individual users.

### Task 3: Dashboard and Application Management
- **Task**: Developed the React dashboard with application statistics, status tracking, search, filtering, and sorting functionality.
- **How Code0 helped**: Assisted in reviewing React components, understanding state management, and debugging frontend functionality.
- **What I verified**: Tested status updates, search results, filters, dashboard counts, and application data synchronization.
- **Final outcome**: Created an interactive dashboard for efficiently managing internship applications.

### Task 4: Input Validation and Error Handling
- **Task**: Implemented client-side and server-side validation with centralized API error handling.
- **How Code0 helped**: Assisted in reviewing validation conditions, identifying edge cases, and improving error-handling logic.
- **What I verified**: Tested invalid inputs, duplicate email registration, malformed IDs, missing fields, and unauthorized requests.
- **Final outcome**: Improved application reliability and ensured consistent error responses.

### Task 5: Automated Testing and Bug Fixing
- **Task**: Developed and executed automated backend tests using Jest, Supertest, and MongoDB Memory Server.
- **How Code0 helped**: Assisted in understanding test failures, debugging backend issues, and reviewing test scenarios.
- **What I verified**: Executed the automated test suites and verified 13 passing API tests across 2 test suites.
- **Final outcome**: Improved backend reliability and verified authentication, CRUD operations, user isolation, and dashboard statistics.

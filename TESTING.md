# InternTrack Testing & Quality Report

## 1. Automated API Tests (`Jest` + `Supertest` + `mongodb-memory-server`)

Location: `server/tests/`

Run command:
```bash
cd server
npm test
```

### Observed Test Results
- **Test Suites**: `2 passed, 2 total`
- **Tests**: `13 passed, 13 total`

| Suite | Test Case | Coverage | Status |
|---|---|---|---|
| `auth.test.js` | `GET /api/health` returns `200` and `database: 'connected'` + Helmet headers | Health & security headers | Pass |
| `auth.test.js` | `POST /api/auth/register` creates user, hashes password with bcrypt, hides `password`, returns JWT (`201`) | Registration & password security | Pass |
| `auth.test.js` | `POST /api/auth/register` rejects short name, bad email, short password (`400`) | Input validation | Pass |
| `auth.test.js` | `POST /api/auth/register` rejects duplicate email case-insensitively (`409`) | Duplicate email handling | Pass |
| `auth.test.js` | `POST /api/auth/login` succeeds (`200`) and rejects wrong password (`401`) | Authentication | Pass |
| `auth.test.js` | `GET /api/auth/me` handles valid (`200`), missing (`401`), invalid (`401`), and expired JWT (`401`) | JWT middleware & expiry | Pass |
| `auth.test.js` | `POST /api/auth/logout` requires auth (`401`) and returns `200` when authenticated | Logout route | Pass |
| `auth.test.js` | Unknown route returns `404` JSON error | 404 handler | Pass |
| `applications.test.js` | Rejects unauthenticated access to `/api/applications` and `/api/applications/stats` (`401`) | Route protection | Pass |
| `applications.test.js` | Rejects empty `company`/`role`, `javascript:` URLs, invalid `status`, and impossible dates like `2026-02-31` (`400`) | Create validation | Pass |
| `applications.test.js` | Full CRUD + blocks another user from reading, updating, or deleting (`403`), malformed ID (`400`), missing ID (`404`), empty update (`400`), `user` immutability | CRUD & record ownership | Pass |
| `applications.test.js` | User isolation, regex-safe search (`C++`), `status` filter, date sort, pagination metadata, invalid query rejection (`400`) | Search, filter, sort, pagination | Pass |
| `applications.test.js` | `GET /api/applications/stats` calculates `total`, all 6 `countsByStatus`, 7-day `upcomingDeadlines`, and `overdueFollowUps` (excluding `Offer`/`Rejected` and today's follow-up) | Dashboard statistics | Pass |

---

## 2. Manual End-to-End Test Checklist (Real Observed Results)

Environment: Local `mongod` (`127.0.0.1:27017`), Express API (`http://localhost:5000`), Vite React dev server (`http://localhost:5173`), tested in Chrome (isolated context, desktop + `375x812` mobile viewport).

| # | Scenario | Expected Result | Observed Result | Status |
|---|---|---|---|---|
| 1 | Visit `/` while logged out | Redirects to `/login` with zero JS errors | Redirected to `/login`; 0 JS errors | Pass |
| 2 | Submit invalid inputs on `/register` | Inline validation errors shown before submit | Displayed errors for name, email, password, confirm password | Pass |
| 3 | Register new user (`Riya Patel`) | Redirects to `/`, shows empty state and `0` counts | Redirected to `/`, showed `"No internship applications yet"` and all `0` counts | Pass |
| 4 | Click `Logout` | Redirects to `/login`, clears token | Redirected to `/login` | Pass |
| 5 | Login with wrong password | Returns `401` and shows error banner | Displayed `"Invalid email or password"` alert banner | Pass |
| 6 | Login with valid credentials | Returns `200`, redirects to `/` | Logged in and loaded dashboard | Pass |
| 7 | Submit empty `Add Application` modal | Shows required field errors | Displayed `"Company name is required"` and `"Role title is required"` | Pass |
| 8 | Add 2 applications (`Stripe` with deadline in +2 days & follow-up -2 days; `Vercel` Saved) | `201` created, success banner, list and stats refresh | Both created; `Total: 2`, `Saved: 1`, `Applied: 1` | Pass |
| 9 | Check Dashboard reminder panels | `Stripe` appears in both "Deadlines in Next 7 Days" and "Overdue Follow-ups" | Listed `Stripe` with `Dec 27, 2026 (In 2 days)` and `Dec 23, 2026 (2 days overdue)` | Pass |
| 10 | Quick status change (`Vercel` `Saved` → `Interview`) | `PUT` succeeds, card badge & status counts update | Badge changed to `Interview`; `Interview: 1`, `Saved: 0` | Pass |
| 11 | Search (`Stripe`), Filter (`Interview`), combined empty match, and `Reset` | Filters accurately, shows empty-filter state when 0 matches, `Reset` restores list | Verified matching results, `"No matching applications"` state, and full reset | Pass |
| 12 | Edit `Vercel` location (`Remote` → `Hybrid`) and reload page | Change persists after full page reload | Location remained `Hybrid` after reload | Pass |
| 13 | Delete `Vercel` via `Delete` → `Confirm` | Record removed and `Total` drops to `1` | Removed cleanly; `Total: 1`, `Applied: 1`, `Interview: 0` | Pass |
| 14 | Mobile responsiveness (`375x812`) & console/network check | Clean stacked layout, full-width filters, 2-col stats, zero 404/console errors | Verified clean layout with `favicon.svg` (`200 OK`) and 0 console errors | Pass |
| 15 | Final `Logout` | Calls `POST /api/auth/logout` (`200`) and redirects to `/login` | Redirected to `/login` cleanly | Pass |

---

## 3. Bugs Found & How They Were Fixed

1. **`express-rate-limit` default export deprecation warning**
   - **Symptom**: Starting Express logged `WRN_ERL_DEPRECATED_DEFAULT_EXPORT` in Node console.
   - **Fix**: Switched to named import `const { rateLimit } = require('express-rate-limit');` in `server/middleware/rateLimiter.js`.

2. **MongoDB Driver v7 dynamic `import('os')` failure inside Jest VM**
   - **Symptom**: Jest tests failed during `mongoose.connect()` with `MongooseServerSelectionError: Missing required sub-document 'driver' in the client metadata document`. Investigation showed `mongodb` driver v7 calls `await import('os')` in `resolveRuntimeAdapters`, which throws `ERR_VM_DYNAMIC_IMPORT_CALLBACK_MISSING_FLAG` inside Jest's default CommonJS VM context and causes `MongoClient` to swallow the error and send `{}` metadata.
   - **Fix**: Passed `{ runtimeAdapters: { os } }` to `mongoose.connect()` in `server/tests/setup.js` and set a `120000ms` timeout on `beforeAll` for initial `mongodb-memory-server` startup.

3. **Unnecessary search debounce reset in `DashboardPage.jsx`**
   - **Symptom**: The `300ms` debounce `useEffect` scheduled a state update even when `searchInput.trim()` already matched `debouncedSearch` (such as on initial mount or right after clicking Reset).
   - **Fix**: Added an early guard `if (trimmed === debouncedSearch) return undefined;` in `client/src/pages/DashboardPage.jsx`.

4. **Missing `/favicon.ico` 404 & mobile filter/stats grid alignment**
   - **Symptom**: Chrome logged two `404` requests for `/favicon.ico` on initial load, and at `375px` width the status/sort `<select>` boxes in `.filter-group` did not fill 100% width while the 7th stat card sat alone on a 2-column grid row.
   - **Fix**: Added `client/public/favicon.svg` + `<link rel="icon">` in `client/index.html`, set `.filter-group { width: 100%; }` under `@media (max-width: 640px)`, and set `.stat-card:first-child { grid-column: span 2; }` in `client/src/index.css`.

5. **Intermittent native exit `0xC0000409` with `jest --runInBand` on Node v24 Windows**
   - **Symptom**: Running multiple Jest suites sequentially in a single process via `jest --runInBand` intermittently exited with `-1073740791` (`0xC0000409`) when the second suite reloaded the native `bcrypt` addon across Jest VM contexts.
   - **Fix**: Updated `server/package.json` `"test"` script from `"jest --runInBand"` to `"jest"` so each suite runs in an isolated worker process with its own `MongoMemoryServer` instance (also reducing total test runtime to ~6–7s).

---

## 4. Known Limitations

1. **Stateless JWT Logout**: `POST /api/auth/logout` clears the token from browser `localStorage`; because JWTs are stateless, an existing token stays cryptographically valid until `JWT_EXPIRES_IN` expires unless a server-side token revocation list is added.
2. **UTC Day Boundaries for Deadlines & Follow-ups**: Date inputs (`YYYY-MM-DD`) and stats comparisons (`upcomingDeadlines` and `overdueFollowUps`) compare against UTC start-of-day (`00:00:00.000Z`) so values stay consistent across browsers and servers, meaning day rollover follows UTC rather than the user's local timezone around midnight.
3. **Null Dates Sort First in Ascending Order**: Sorting by `deadline` or `followUpDate` in ascending order uses standard MongoDB `.sort()`, which places applications with `null` dates ahead of applications with set dates.
4. **In-Memory Rate Limiter**: `express-rate-limit` uses default in-memory storage, suitable for a single server instance; multi-instance deployments would need a shared store such as Redis.
5. **Frontend Test Coverage**: Automated Jest + Supertest specs cover the backend API (`13` tests); frontend UI flows were verified via `vite build` and live end-to-end Chrome testing rather than component-level React Testing Library unit tests.

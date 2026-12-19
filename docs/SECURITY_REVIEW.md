# OpsPilot Security Review

This review documents the security controls implemented and audited across the OpsPilot Express API, Mongoose data layer, and React frontend.

## Controls Verified

| Area | Control | Implementation | Status |
|------|---------|----------------|--------|
| Password hashing | bcryptjs salted hashes (cost 12) | `server/models/User.js` pre-save hook; `select: false` on `password`; removed in `toJSON` | Verified |
| JWT verification | Signed with `process.env.JWT_SECRET` (no hardcoded fallback) | `server/config/env.js` validates presence at startup; `server/middleware/auth.js` verifies signature & expiry | Verified |
| Token storage | HttpOnly cookie (`opspilot_token`) | `SameSite=Lax` in dev, `SameSite=None` + `Secure` in production; `withCredentials: true` on Axios | Verified |
| Auth expiration | Handles `TokenExpiredError` explicitly | Returns HTTP 401 `TOKEN_EXPIRED`; frontend clears session state via Axios interceptor | Verified |
| Role-based access | `Admin`, `Engineer`, `Viewer` enforced server-side | `authorize(...)` middleware on all mutating routes; public `/register` rejects `Admin` role | Verified |
| Resource ownership | Engineers can edit/delete only their own services & runbooks | Checked in `service.controller.js` (`canModifyService`) and `runbook.controller.js` (`canModifyRunbook`) | Verified |
| Input validation | Zod schemas on body payloads + ObjectId checks | `server/validators/*.js`, `server/middleware/validate.js` | Verified |
| NoSQL injection protection | Recursive key sanitizer rejecting `$`, `.`, `__proto__`, `constructor`, `prototype` | `server/middleware/sanitize.js` applied globally to `/api`; regex search inputs escaped via `escapeRegex` | Verified |
| Rate limiting | Tiered rate limits (API, Auth, Event ingestion) | `server/middleware/rateLimit.js` (active outside `NODE_ENV=test`) | Verified |
| Security headers | Helmet HTTP headers | `server/app.js` | Verified |
| CORS policy | Explicit allowlist from `CLIENT_URL` with credentials | `server/app.js` | Verified |
| Error leakage | Stack traces & internal messages suppressed in production | `server/middleware/errorHandler.js` | Verified |
| Event ingestion safety | Authenticated session (Admin/Engineer) OR timing-safe `x-ingestion-key`; payload size & metadata cap | `crypto.timingSafeEqual` in `auth.js`; messages stored strictly as inert plain text (never executed) | Verified |
| Secrets hygiene | `.env` gitignored; `.env.example` contains placeholders only | Verified `.gitignore` and `server/.env.example` | Verified |

## Notes & Production Recommendations

1. **HTTPS & Cross-Origin Cookies**: In production (`NODE_ENV=production`), ensure both client and API are served over HTTPS so `Secure; SameSite=None` cookies are transmitted properly.
2. **CSRF Hardening**: If deploying API and frontend on separate registrable domains, pair `SameSite=None` cookies with an explicit CSRF double-submit token or serve both behind a single reverse proxy with `SameSite=Lax`.
3. **Seed Script Safety**: `server/utils/seed.js` requires passwords from environment variables and refuses to run when `NODE_ENV=production` unless `ALLOW_DEMO_SEED=true` is explicitly provided.
4. **External Dependency Advisories**: Run `npm audit` periodically before deploying to production and upgrade transitive dependencies as patches become available.

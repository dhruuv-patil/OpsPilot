# OpsPilot

**Your Cloud Operations Command Center.**

OpsPilot is a full-stack MERN cloud operations and DevOps management platform that helps engineering teams register applications, track simulated deployment records, coordinate incidents, investigate structured event logs, and maintain troubleshooting runbooks inside a single unified dashboard.

> **Important positioning:** OpsPilot is a real operational management application backed by Express, Mongoose, and MongoDB. It does **not** connect to live cloud infrastructure agents or execute real deployments/rollbacks. All telemetry series and deployment lifecycle operations are persisted workflow records and are explicitly labeled as **simulated demo data** inside the UI.

---

## Problem Statement

Development teams often scatter service ownership, release history, incident investigation notes, application logs, and troubleshooting checklists across disconnected tools. OpsPilot centralizes these operational workflows with role-based access control and an immutable audit trail.

---

## Features

- **Authentication & RBAC** — Registration, login, logout, HttpOnly JWT cookie sessions, bcryptjs password hashing, profile editing, password updates, duplicate email prevention, and three enforced roles (`Admin`, `Engineer`, `Viewer`).
- **Operations Overview Dashboard** — Persisted KPI strip (total, healthy, degraded, down services, active incidents, deployments), radial service reliability ring, attention-required incident feed, simulated CPU/Memory/Response Time/Availability charts (Recharts), recent deployments, and recent logs.
- **Service Catalog Management** — Full CRUD with ownership enforcement, environment scoping (`Development`, `Staging`, `Production`), health statuses (`Healthy`, `Degraded`, `Down`, `Unknown`), grid/table toggle, search/filters, and detail pages linking deployments, incidents, events, and runbooks.
- **Deployment Management (Simulated Lifecycle)** — Create deployment records, enforce valid state transitions (`Pending → Running → Successful / Failed`, `Successful → Rolled Back`), trigger simulated rollbacks that create audit-linked rollback records, and filter by service, environment, or status.
- **Incident Management** — Full triage workflow with severities (`Critical`, `High`, `Medium`, `Low`), guarded lifecycle transitions (`Open → Investigating → Identified → Resolved → Closed`), engineer assignment, investigation notes, resolution summaries, linked runbooks, duration/resolution time tracking, and lifecycle timelines.
- **Event Log Explorer & Secure Ingestion API** — Searchable log explorer with level filter pills (`INFO`, `WARN`, `ERROR`, `DEBUG`), origin filter (`ingested` vs `simulated-demo`), service/time-range filtering, pagination, expandable structured JSON metadata, and `POST /api/events/ingest` secured by either user session (`Admin`/`Engineer`) or timing-safe `x-ingestion-key`.
- **Runbooks** — Structured step-by-step troubleshooting documentation linked to services and incidents, with copyable reference commands, expected outcomes, categories, tags, and ownership-protected CRUD.
- **Audit Trail** — Immutable log recording authentication, service, deployment, incident, event-error, runbook, and telemetry generation actions.

---

## Screenshots

| Login | Overview Dashboard |
| :---: | :---: |
| ![OpsPilot Login](screenshots/login.png) | ![OpsPilot Overview Dashboard](screenshots/dashboard.png) |

| Service Catalog | Deployments (Simulated) |
| :---: | :---: |
| ![OpsPilot Services](screenshots/services.png) | ![OpsPilot Deployments](screenshots/deployments.png) |

| Incidents | Event Logs Explorer |
| :---: | :---: |
| ![OpsPilot Incidents](screenshots/incidents.png) | ![OpsPilot Logs](screenshots/events.png) |

| Runbooks |
| :---: |
| ![OpsPilot Runbooks](screenshots/runbooks.png) |

---

## Technology Stack

- **Frontend:** React 18, Vite 6, JavaScript, Tailwind CSS 3, React Router DOM 6, Axios, Recharts, Lucide React, React Hot Toast
- **Backend:** Node.js, Express 4, JavaScript (ESM), Mongoose 8
- **Database:** MongoDB (local MongoDB & MongoDB Atlas compatible)
- **Security:** `bcryptjs`, `jsonwebtoken`, `zod`, `helmet`, `express-rate-limit`, `cors`, `cookie-parser`, custom NoSQL key sanitizer
- **Testing & Quality:** Vitest, Supertest, React Testing Library, ESLint

---

## Architecture Diagram

```mermaid
flowchart LR
    Browser["React + Vite Client\n(Tailwind CSS, Recharts)"]
    Proxy["Vite Proxy / HTTPS Reverse Proxy"]
    API["Express REST API\n(Helmet, CORS, Rate Limit, Sanitize)"]
    Auth["JWT Cookie Auth & RBAC\n(Admin / Engineer / Viewer)"]
    Zod["Zod Request Validation"]
    Controllers["Domain Controllers\n(Services, Deployments, Incidents,\nEvents, Runbooks, Dashboard, Audit)"]
    DB[("MongoDB / Atlas\n(Mongoose Models + Indexes)")]
    ExtClient["External Log Source\n(x-ingestion-key)"]

    Browser -->|withCredentials: true| Proxy
    Proxy --> API
    ExtClient -->|POST /api/events/ingest| API
    API --> Auth --> Zod --> Controllers --> DB
```

---

## Folder Structure

```text
OpsPilot/
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/          # BrandMark, Button, StatusBadge, Modal, Pagination, etc.
│   │   │   ├── dashboard/       # KpiCard, MetricsCharts
│   │   │   ├── services/        # ServiceFormModal
│   │   │   ├── deployments/     # DeploymentFormModal
│   │   │   ├── incidents/       # IncidentFormModal
│   │   │   ├── events/          # IngestEventModal
│   │   │   └── runbooks/        # RunbookFormModal
│   │   ├── context/             # AuthContext, EnvironmentContext
│   │   ├── layouts/             # AppLayout (collapsible obsidian sidebar + header)
│   │   ├── pages/               # 13 routed application views
│   │   ├── services/            # Centralized Axios instance
│   │   ├── tests/               # Vitest + React Testing Library specs
│   │   ├── utils/               # Formatting & lifecycle maps
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── eslint.config.js
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── package.json
├── server/
│   ├── config/                  # env.js, db.js, constants.js
│   ├── controllers/             # Domain request handlers
│   ├── middleware/              # auth, validate, sanitize, rateLimit, errorHandler
│   ├── models/                  # 8 Mongoose models (7 core + MetricSnapshot)
│   ├── routes/                  # Modular Express routers
│   ├── services/                # telemetry.service.js
│   ├── utils/                   # AppError, asyncHandler, response, audit, seed
│   ├── validators/              # Zod schemas per module
│   ├── tests/                   # Supertest + Vitest integration tests
│   ├── app.js
│   ├── server.js
│   ├── .env.example
│   └── package.json
├── docs/
│   └── SECURITY_REVIEW.md
├── screenshots/
├── .gitignore
├── package.json
└── README.md
```

---

## Database Schema (MongoDB / Mongoose)

1. **User** — `name`, `email` (unique index), `password` (hashed, `select: false`), `role`, `title`, `team`, `lastLoginAt`
2. **Service** — `name`, `description`, `environment`, `owner` (`ref: User`, indexed), `status` (indexed), `endpoint`, `repositoryUrl`, `tags`, `isDemo` (`{ name, environment }` unique compound index)
3. **Deployment** — `serviceId` (`ref: Service`), `version`, `environment`, `status`, `triggeredBy` (`ref: User`), `startedAt`, `completedAt`, `releaseNotes`, `rollbackOf`, `isSimulated`, `statusHistory[]` (`{ serviceId, createdAt: -1 }` index)
4. **Incident** — `title`, `description`, `serviceId`, `environment`, `severity`, `status`, `assignedTo`, `createdBy`, `investigationNotes[]`, `timeline[]`, `resolution`, `linkedRunbooks[]`, `resolvedAt`, `closedAt`, virtuals `durationMs` / `resolutionTimeMs` (`{ status, severity }` index)
5. **Event** — `serviceId`, `level`, `message`, `source`, `timestamp`, `metadata`, `environment`, `dataSource` (`ingested` | `simulated-demo` | `system`), `ingestedBy` (`{ serviceId, timestamp: -1 }` & `{ level, timestamp: -1 }` indexes)
6. **Runbook** — `title`, `description`, `category`, `steps[]` (`order`, `title`, `instruction`, `command`, `expectedOutcome`), `serviceId`, `createdBy`, `tags`
7. **AuditLog** — `actor`, `actorName`, `actorRole`, `action`, `resourceType`, `resourceId`, `resourceName`, `environment`, `summary`, `metadata`, `ipAddress`
8. **MetricSnapshot** — Persisted simulated telemetry series (`timestamp`, `label`, `environment`, `cpuPercent`, `memoryPercent`, `responseTimeMs`, `availabilityPercent`, `isSimulated: true`, `dataSource: 'simulated-demo'`)

---

## API Documentation

| Group | Method | Endpoint | Access |
|-------|--------|----------|--------|
| Health | `GET` | `/api/health` | Public |
| Auth | `POST` | `/api/auth/register` | Public (rate-limited; `Engineer`/`Viewer` only) |
| Auth | `POST` | `/api/auth/login` | Public (rate-limited) |
| Auth | `POST` | `/api/auth/logout` | Authenticated |
| Auth | `GET` | `/api/auth/me` | Authenticated |
| Auth | `PATCH` | `/api/auth/profile` | Authenticated |
| Auth | `PATCH` | `/api/auth/password` | Authenticated |
| Auth | `GET` | `/api/auth/users` | Authenticated |
| Dashboard | `GET` | `/api/dashboard/overview` | Authenticated |
| Dashboard | `GET` | `/api/dashboard/metrics` | Authenticated |
| Dashboard | `POST` | `/api/dashboard/metrics/demo` | Admin, Engineer |
| Services | `GET` | `/api/services` | Authenticated |
| Services | `POST` | `/api/services` | Admin, Engineer |
| Services | `GET` | `/api/services/:id` | Authenticated |
| Services | `PUT` | `/api/services/:id` | Admin or Owner Engineer |
| Services | `DELETE` | `/api/services/:id` | Admin or Owner Engineer |
| Deployments | `GET` | `/api/deployments` | Authenticated |
| Deployments | `POST` | `/api/deployments` | Admin, Engineer |
| Deployments | `GET` | `/api/deployments/:id` | Authenticated |
| Deployments | `PATCH` | `/api/deployments/:id/status` | Admin, Engineer |
| Deployments | `POST` | `/api/deployments/:id/rollback` | Admin, Engineer |
| Incidents | `GET` | `/api/incidents` | Authenticated |
| Incidents | `POST` | `/api/incidents` | Admin, Engineer |
| Incidents | `GET` | `/api/incidents/:id` | Authenticated |
| Incidents | `PUT` | `/api/incidents/:id` | Admin, Engineer |
| Incidents | `PATCH` | `/api/incidents/:id/status` | Admin, Engineer |
| Incidents | `POST` | `/api/incidents/:id/notes` | Admin, Engineer |
| Events | `GET` | `/api/events` | Authenticated |
| Events | `POST` | `/api/events/ingest` | Admin/Engineer session OR `x-ingestion-key` |
| Events | `GET` | `/api/events/:id` | Authenticated |
| Runbooks | `GET` | `/api/runbooks` | Authenticated |
| Runbooks | `POST` | `/api/runbooks` | Admin, Engineer |
| Runbooks | `GET` | `/api/runbooks/:id` | Authenticated |
| Runbooks | `PUT` | `/api/runbooks/:id` | Admin or Creator Engineer |
| Runbooks | `DELETE` | `/api/runbooks/:id` | Admin or Creator Engineer |
| Audit | `GET` | `/api/audit-logs` | Admin, Engineer |

---

## Authentication & Security Measures

- **JWT via HttpOnly cookies**: Tokens are stored in `opspilot_token` (`HttpOnly`, `SameSite=Lax` in dev, `SameSite=None` + `Secure` in production). No tokens are stored in `localStorage`.
- **Password hashing**: `bcryptjs` (salt rounds 12); hashes are excluded from queries (`select: false`) and stripped in JSON serialization.
- **No hardcoded secrets**: Startup fails if `JWT_SECRET` or `MONGODB_URI` is missing.
- **Validation & sanitization**: Zod schemas validate every write payload; custom middleware rejects `$` operator keys, dotted keys, and prototype pollution properties.
- **Rate limiting & headers**: Helmet, explicit CORS allowlist, and tiered `express-rate-limit` limiters protect `/api`, `/api/auth`, and `/api/events/ingest`.
- **Passive log storage**: Ingested event messages are rendered strictly as text and are never executed or evaluated.

See [`docs/SECURITY_REVIEW.md`](docs/SECURITY_REVIEW.md) for the complete audit checklist.

---

## Installation & Local Setup

### Prerequisites
- Node.js 18+ (verified on v22.23.2)
- Local MongoDB 6+/8+ or a MongoDB Atlas connection string

### 1. Install dependencies
```bash
npm run install:all
```

### 2. Configure environment variables
```bash
cp server/.env.example server/.env
```
Edit `server/.env` and set strong random values for `JWT_SECRET`, your `MONGODB_URI`, optional `EVENT_INGEST_KEY`, and local-only `SEED_*_PASSWORD` values.

> Default backend port is `5001` (avoids macOS Control Center conflict on port `5000`). The Vite dev server runs on `http://localhost:5173` and proxies `/api` to `http://127.0.0.1:5001`.

### 3. Seed demo data (optional, local only)
```bash
npm run seed
```
Creates 3 demo users (`Admin`, `Engineer`, `Viewer`) using your `server/.env` credentials plus:
- 5 services
- 10 simulated deployments (including a rollback record)
- 6 incidents
- 30 simulated demo events
- 5 runbooks
- 72 simulated metric snapshots (24h × 3 environments)

The seed script is idempotent and refuses to run in production without explicit `ALLOW_DEMO_SEED=true`.

### 4. Start development servers
```bash
npm run dev
```

---

## Testing & Verification Commands

```bash
# Run all tests (server + client)
npm test

# Individual suites
npm run test:server   # Vitest + Supertest against real MongoDB
npm run test:client   # Vitest + React Testing Library + jsdom

# Lint both packages
npm run lint

# Build production frontend bundle
npm run build
```

---

## Deployment Instructions

1. **Database**: Provision a MongoDB Atlas cluster and copy its connection URI.
2. **Backend (Render / Railway / Fly.io)**: Deploy `server/` with `NODE_ENV=production`, `PORT`, `MONGODB_URI`, `JWT_SECRET` (≥ 24 chars), `CLIENT_URL` (your deployed frontend origin), and optional `EVENT_INGEST_KEY`. Start command: `npm start`.
3. **Frontend (Vercel / Netlify)**: Deploy `client/` with build command `npm run build`, output directory `dist`, and `VITE_API_URL=https://<your-api-domain>/api`. Ensure both origins use HTTPS so `Secure; SameSite=None` cookies work properly (or proxy `/api` from the same domain).

---

## AI Development Experience – Code0

> *Reserved for real, user-verified Code0 VS Code extension sessions only. The prompts below are **suggested ideas to run in Code0**—replace each row with the actual prompt, Code0 suggestion, verification result, and outcome after running the session.*

| # | Development Activity | Actual Code0 Prompt | Code Changes Suggested | Independent Verification | Final Outcome |
|---|----------------------|---------------------|------------------------|--------------------------|---------------|
| 1 | Architecture understanding | *(Idea — run in Code0: "Explain the request lifecycle in `server/app.js` from incoming request through sanitization, rate limiting, auth middleware, Zod validation, controller, and error handler. Note any gaps.")* | *(Pending)* | *(Pending)* | *(Pending)* |
| 2 | API development | *(Idea — run in Code0: "Review `server/controllers/incident.controller.js` and `server/routes/incident.routes.js`. Suggest a clean improvement for filtering incidents by `assignedTo` with validation.")* | *(Pending)* | *(Pending)* | *(Pending)* |
| 3 | Frontend component development | *(Idea — run in Code0: "Inspect `client/src/pages/ServicesPage.jsx` and suggest a reusable reset-filters control when search or status filters return zero results.")* | *(Pending)* | *(Pending)* | *(Pending)* |
| 4 | Database integration debugging | *(Idea — run in Code0: "Review all Mongoose indexes in `server/models/` and check if queries in `server/controllers/dashboard.controller.js` or `server/controllers/event.controller.js` need compound index adjustments.")* | *(Pending)* | *(Pending)* | *(Pending)* |
| 5 | Testing and refactoring | *(Idea — run in Code0: "Look at `server/tests/api.test.js` and suggest one missing edge-case test for deployment rollback permissions or event ingestion payload validation.")* | *(Pending)* | *(Pending)* | *(Pending)* |

---

## Known Limitations

- Telemetry charts (CPU, memory, response time, availability) visualize **simulated demo snapshots** stored in MongoDB rather than live cloud/Kubernetes collectors.
- Deployment creation, state transitions, and rollbacks record workflow state and audit events only; they do not trigger real CI/CD pipelines or infrastructure changes.
- Runbook CLI commands are reference documentation strings only and are never executed by OpsPilot.
- `server/utils/seed.js` requires explicit env-provided passwords for local demo setup and has no public admin signup endpoint.
- Production cross-domain cookie setups should add explicit CSRF double-submit tokens or sit behind a single-origin reverse proxy.

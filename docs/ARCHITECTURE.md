# AlertDesk Architecture
 
Deep reference for AlertDesk. For setup and usage, see the [README](../README.md).
 
## 1. System Overview
 
```
+-------------------+  HTTPS/JSON   +-------------------+   Mongoose   +-------------------+
|  React SPA        | ------------> |  Express API      | -----------> |  MongoDB Atlas    |
|  (Vercel)         | <------------ |  (Render)         | <----------- |  (M0 cluster)     |
+-------------------+  Bearer JWT   +-------------------+              +-------------------+
```
 
- **Client:** React single-page app that handles login, the alert board, alert detail and the dashboard. It talks to the API through axios.
- **Server:** Express REST API that handles auth (JWT), validation, the status state machine, SLA logic and the audit timeline.
- **Database:** MongoDB Atlas stores two collections, `users` and `alerts`. Timeline entries are embedded in each alert.
 
## 2. Data Model
 
**User**
 
| Field | Type | Notes |
|-------|------|-------|
| `_id` | ObjectId | Auto-generated |
| `name` | String | Required |
| `email` | String | Required, unique |
| `passwordHash` | String | Required, bcrypt hash, never returned in responses |
| `createdAt` | Date | Default: now |
 
**Alert**
 
| Field | Type | Notes |
|-------|------|-------|
| `_id` | ObjectId | Auto-generated |
| `title` | String | Required, trimmed, 3-120 characters |
| `description` | String | Required, trimmed, max 2000 characters |
| `service` | String | Required, trimmed, stored lowercase |
| `severity` | String | Required, enum: `critical`, `high`, `medium`, `low` |
| `status` | String | Enum: `open`, `investigating`, `resolved`. Default: `open` |
| `assignedTo` | ObjectId (User) \| null | Default: `null` |
| `createdBy` | ObjectId (User) | Required, set from the JWT |
| `createdAt` / `updatedAt` | Date | Managed by Mongoose timestamps |
| `dueAt` | Date | Required, SLA deadline, computed once at creation |
| `resolvedAt` | Date \| null | Default: `null`, set on resolve, cleared on reopen |
| `timeline` | [Timeline entry] | Embedded array, append-only |
 
**Timeline entry (subdocument)**
 
| Field | Type | Notes |
|-------|------|-------|
| `action` | String | Required, enum: `created`, `status_changed`, `assigned`, `commented` |
| `from` | String | Previous value: a status, or an assignee name for assignments |
| `to` | String | New value: a status, or an assignee name for assignments |
| `by` | ObjectId (User) | Required, who did it, populated on responses |
| `at` | Date | Default: now |
| `note` | String | Comment text, max 500 characters |
 
Timeline entries have no `_id` of their own.
 
**Index:** `{ status: 1, severity: 1, service: 1 }` supports the board filters.
 
**Why the timeline is embedded:**
- It is always read together with its alert.
- No query ever needs timeline entries across alerts.
- Appending with `$push` is a single atomic update on one document.
 
## 3. Status State Machine
 
```
open <------------------> investigating
 |                              |
 +-----------> resolved <-------+
                  |
                  +--> open   (reopen)
 
Blocked: resolved -> investigating (reopen first)
```
 
| From | Allowed to |
|------|-----------|
| `open` | `investigating`, `resolved` |
| `investigating` | `resolved`, `open` |
| `resolved` | `open` |
 
**Disallowed:** `resolved → investigating`. The alert must be reopened first.
 
The rules are enforced in `server/src/utils/stateMachine.js` by `assertTransition`. An invalid transition returns **400** with code `INVALID_TRANSITION`.
 
## 4. SLA Rules
 
| Severity | SLA |
|----------|-----|
| `critical` | 2 hours |
| `high` | 8 hours |
| `medium` | 24 hours |
| `low` | 72 hours |
 
- `dueAt` is set once at creation by `computeDueAt(severity)` in the create route. A pre-validate hook on the model is a fallback if it is missing. It is never recalculated.
- **Overdue** means `status != resolved` AND `dueAt < now`.
- Overdue is computed **on read**: by the frontend `SlaTimer` and by the backend `GET /api/stats`. There is no cron job.
- `SLA_HOURS`, `computeDueAt` and `isOverdue` live in `server/src/utils/sla.js`.
 
## 5. Request Flow
 
```
Browser
  |  axios attaches Authorization: Bearer <JWT>
  v
Express route
  |
  v
auth middleware ------------- invalid/missing token --> 401 UNAUTHORIZED
  |
  v
express-validator ----------- bad input --------------> 400 VALIDATION_ERROR
  |
  v
Mongoose model -------------- schema error ----------> 400 VALIDATION_ERROR
  |                           duplicate key ---------> 409 DUPLICATE_KEY / EMAIL_TAKEN
  v
MongoDB
  |
  v
Response JSON
 
Any thrown error --> errorHandler --> { error: { message, code } }
```
 
## 6. API Endpoints
 
| Method | Path | Auth | Body | Success | Error codes |
|--------|------|------|------|---------|-------------|
| POST | `/api/auth/register` | No | `name, email, password` | 201 | `VALIDATION_ERROR`, `EMAIL_TAKEN` |
| POST | `/api/auth/login` | No | `email, password` | 200 | `VALIDATION_ERROR`, `INVALID_CREDENTIALS` |
| GET | `/api/auth/me` | Yes | none | 200 | `UNAUTHORIZED` |
| POST | `/api/alerts` | Yes | `title, description, service, severity` | 201 | `VALIDATION_ERROR`, `UNAUTHORIZED` |
| GET | `/api/alerts` | Yes | query: `status, severity, service, assignedTo` | 200 | `VALIDATION_ERROR`, `UNAUTHORIZED` |
| GET | `/api/alerts/:id` | Yes | none | 200 | `VALIDATION_ERROR`, `NOT_FOUND`, `UNAUTHORIZED` |
| PATCH | `/api/alerts/:id/status` | Yes | `status` | 200 | `VALIDATION_ERROR`, `INVALID_TRANSITION`, `NOT_FOUND`, `UNAUTHORIZED` |
| PATCH | `/api/alerts/:id/assign` | Yes | `assignedTo` (user id or null) | 200 | `VALIDATION_ERROR`, `NOT_FOUND`, `UNAUTHORIZED` |
| POST | `/api/alerts/:id/comments` | Yes | `note` | 201 | `VALIDATION_ERROR`, `NOT_FOUND`, `UNAUTHORIZED` |
| GET | `/api/alerts/:id/timeline` | Yes | none | 200 | `VALIDATION_ERROR`, `NOT_FOUND`, `UNAUTHORIZED` |
| GET | `/api/users` | Yes | none | 200 | `UNAUTHORIZED` |
| GET | `/api/stats` | Yes | none | 200 | `UNAUTHORIZED` |
| GET | `/api/health` | No | none | 200 | none |
 
Any endpoint can also return `INVALID_JSON` (malformed body) or `INTERNAL_ERROR` (unexpected failure). In the assign endpoint, `NOT_FOUND` covers both a missing alert and a missing assignee user.
 
**Response shapes (key ones)**
- `POST /api/auth/login` returns `{ token, user: { id, name, email } }`.
- `GET /api/alerts` returns `{ alerts: [Alert] }`. `assignedTo`, `createdBy` and `timeline[].by` are populated as `{ _id, name, email }`.
- `POST /api/alerts`, `GET /api/alerts/:id`, and the status, assign and comment endpoints return `{ alert }`.
- `GET /api/alerts/:id/timeline` returns `{ timeline }`.
- `GET /api/stats` returns `{ byStatus: { open, investigating, resolved }, bySeverity: { critical, high, medium, low }, overdue, total }`.
 
## 7. Error Format
 
Every error response uses one shape:
 
```json
{ "error": { "message": "Human-readable message", "code": "ERROR_CODE" } }
```
 
| Code | HTTP | Meaning |
|------|------|---------|
| `VALIDATION_ERROR` | 400 | Request body, query or id failed validation |
| `INVALID_TRANSITION` | 400 | Status change not allowed by the state machine |
| `INVALID_JSON` | 400 | Request body is not valid JSON |
| `UNAUTHORIZED` | 401 | Missing, invalid or expired token |
| `INVALID_CREDENTIALS` | 401 | Wrong email or password |
| `NOT_FOUND` | 404 | Resource does not exist |
| `EMAIL_TAKEN` | 409 | Registration with an existing email |
| `DUPLICATE_KEY` | 409 | Any other unique-index violation |
| `INTERNAL_ERROR` | 500 | Unexpected server error |
 
The central `errorHandler` maps Mongoose validation errors to 400, duplicate-key errors to 409, and everything else to 500. It never leaks stack traces to the client.
 
## 8. Frontend Architecture
 
```
client/src/
├── api/
│   └── axios.js            # instance, JWT interceptor, 401 -> login
├── context/
│   └── AuthContext.jsx     # the only global state
├── components/
│   ├── ProtectedRoute.jsx
│   ├── AlertTable.jsx
│   ├── FilterBar.jsx
│   ├── SeverityBadge.jsx
│   ├── StatusBadge.jsx
│   ├── SlaTimer.jsx
│   ├── CreateAlertForm.jsx
│   ├── Timeline.jsx
│   ├── AlertInfo.jsx
│   ├── StatusControl.jsx
│   ├── AssignControl.jsx
│   └── CommentForm.jsx
├── pages/
│   ├── Login.jsx
│   ├── Register.jsx
│   ├── Board.jsx
│   ├── AlertDetail.jsx
│   └── Dashboard.jsx
├── App.jsx                 # routes
└── main.jsx
```
 
- Only auth is global (React Context). Alert data is fetched per page, with no Redux.
- The axios interceptor attaches the JWT to every request, and a 401 redirects to login.
- Filter inputs are debounced by 300ms before calling the API.
- `SlaTimer` re-renders every 30 seconds to keep countdowns current.
- Every data-fetching page has loading and empty states.
 
## 9. Design Decisions
 
1. **Timeline embedded in Alert.** It is always read with the alert, never queried across alerts, and `$push` keeps appends atomic.
2. **State machine as a pure util.** `assertTransition` has no database or HTTP dependency, so it is easy to read, test and explain.
3. **`dueAt` computed once at creation.** The deadline is stable and auditable, and overdue is derived on read, so no cron job is needed.
4. **Timeline stores the assignee name in `to`/`from`.** This is an audit snapshot that stays correct even if a user is later renamed. `by` is populated on all responses.
5. **No version pinning, CommonJS backend.** The docs do not pin versions, and the backend uses `require`/`module.exports` for simplicity.
6. **No Redux, no TypeScript, no component library.** V1 stays small, and every line stays explainable.
 
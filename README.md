# AlertDesk
 
**One board for every incident: owner, status, SLA deadline and a full audit trail.**
 
A lightweight incident and alert tracking board built with the MERN stack.
 
## 1. Project Name and Description
 
**AlertDesk** is a single place for a team to record a cloud service failure, assign an owner, track progress, and see which issues are overdue.
 
Team members create alerts, move them through a status workflow, assign owners, and watch SLA deadlines on a color-coded board. Every change is written to a timeline, so there is a complete audit trail of who did what and when.
 
Built as the technical assessment for the Software Developer Intern role at Frigga Cloud.
 
### Problem Statement
 
When a cloud service fails, the details of the problem are often scattered across chat messages, memory and ad-hoc notes. Teams lose track of who owns an issue, what has already been tried, and which issues have gone past their deadline.
 
AlertDesk answers three questions in one place: who owns this alert, what is its current status, and is it overdue?
 
## 2. Features and Functionality
 
- **Auth:** register and login with JWT (7-day expiry).
- **Create alerts** with title, description, service and severity.
- **Board:** list alerts and filter by status, severity and service.
- **Alert detail** view with full information.
- **Status workflow:** `open → investigating → resolved`, plus reopen. Invalid transitions are rejected.
- **Assignment:** assign an alert to any registered user.
- **Comments:** add notes that are appended to the timeline.
- **Timeline audit trail:** who did what, and when.
- **SLA deadlines:** `dueAt` is set at creation (critical 2h, high 8h, medium 24h, low 72h) and shown as a color-coded countdown.
- **Dashboard:** counts by status, overdue count, critical count, with click-through to the filtered board.
 
### Core Workflow
 
```
 Register / Login
        |
        v
  Create alert  ---- dueAt set from severity SLA
        |
        v
     [ open ] ----------------> [ investigating ]
        |   <---------------------      |
        |                               |
        +--------------+----------------+
                       v
                 [ resolved ] ---- reopen ----> [ open ]
 
 At any stage: assign an owner, add a comment.
 Every action is appended to the alert timeline.
```
 
**User workflows**
1. Register, log in, land on the Board.
2. Create an alert, which appears on the board with its SLA timer.
3. Open an alert, change its status, assign it, add a comment.
4. Open the Dashboard to see the counts and click through to a filtered board.
 
## 3. Technologies Used
 
| Layer | Technologies |
|-------|--------------|
| Frontend | React, Vite, React Router, Axios, Tailwind CSS, dayjs |
| Backend | Node.js, Express, Mongoose, express-validator, jsonwebtoken, bcryptjs, dotenv, cors |
| Database | MongoDB Atlas |
| Deployment | Vercel (frontend), Render (backend) |
| Dev tooling | nodemon, Code0 VS Code extension |
 
Backend uses CommonJS. State management is React Context for auth only.
 
## 4. Application Architecture
 
```
+-------------------+  HTTPS/JSON   +-------------------+   Mongoose   +-------------------+
|  React SPA        | ------------> |  Express API      | -----------> |  MongoDB Atlas    |
|  (Vercel)         | <------------ |  (Render)         | <----------- |                   |
+-------------------+  Bearer JWT   +-------------------+              +-------------------+
```
 
```
AlertDesk/
├── client/src/
│   ├── api/            # axios instance + interceptors
│   ├── context/        # AuthContext (only global state)
│   ├── components/     # board, detail and shared UI pieces
│   ├── pages/          # Login, Register, Board, AlertDetail, Dashboard
│   ├── App.jsx
│   └── main.jsx
├── server/src/
│   ├── config/         # database connection
│   ├── models/         # User, Alert
│   ├── routes/         # auth, alerts, users, stats
│   ├── middleware/     # auth, errorHandler
│   ├── utils/          # stateMachine.js, sla.js
│   ├── app.js
│   └── server.js
└── docs/
    ├── ARCHITECTURE.md
    ├── CODE0_USAGE.md
    └── img/            # Code0 Chat screenshots
```
 
Routes handle HTTP, models handle data, and utils hold the business logic (state machine and SLA).
 
**Deep dive:** see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the data model, status state machine, SLA rules, request flow, full API table, error format and design decisions.
 
## 5. Setup and Installation
 
**Prerequisites:** Node.js (LTS), npm, a MongoDB Atlas cluster (free tier is enough), and Git.
 
```bash
git clone https://github.com/pranavmaske03/AlertDesk.git
cd AlertDesk
```
 
**Backend**
 
```bash
cd server
npm install
cp .env.example .env
```
 
Open `server/.env` and fill in your own values:
 
```
PORT=5000
MONGODB_URI=<your Atlas connection string>
JWT_SECRET=<a long random string>
CLIENT_URL=http://localhost:5173
```
 
**Frontend**
 
```bash
cd client
npm install
cp .env.example .env
```
 
Open `client/.env` and set the API address:
 
```
VITE_API_URL=http://localhost:5000/api
```
 
> The real `.env` files are never committed. Only the `.env.example` templates are.
 
## 6. Running the Application
 
Start the backend and frontend in two terminals.
 
```bash
# Terminal 1: API
cd server
npm run dev
```
 
```bash
# Terminal 2: client
cd client
npm run dev
```
 
- Client: http://localhost:5173
- API health check: http://localhost:5000/api/health
 
**Manual test checklist**
 
- [x] Register a user, then log in
- [x] Register with a duplicate email is rejected
- [x] Login with a wrong password is rejected
- [x] Create an alert for each severity and check its SLA deadline
- [x] Filter the board by status, severity and service
- [x] Change status along every allowed transition
- [x] Try `resolved → investigating` and confirm it is rejected
- [x] Assign an alert and confirm the timeline records it
- [x] Add a comment and confirm it appears in the timeline
- [x] Open the Dashboard and click through to a filtered board
- [x] Call a protected endpoint without a token and confirm 401
 
## 8. AI Development Experience (Code0)
 
I used Code0 Chat to ask questions about the indexed repository: which files depend on the Alert model, whether the alert routes and model had bugs, and whether error handling was consistent across all routes. Code0 only read files. I wrote and changed all code myself.
 
For every answer I opened the relevant files and checked the claim before acting on it. Some findings turned out to be false positives or unreachable cases, and one real inconsistency led to a small fix.
 
Full record with prompts, findings, verification and screenshots: [docs/CODE0_USAGE.md](docs/CODE0_USAGE.md)
 
## 9. Code0 Tasks
 
| # | Task | Details |
|---|------|---------|
| 1 | Alert model dependency scope | [Activity 1](docs/CODE0_USAGE.md#activity-1-alert-model-dependency-scope) |
| 2 | Bug review of alert routes and model | [Activity 2](docs/CODE0_USAGE.md#activity-2-bug-review-of-the-alert-routes-and-model) |
| 3 | Error handling consistency review | [Activity 3](docs/CODE0_USAGE.md#activity-3-error-handling-consistency-review) |
 
---
 
## Known Limitations
 
**Out of scope for V1** (skipped to stay within the assessment timeline):
 
| Not included | Reason |
|--------------|--------|
| Pagination | Alert volume is small for a demo; the board loads all matching alerts. |
| Real-time updates (WebSocket/SSE) | Users refresh to see changes; live push adds infrastructure beyond V1. |
| File attachments | Not needed for the core incident workflow. |
| Email notifications | Needs an external mail service and is outside V1 scope. |
| Roles and permissions | Every authenticated user can change any alert, which keeps V1 simple. |
| Refresh tokens | A single 7-day JWT keeps auth simple and easy to explain. |
| Rate limiting | Deferred to keep the API surface small for V1. |
| TypeScript | JavaScript keeps the stack lightweight for a 2-3 day build. |
 
**Design limitations**
 
- SLA hours are fixed per severity in the backend and cannot be configured from the UI.
- Overdue is computed when data is read, so nothing is pushed to users when an alert becomes overdue.
- The public demo database should only contain disposable, non-sensitive data.
 
## Git Workflow
 
GitHub Flow with feature branches (`feat/`, `fix/`, `docs/`), Conventional Commit messages, and merges to `main` through pull requests.
 
# Code0 Usage
 
How Code0 was used while building AlertDesk, what I verified myself, and what changed as a result. Back to the [README](../README.md).
 
## Overview
 
Code0 is the Frigga Cloud AI assistant for VS Code. In this project I used **Code0 Chat only**: I asked questions about the indexed repository, and Code0 answered by searching and reading files. The Graph, Functions and Git Tree panels were not available, so they were not used.
 
- Code0 only read files in these activities. I made every code change myself.
- I never accepted a finding without opening the file and checking it.
- Code0 Chat lets you choose the underlying model. When the selected model was busy, the chat switched to a fallback automatically, so the model differs per activity (noted below).
- Only Activity 1 has screenshots. Activities 2 and 3 are written from the actual chat sessions, without screenshots.
 
## Summary
 
| # | Capability | What I verified | Outcome |
|---|------------|-----------------|---------|
| 1 | Codebase Q&A: which files depend on the Alert model | Imports in `sla.js`, `stateMachine.js`, `alerts.js`, `stats.js` | Schema change impact limited to 3 files |
| 2 | Bug review of the alert routes and model | Each of 6 reported findings checked against the code | 1 real inconsistency fixed, 5 not bugs or unreachable |
| 3 | Error handling review across all routes | Every route file and `errorHandler.js` | Unified format confirmed, same inconsistency as Activity 2 |
 
## Activity 1: Alert model dependency scope
 
**Model:** NVIDIA Nemotron 3.5 Lightning
 
**Prompt**
 
> Which files in this repo import or reference the Alert model? And which files in server/src/utils don't depend on Alert at all?
 
**What Code0 did and answered**
 
Code0 searched the repo for `Alert` (its first search call failed with an input validation error, and it retried with a different call), listed `server/src/utils`, then read the server files one by one. Its answer:
 
- `models/Alert.js` defines the model.
- `routes/alerts.js` and `routes/stats.js` use it directly (`create`, `find`, `findById`, `aggregate`, and the schema enum values).
- `utils/sla.js` and `utils/stateMachine.js` do not import it. They work on plain status and severity values.
- `app.js` reaches Alert only indirectly through the route files.
 
**What I verified**
 
- Opened `sla.js` and `stateMachine.js` and confirmed neither has a `require` of the Alert model.
- Confirmed `routes/alerts.js` imports `../models/Alert`, and confirmed the same in `routes/stats.js`.
- The first search also returned many matches in `README.md` and `client/src`. Those are the word "alert" used as variable names and text in the UI, not imports of the model, so they are not dependencies.
 
**Outcome**
 
A change to the Alert schema only affects `models/Alert.js`, `routes/alerts.js` and `routes/stats.js`. The state machine and SLA logic are pure functions and can change independently.
 
**Screenshots**
 
![Code0 Chat: question and file search](img/code0-chat-1.png)
 
![Code0 Chat: final answer](img/code0-chat-2.png)
 
## Activity 2: Bug review of the alert routes and model
 
**Model:** Prime Intellect INTELLECT-4
 
**Prompt**
 
> Review server/src/routes/alerts.js and server/src/models/Alert.js for potential bugs: validation gaps, inconsistent error handling, timeline ordering, and status transition edge cases. List concrete issues with file and line.
 
**What Code0 found, and my check of each**
 
| # | Code0 finding | My check | Verdict |
|---|---------------|----------|---------|
| 1 | The `pre("validate")` hook only sets `dueAt` for a known severity, so an unknown severity would fail the `required` check | Real in theory, but an unknown severity is already rejected by the schema enum and by `isIn` in the route, and the route sets `dueAt` itself | Not reachable, no change |
| 2 | `INVALID_TRANSITION` differs from the `NOT_FOUND` code, so codes are inconsistent | Different errors should have different codes | False positive |
| 3 | The assign route returns `USER_NOT_FOUND`, while every other 404 uses `NOT_FOUND` | Confirmed in `routes/alerts.js`. It is the only 404 with a different code, and it is missing from the documented error list | **Real, minor** |
| 4 | The `service` filter has no whitelist of values | `service` is a free-text field by design, so any value is valid | Not a bug |
| 5 | If a previously assigned user no longer exists, the timeline `from` is `null` | Users cannot be deleted in V1 because there is no delete endpoint | Unreachable |
| 6 | The timeline GET has no explicit sort, so order may be ambiguous | Entries are only ever appended, so array order is chronological | False positive |
 
Code0 also confirmed that `open → resolved` is allowed by the state machine, which matches `ALLOWED_TRANSITIONS`.
 
**Outcome**
 
One real issue: finding 3. I changed the assign route to return `NOT_FOUND`, so the 404 codes are consistent and match the documented list. The other five were checked and left unchanged, with the reasons above. Fix commit: [`fix(alerts): use NOT_FOUND code for missing assignee`](https://github.com/pranavmaske03/AlertDesk/commit/fc5f42c372ad7eee31c39396dfa845f1dbae0573) (`fc5f42c`).
 
## Activity 3: Error handling consistency review
 
**Model:** NVIDIA Nemotron 3.5 Super VL
 
**Prompt**
 
> Review error handling in server/src/routes/. Does every route return errors in the { error: { message, code } } format? Is any route missing try/catch or returning a different shape? List the error codes you find.
 
**What Code0 answered**
 
Code0 read `auth.js`, `alerts.js`, `stats.js`, `users.js` and `middleware/errorHandler.js`. It reported that:
 
- Every route returns errors in `{ error: { message, code } }`.
- Every async handler has a `try/catch` that passes unexpected errors to `next(err)`.
- The global `errorHandler` maps Mongoose validation errors to `VALIDATION_ERROR` (400), duplicate keys to `DUPLICATE_KEY` (409), invalid JSON to `INVALID_JSON` (400) and anything else to `INTERNAL_ERROR` (500).
- Its code list matched the project's codes, plus one odd one: `USER_NOT_FOUND` in the assign route.
 
**What I verified**
 
- Opened each route file and checked every handler for `try/catch` and for the error response shape. No handler returns a bare `{ message }`.
- Checked `errorHandler.js` and confirmed the four mappings and that stack traces are not sent to the client.
- Confirmed `validate()` is synchronous, so it does not need a `try/catch`.
- `INVALID_TRANSITION` is returned inside the status route rather than by `errorHandler`, which is correct because it comes from a caught state-machine error.
 
**Outcome**
 
Consistency confirmed: one error format and one `try/catch` pattern across all routes. The only inconsistency was `USER_NOT_FOUND`, the same issue as Activity 2, now fixed.
 
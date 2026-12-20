# HIREVIA

HIREVIA is a personal job-search workspace for keeping applications, interviews, follow-ups, and role-specific documents together. It helps job seekers see what is moving, what is coming up, and which next action needs attention.

**Live application:** [hirevia.devs.surf](https://hirevia.devs.surf/) · [Render URL](https://hirevia-gdfc.onrender.com/)

## Features

- Create an account, verify email, sign in with Google, recover access, and optionally enable two-factor authentication.
- Track job applications from Saved through Applied, Interview, Offer, or Rejected, in a list or pipeline view.
- Search, filter, sort, bulk-update, import, and export application records.
- Record interviews and follow-ups, use calendar reminders, and export calendar events.
- Review application status, weekly activity, and a personal weekly goal in Analytics.
- Save role-specific resumes and other documents as editable text or original files.
- Compare listed skills with skills from a saved job description.
- Review active sessions and sign out selected devices.

## Technology

- **MongoDB** with Mongoose
- **Express.js** and **Node.js** API
- **React** frontend, built with Vite
- JavaScript and CSS

## Architecture

```mermaid
flowchart LR
  Browser[React + Vite client] -->|/api requests| Express[Express API]
  Express --> Auth[Authentication and security middleware]
  Express --> Routes[Auth, applications, resumes, and session routes]
  Routes --> Models[Mongoose models]
  Models --> MongoDB[(MongoDB)]
```

The client is in `client/`. The API, route handlers, middleware, services, Mongoose models, and server tests are in `server/`. In development, Vite proxies `/api` to the server on port `5017`.

## Requirements

- Node.js 20.19+ or 22.12+
- npm
- A reachable MongoDB instance
- An email provider configuration for account verification and password recovery

## Local setup

1. Install dependencies:

   ```powershell
   npm install --prefix server
   npm install --prefix client
   ```

2. Create the server environment file:

   ```powershell
   Copy-Item server/.env.example server/.env
   ```

3. Set `MONGODB_URI` to your MongoDB connection string and replace `JWT_SECRET` with a private random secret of at least 32 characters. The file is ignored by Git; never commit real credentials.

4. Configure email delivery if you want to test registration and password recovery. Choose one provider in `server/.env`:

   - Brevo: `MAIL_PROVIDER=brevo`, `BREVO_API_KEY`, and `MAIL_FROM`
   - Resend: `MAIL_PROVIDER=resend`, `RESEND_API_KEY`, and `MAIL_FROM`
   - SMTP: `MAIL_PROVIDER=smtp`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `MAIL_FROM`

   Set `APP_URL=http://localhost:5173` for local verification and reset links. See [email setup](server/EMAIL_VERIFICATION_SETUP.md) for provider details.

5. Start the API and client in separate PowerShell windows:

   **API**

   ```powershell
   cd server
   npm run dev
   ```

   **Client**

   ```powershell
   cd client
   npm run dev
   ```

6. Open the local URL shown by Vite, normally `http://localhost:5173`.

Google sign-in is optional. To configure it, follow [Google sign-in setup](server/GOOGLE_SIGNIN_SETUP.md).

## Checks

Run the client production build and lint:

```powershell
npm run build --prefix client
npm run lint --prefix client
```

Run the client authentication validation tests:

```powershell
npm test --prefix client
```

Run the server's offline validation, password-recovery, and Google identity tests:

```powershell
npm test --prefix server
```

GitHub Actions runs the client checks, server tests, API smoke tests, and database-backed application/resume workflows against a disposable MongoDB service on each push and pull request. The integration tests only connect when `NODE_ENV` is not `production` and the database name clearly includes `test`.

Run the API smoke tests separately while the server is running on port `5000`:

```powershell
npm run test:api --prefix server
```

To run MongoDB-backed tests locally, set `MONGODB_URI` to a separate disposable test database. The tests refuse production mode and database names that do not clearly identify a test database:

```powershell
npm run test:integration --prefix server
npm run test:workflow --prefix server
```

## Screenshots and demonstration

The deployed application is linked above. These captures show the home page, dashboard, workspace features, and the three-step product flow.

![HIREVIA home dashboard](docs/screenshots/dashboard-home.png)

![HIREVIA landing page](docs/screenshots/homepage-hero.png)

![HIREVIA workspace features](docs/screenshots/workspace-features.png)

![HIREVIA workflow overview](docs/screenshots/how-it-works.png)

![HIREVIA applications in board view](docs/screenshots/applications-board.png)

![HIREVIA applications in list view](docs/screenshots/applications-list.png)

## Code0 development record

Code0 was used in read-only analysis tasks against the HIREVIA repository. Its explanations were checked against the source files and validation tests; it did not make code changes for these tasks.

| Code0 task | How Code0 helped | Independent check | Outcome |
| --- | --- | --- | --- |
| Trace application creation | Mapped the React submit handler to the authenticated Express POST route, request validation, resume ownership check, and Mongoose create call. | Checked the `save()` payload and request helper in `Dashboard.jsx`, the mounted router and middleware order, `Application.create()` and its schema, plus the cases in `server/test/validation.test.js`. | Confirmed successful creation returns the saved application and the UI prepends it to the list; invalid company/role, fields, status, dates, and resume ownership are rejected. |
| Trace application updates | Followed edit-form state through the PATCH request and route to the validated Mongoose update. | Checked `edit()`/`save()` in `Dashboard.jsx`, the PATCH route and its user-scoped queries, `validateApplication`, `validateResumeOwnership`, and `Application.js`. | Confirmed updates are scoped to the signed-in user, status history is appended only when status changes, Mongoose update validators are enabled, and a missing owned record returns 404. |
| Trace application deletion | Mapped the confirmation and DELETE request to the authenticated route and database deletion. | Checked the confirmation and local state handling in `Dashboard.jsx`, the database-ready guard and router mount in `server/index.js`, authentication and ID validation, and `Application.findOneAndDelete()` in `applicationRoutes.js`. | Confirmed cancel leaves the record untouched; success removes it from the UI; deletion is limited to the signed-in user, and missing records return 404. |

These three activities meet the assignment's 3–5 task documentation requirement. Review each flow before submission so you can explain it in your own words.

## Known limitations

- Browser reminder notifications only run while HIREVIA is open and the browser grants notification permission.
- Weekly application-goal preference is stored in the current browser and is not synced between devices.
- Full registration and password-recovery workflows need a configured transactional email provider.
- Automated API and database-backed workflow tests expect an API on port `5000`. Locally, database-backed tests need a separate test MongoDB database; GitHub Actions supplies an isolated MongoDB service for these checks.

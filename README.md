# NW Products Data — Conference Room Booking System

A SAP BTP Fiori/UI5 application for booking conference and meeting rooms,
with role-based approval workflow (Employee → HOD → Admin).

## Architecture

- **Frontend**: SAPUI5 app (`webapp/`) — Employee, HOD, and Admin dashboards
- **App Router**: `approuter/` — handles authentication (XSUAA) and routes
  requests to the frontend static files and backend API
- **Backend**: CAP (Cloud Application Programming) Node.js service (`srv/`, `db/`)
  — exposes `BookingService` as an OData v4 API, backed by SQLite
- **Auth**: SAP XSUAA — login enforced via approuter, roles (`Employee`,
  `HOD`, `Admin`) defined in `xs-security.json`, assigned via BTP Cockpit
  Role Collections

## How authentication & roles work

1. User visits the approuter URL → redirected to SAP ID Service login
2. After login, XSUAA issues a JWT with the user's assigned scopes
3. `Component.js` calls `/user-api/currentUser` (exposed by approuter) to
   read the user's scopes
4. Based on scope (`.Employee` / `.HOD` / `.Admin`), the app auto-navigates
   to the matching dashboard route
5. Role assignment is done manually in BTP Cockpit → Security → Role
   Collections (no self-service signup — this is an internal enterprise
   tool, access is admin-granted)

## Booking workflow

1. **Employee** creates a booking (status: `NEW`)
2. **HOD** approves (`NEW` → `HOD_APPROVED`) or rejects
3. **Admin** gives final approval (`HOD_APPROVED` → `ADMIN_APPROVED`) or rejects
4. Cancelled/rejected bookings are marked `CANCELLED` / `REJECTED`

## Known limitations / things to revisit

- **SQLite runs on ephemeral container disk** — data is wiped whenever
  the `nwproductsdata-srv` app restarts (common on BTP trial). For real
  persistence, migrate to HANA Cloud (`cds add hana`, update
  `srv/package.json`'s `cds.requires.db`, add HANA resource to `mta.yaml`).
- **No booking history log** — the original in-memory model tracked an
  approval history per booking; this was dropped when moving to the CAP
  backend since `db/schema.cds` doesn't have a `history` field yet.
- **`onCancelSingleBooking`** may still only mutate local state instead of
  calling the backend — verify/fix before relying on cancel in production.
- **No self-service signup** — users must be manually assigned a Role
  Collection in BTP Cockpit before they can access the app meaningfully.

## Local development

```bash
# Frontend
npm run build

# Backend (CAP) — local testing with in-memory SQLite
cds watch
```

## Deployment

```bash
npm run build
rm -rf approuter/dist && cp -r dist approuter/dist
rm -rf gen && npx cds build --production
mbt build
cf deploy mta_archives/nwproductsdata_0.0.1.mtar
```

## Key files

| File | Purpose |
|---|---|
| `mta.yaml` | Deployment descriptor — modules, resources (XSUAA), destinations |
| `xs-security.json` | Defines scopes/role-templates (Employee, HOD, Admin) |
| `approuter/xs-app.json` | Approuter routing rules (auth, API proxy to CAP backend) |
| `db/schema.cds` | CAP data model (Bookings entity) |
| `srv/service.cds` | CAP service definition (BookingService) |
| `webapp/Component.js` | App init, role detection, auto-redirect logic |
| `webapp/controller/Dashboard.controller.js` | Employee dashboard logic |
| `webapp/controller/HODDashboard.controller.js` | HOD approval logic |
| `webapp/controller/AdminDashboard.controller.js` | Admin final approval logic |

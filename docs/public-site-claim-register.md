# Sonalit public-site claim register

Review date: 30 December 2026. Basis: repository source at `b6459a0` (`main`) plus the public-site branch
`feat/public-site-product-led-20261223`.

## Verification standard

A page, route or worker in the repository shows that a capability has been built. It does not show that the
capability is enabled, connected to production data or available to every customer. No production session,
customer account or device fleet was available for this review, so nothing is marked **Verified active**.
Code-backed claims are **Existing but requires confirmation** until the product owner confirms them.

## Claims on the public pages

Status key: **Confirm** = Existing but requires confirmation. **Limited** = Experimental or limited.

| Claim (approved wording) | Page | Evidence | Status | Restriction |
|---|---|---|---|---|
| Command Centre shows vehicles reporting, active convoys, open incidents and open alerts | Home | `apps/web/src/pages/CommandCentre.tsx` | Confirm | Screenshot uses invented data |
| Live map of vehicles and field devices; filter by moving, idle, stopped, SOS or offline | Home, Fleet | `pages/GPS.tsx`, `features/live-fleet/` | Confirm | Do not imply every asset reports continuously |
| Register with registration, type, region, driver, last report; insurance and inspection expiry; export | Home, Fleet | `pages/Fleet.tsx`, `backend/src/routes/vehicles.js` | Confirm | Do not claim the data is complete |
| Status: active, idle, in maintenance or offline | Fleet | `pages/Fleet.tsx` | Confirm | |
| Trip replay | Home, Fleet | `pages/DriveReplay.tsx` | Confirm | Only as far as positions were recorded |
| Leaving a geofence, staying too long, drifting off a route, speeding | Fleet, Security | `backend/src/utils/geofenceEngine.js`, `backend/src/services/geofence/` | Confirm | An alert is not proof of an incident |
| Maintenance schedules, fuel entries with anomaly checks, claims, driver shifts | Home, Fleet | `pages/Maintenance.tsx`, `Fuel.tsx`, `Claims.tsx`, `Shifts.tsx` | Confirm | No savings or performance outcomes |
| Convoy origin, destination, waypoints, client, priority and schedule | Home, Convoy | `pages/Convoys.tsx`, `CfoConvoyForm.tsx`, `backend/src/routes/convoys.js` | Confirm | |
| Each truck shown as live, delayed, off route or stale | Home, Convoy | `pages/Convoys.tsx` | Confirm | |
| Convoy Field Officers record start and end photos, checkpoints and cargo-seal photos | Home, Convoy | `apps/guardian-convoy/src/` | Confirm | Spell out "Convoy Field Officer" |
| Daily convoy PDF reports with photos; full archive report on completion | Convoy | `backend/src/workers/convoyReportWorker.js`, `utils/convoyPdfGenerator.js` | Confirm | |
| Bookings, port clearance, trips, electronic-lock catalogue, container and partner registers | Home, Container | `pages/cds/`, `backend/src/routes/cds.js` | Confirm | Do not claim integration with any port or lock maker |
| Delivery timed when the lock is removed at port | Container | `backend/src/routes/cds.js` | Confirm | This is not a signed proof of delivery |
| Yard and port apps queue updates when offline | Home, Container | `pages/field/`, `lib/offline/` | Confirm | |
| Custody entries are chained; a check flags later changes | Home, Container, Technology | `backend/src/routes/cds.js` | Confirm | Container Delivery System only. Never say "tamper-proof" |
| Register of delivery orders, bills of lading and customs declarations | Container | `backend/src/routes/cds.js` | Confirm | |
| Panic button and Dead Man's Switch on Guardian Android devices | Home, Security | `apps/guardian-android/`, `backend/src/routes/guardian.js` | Confirm | Guardian Android devices only |
| Incidents are opened by a person; severity, status, assignment and notes are kept | Security, Technology | `pages/Incident.tsx`, `backend/src/routes/incidents.js` | Confirm | |
| Dispatch a response crew from the Command Centre | Home, Security | `components/dashboard/ResponseCrewPanel.tsx` | Confirm | No response-time or coverage promise |
| A silent device is shown separately from frozen GPS | Home, Security | `pages/SignalHealth.tsx` | Confirm | Neither proves interference |
| Guardian device timeline: panic alerts, captures, voice messages and movement | Security | `pages/Replay.tsx` | Confirm | |
| Positions labelled live, delayed, stale or modelled | Technology | `features/live-fleet/components/` | Confirm | |
| Eight dimensions in XD Live Surveillance | Technology | `docs/xd-live-surveillance-8d.md`, `components/geofences/CorridorGlobe.tsx` | Limited | Do not promise availability or predictive accuracy |
| Access set by role; organisations' records kept separate | Home, About, Technology | auth middleware, `backend/migrations/20260521_001_enable_rls.sql` | Confirm | Not a certification claim |
| Cargo-owner portal with shipments, documents and proof of delivery | Home, About | `pages/portal/` | Confirm | Make no claim about the integrity of portal records |

## Removed from the sign-in page: not found

These statements have no supporting evidence in this repository, so they were removed. Restore one only
with written evidence.

| Removed claim | Status |
|---|---|
| "SOC 2" | Not found |
| "AES-256" | Not found |
| "99.99% uptime" | Not found |
| "40+ countries" and "six continents" | Not found |
| "12M+ events chain-verified" | Not found |
| RFC 3161 timestamping | Not found |
| "Live fleet feed" (simulated rows) | Not found |

## Deliberately not claimed

- A link between a convoy and a container (none was found in the code).
- A captured signature as proof of delivery in the Container Delivery System.
- Route-risk ranking, automatically opened incidents, or "tamper-proof" records.
- Customers, testimonials, certifications, awards, uptime, response times or any operating statistic.

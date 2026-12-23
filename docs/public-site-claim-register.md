# Sonalit public-site claim register

Review basis: repository source on \`main\` at \`5b6208046e34c1c4960c57c7bdf414242f5fbe4f\`, plus the public pages available at \`https://www.sonalit.com/\` on 22 December 2026.

## Verification standard

A source component, route or API handler is evidence that a capability has implementation code. It is not by itself proof that the capability is enabled, connected to production data, operational for every tenant or currently available to every customer.

No production session, tenant account, device fleet or live data source was available during this repository review. For that reason, code-backed capabilities below are classified as **Existing but requires confirmation**, not **Verified active**. Public copy describes the implemented workflow conservatively and avoids promising current service state.

## Capability register

| Domain | Implementation evidence located | Status | Public wording constraint |
|---|---|---|---|
| Fleet position and journey review | \`apps/web/src/pages/GPS.tsx\`, \`Fleet.tsx\`, \`DriveReplay.tsx\`; authenticated vehicle routes in \`backend/src/routes/vehicles.js\` | Existing but requires confirmation | Say “available GPS position updates” and “journey history”; do not imply all assets are currently online or continuously reporting. |
| Vehicle, driver and device records | \`Fleet.tsx\`, \`Drivers.tsx\`, \`Devices.tsx\`; authenticated \`/vehicles\` routes | Existing but requires confirmation | Describe records and assignment workflows; do not claim data completeness. |
| Shifts, maintenance, fuel and claims | \`Shifts.tsx\`, \`Maintenance.tsx\`, \`Fuel.tsx\`, \`Claims.tsx\` | Existing but requires confirmation | Describe the corresponding workspace workflows; no savings or performance outcomes. |
| Convoy route and corridor review | `Convoys.tsx`, `CfoConvoyForm.tsx`, `Corridor.tsx`; `backend/src/routes/corridors.js`, `backend/src/utils/geofenceEngine.js` | Existing but requires confirmation | Describe route/corridor planning, time-aware deviation review, waypoints and field evidence. Risk-ranked alternatives remain qualified by availability; deviation is not proof of a security incident. |
| Convoy Field Officer workflows | \`CfoConvoyForm.tsx\`, \`FieldOfficers.tsx\`, mobile field workflows | Existing but requires confirmation | Spell out “Convoy Field Officer”; avoid unexplained “CFO”. |
| Container bookings and trip lifecycle | \`apps/web/src/pages/cds/CDSBookings.tsx\`, \`CDSDashboard.tsx\`, \`CDSContainerRegister.tsx\`; CDS backend and migrations | Existing but requires confirmation | Describe records and workflow states; do not claim a trip is moving unless sourced status supports it. |
| Yard and port operations | \`apps/web/src/pages/field/YardApp.tsx\`, \`PortApp.tsx\`, \`DeparturesApp.tsx\` | Existing but requires confirmation | Describe field applications and recorded actions; do not claim all ports or terminals are integrated. |
| Electronic locks and custody events | \`CDSContainerRegister.tsx\`, CDS lock controls and \`backend/migrations/20260805_073_cds_schema.sql\` | Existing but requires confirmation | Describe recorded clamp, unclamp and reported tamper events. Do not promise tamper-proof or tamper-evident security guarantees. |
| Proof of Delivery | CDS trip and POD workflows in \`apps/web/src/pages/cds/\` and \`apps/web/src/pages/portal/\` | Existing but requires confirmation | Say records can include information captured by the workflow; do not guarantee every delivery contains every evidence type. |
| Alerts, incidents and response | \`Alerts.tsx\`, \`Incident.tsx\`, \`PanicCenter.tsx\`, \`SignalHealth.tsx\`, \`Guardian.tsx\` | Existing but requires confirmation | Keep alert, interpreted risk and confirmed incident as separate states. |
| Guardian field safety and signal integrity | `Guardian.tsx`, Guardian Android Dead Man’s Switch manager/heartbeat workflows, `backend/src/routes/guardian.js`, `SignalHealth.tsx` | Existing but requires confirmation | Describe panic escalation, missed-check-in signals and communications-blackout/GPS-freeze analysis with care. A missed check-in, stale position or signal anomaly is not proof of hostile activity; confirm live enablement and tenant access before making availability claims. |
| XD Live Surveillance / 8D model | \`docs/xd-live-surveillance-8d.md\`, \`apps/web/src/components/geofences/CorridorGlobe.tsx\`, \`xdSurveillanceAgents.ts\` | Experimental or limited | Describe the model and its distinctions. Do not promise universal availability, model-provider uptime or predictive accuracy. |
| Intelligence Centre and analytical context | Intelligence Centre, optical reconnaissance, risk-intelligence and publication code | Existing but requires confirmation | External context and inference must be identified as such; do not present them as Sonalit telemetry. |
| Eight role-specific application surfaces | Control Room, Fleet, Convoy, CDS, Yard/Port, Guardian, Intelligence Centre and Cargo Portal code surfaces | Existing but requires confirmation | These are application surfaces, not eight separate principal products. Availability depends on environment and permissions. |

## Not established by this audit

No repository evidence was used to publish customer names, customer logos, testimonials, deployments, certifications, awards, uptime commitments, verified service levels, operational statistics or measured performance claims. These remain **Not found / not approved for public use** until the company supplies authoritative evidence.

## Data interpretation policy

The 8D design documentation says raw evidence remains authoritative, deterministic geospatial reconciliation takes precedence over AI interpretation, and forecast data must never be rendered as observed fact. It also says AI-generated interpretation is advisory and consequential actions require explicit human approval. These principles are reflected in the Technology page.

## Required owner confirmation

Before any capability is described as unconditionally available, the product owner should confirm the current production state, tenant eligibility, external dependencies, required configuration and any operational limitations. The public website must then be reviewed against that confirmation.

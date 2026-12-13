# Secure Journey Management (SJM)

SJM is Sonalit's standalone protective-mobility and executive-journey operations domain, independent of Convoys and XD Live Surveillance. The operator desk is available at /sjm and the assigned CPO/driver workspace at /sjm/field. Legacy /corridor/journeys and /corridor/missions links redirect to these standalone routes. It owns its client accounts, journey records, mission personnel, vehicle/device assignments, route assessments, evidence, communications access and client-specific reporting. It does not depend on or create a Sonalit convoy. Existing convoy associations are retained only as read-only migration history while valid same-tenant vehicles and Guardian devices are migrated directly onto each journey. Road routing includes every ordered, coordinate-backed stop using the existing multi-waypoint routing service; the current Route Safety provider is road-only. SJM rejects caller-supplied maximum-risk thresholds until a trusted per-client policy exists, so request payloads cannot weaken the Route Safety gate. The journey state machine is REQUESTED → PLANNING → ASSESSMENT_PENDING → READY_FOR_REVIEW → APPROVED → READY_TO_DEPART → IN_PROGRESS → PAUSED/EXCEPTION → ARRIVAL_PENDING_VERIFICATION → CLOSED, with explicit CANCELLED, ABORTED and ON_HOLD outcomes. Replanning invalidates prior route and approval evidence and requires a new assessment.

## Data contract
- sjm_journeys is the authoritative journey record; planned endpoints, routed geometry and route assessment are distinct fields.
- sjm_clients owns the SJM client registry independently of cargo/logistics client records. sjm_journey_assets assigns organisation-owned vehicles and Guardian devices directly to a journey. sjm_journey_legacy_links records historical convoy linkage without retaining it as an operational dependency.
- sjm_journey_stops stores ordered stops. Manual confirmation is labelled operator_confirmed and is not GPS proof.
- sjm_journey_events records operator/system events with explicit source.
- sjm_client_profiles stores a tenant-owned report timezone and controlled report sections. An STM-specific profile must be configured against the real client record; SJM does not infer identity from a name or abbreviation.
- sjm_reports persists versioned JSON snapshots so PDF/CSV downloads reproduce the same generated snapshot. Portfolio summaries are tenant-scoped rows with a nullable journey_id and immutable stored payload.
- sjm_mission_dossier_revisions holds append-only, versioned Task Order / Mission Brief / Travel Threat Assessment payloads. The threat assessment includes a structured risk-and-treatment register linking each hazard to a dated evidence source, exposed people/assets, likelihood and impact, assessor-recorded inherent/residual levels, existing controls, further treatment, a control owner, treatment status and review trigger. Ratings are entered by an authorised assessor under the applicable client policy; Sonalit does not invent a risk matrix or calculate a threat score. Approval is a controlled state transition; the approved content and revision identity cannot be edited in place. New journeys default to mission-dossier release control; journeys created before the migration remain explicitly legacy-compatible.
- sjm_vehicle_inspections stores dated PASS/HOLD pre-departure inspections for each assigned vehicle. sjm_operational_incidents and sjm_incident_updates preserve incident status and successive initial/SITREP/resolution updates as separate records.
- sjm_daily_report_revisions stores a dated, day-numbered Task Update / Issues / Future Intentions / Threat Posture narrative with report reference, author, revision and supervisor approval. A draft does not displace the previous approved report until its replacement is approved.
- Mission task-order delivery deadlines are stored in the dossier communication plan using the journey IANA timezone. The task's 18:00 itinerary update and 20:00 DTR are distinct obligations and are not claims that an external message was delivered.

## Integrity boundaries
1. SJM-owned tables use ENABLE and FORCE ROW LEVEL SECURITY with tenant policies. APIs validate SJM client accounts, vehicles, Guardian devices and personnel against the authenticated organisation.
2. Planning calls the existing Route Safety service; no route geometry or risk score is invented.
3. Approval requires a stored assessment with routed status. Blocked/NO_GO routes, unrouted fallbacks, unknown gates and unresolved human review cannot be approved.
4. Conditional routes require written operational-controls acknowledgement. Human review requires an authorised supervisor's recorded rationale and decision. The UI cannot override blocked/NO_GO routes.
5. Start, pause, resume, exception, arrival verification, closure, cancel, abort, hold and replan are explicit state transitions. Outstanding stops require an explicit acknowledgement before arrival verification; closure requires an authorised admin/dispatcher attestation and is labelled as supervisor-attested, not GPS proof.
6. A journey cannot move directly from approval to active movement: departure readiness is explicitly acknowledged, then the dispatcher/operator starts the movement. Replanning clears stored route assessment and all approval/release acknowledgements.
7. Report telemetry comes only from latest device_locations rows for Guardian devices assigned directly to the journey. A timestamp without usable coordinates is not a live fix. Freshness uses recorded timestamps; missing, invalid or future-dated observations are UNAVAILABLE, never mocked or accepted as LIVE.
8. Planned itinerary, route analysis, operator confirmations and telemetry remain distinct evidence classes.
9. Stop coordinates are required for a road itinerary to be routed. The route result is assessed through those ordered via-points, not just the endpoints; more than 23 stops is rejected because configured providers may not accept more waypoints.
10. Client-local datetime inputs are converted using the selected IANA timezone rather than the browser timezone.
11. Approval and departure release reject exact interval overlaps for the same traveller/shared party or the same named operator. Completed and skipped activities are excluded; touching time boundaries are not overlaps. A duty-role label alone is not treated as a person, no arbitrary changeover buffer is inferred, no plan is auto-rescheduled, and readiness/report payloads expose aggregate conflict counts rather than traveller or personnel identifiers.
12. A shared journey may have multiple principal travellers. At least one principal is required; multiple principals are not treated as ambiguous. The existing per-traveller flight, document and programme-integrity checks remain in force.
13. New mission-dossier-required journeys cannot pass approval/departure release without a manager-approved latest dossier revision, a current source-dated threat assessment, at least one complete risk-and-treatment record linked to one of its dated sources, a named control owner and review trigger, at least one location with recorded verification provenance, and at least one timestamp-verified emergency/escalation contact.
14. Road departure release additionally requires every directly assigned vehicle to have a passing inspection dated for the journey's local departure date. Inspection authority is restricted to assigned drivers, backup drivers, CPOs and dispatch management; each inspection decision is recorded as an append-only ledger row.
15. Incident creation and SITREP updates require an assigned operational duty role or authorised manager. Initial reports, current situation, actions recorded, assistance required, next-update target and status transitions are preserved in an append-only update ledger. Closing an incident is manager-only.
16. Detailed key-site and emergency-contact records are retained in the controlled mission dossier / pre-trip brief. Routine daily and SITREP exports carry only threat posture, future intentions and incident updates; exact contact details, location addresses and phone numbers are not repeated in those routine exports.
17. Dossier timestamps must carry an explicit UTC marker or numeric offset and are entered/displayed against the journey IANA timezone. Browser timezone is never assumed to be the mission timezone.
18. Threat ratings and residual assessments are human-entered, source-linked judgements. No model-generated or caller-supplied risk score can weaken Route Safety or bypass supervisor review.
19. The general mission dossier does not collect principal medical/health information. Any future medical, disability, next-of-kin or other special-category data needs its own purpose, lawful-basis review, access policy, retention schedule and data-protection impact assessment before implementation.

## API
- GET /api/v1/sjm/airspace?flight_number={flightNumber}&airport_code={IATA|ICAO}&lat={latitude}&lon={longitude} — bounded OpenSky aircraft snapshot plus independent ADSB.lol and FlyItalyADSB regional observations, optional commercial flight status, aviation weather, NOTAM authority and provider-capability metadata. All query parameters are optional. A journey airport code is resolved against the public-domain OurAirports CSV index for airport-specific weather and the default aircraft area. The 3D globe may instead supply a validated latitude/longitude pair to request an aircraft area around any selected point worldwide; the area query does not require an airport code. Ambiguous or unavailable airport mappings do not block an explicitly selected map area.

- GET/POST /api/v1/sjm/clients; PUT /api/v1/sjm/clients/:id
- GET /api/v1/sjm/vehicles and /api/v1/sjm/devices
- GET/PUT /api/v1/sjm/journeys/:id/assets (direct vehicle and Guardian-device assignment)
- GET/PUT /api/v1/sjm/client-profiles/:clientId
- GET/POST /api/v1/sjm/journeys; GET/PATCH /api/v1/sjm/journeys/:id
- POST /api/v1/sjm/journeys/:id/plan, /review, /approve and /lifecycle
- PATCH /api/v1/sjm/journeys/:id/stops/:stopId/status
- POST /api/v1/sjm/journeys/:id/events and /reports (itinerary, pre-trip brief, daily travel report, SITREP, change notice, closeout after closure, final report)
- GET/POST /api/v1/sjm/journeys/:id/mission-dossier — inspect the current dossier / save a new draft revision; POST /api/v1/sjm/journeys/:id/mission-dossier/revisions/:revisionId/approve — manager approval of the latest complete revision.
- POST /api/v1/sjm/journeys/:id/mission-dossier/vehicle-inspections — append a dated checklist for a directly assigned vehicle.
- POST /api/v1/sjm/journeys/:id/mission-dossier/incidents and POST /api/v1/sjm/journeys/:id/mission-dossier/incidents/:incidentId/updates — open an incident and append subsequent SITREPs/status updates.
- POST /api/v1/sjm/journeys/:id/mission-dossier/daily-reports — submit a mission-local, date-bounded DTR draft; POST /api/v1/sjm/journeys/:id/mission-dossier/daily-reports/:revisionId/approve — supervisor approval of the latest report revision for that mission date.
- POST /api/v1/sjm/management-summary (admin/dispatcher/analyst; tenant-level persisted portfolio snapshot)
- GET /api/v1/sjm/reports/:reportId and GET /api/v1/sjm/reports/:reportId/download?format=PDF|CSV

Journey reports can be generated manually as itinerary, pre-trip brief, daily travel report, SITREP, change notice, closeout (only after recorded closure) and final reports. Each report locks and re-reads the journey inside the tenant transaction, captures its snapshot, persists the artifact and appends the report event atomically; closeout status is rechecked inside that transaction. Per-journey event totals and included event rows are separately recorded when history exceeds the 500-event cap. PDF and CSV exports obey the client profile’s optional section policy (type-specific readiness/change/closeout evidence remains intrinsic to those report types), neutralise spreadsheet formula injection and are exportable alongside PDF. Tenant-level management summaries use exact tenant status aggregates, a maximum 500-row journey register with a completeness flag, and an exact count of the latest 24 hours of recorded events while including at most 250 event rows from the same query snapshot. The report explicitly records total versus included events and whether the event register was truncated. Scope caps are stored in the report snapshot; no external delivery is performed. Optional automatic daily generation is available per client profile at a configured client-local time. For a journey with an approved mission dossier, the dossier's daily-report time and the journey IANA timezone override the profile's default; legacy journeys continue to use the client profile. It writes one persisted daily snapshot per eligible journey and local date, with an idempotency constraint and a system event. It is **disabled by default** and will only run for organisation UUIDs explicitly included in the runtime environment variable `SJM_REPORT_SCHEDULER_ORG_IDS`. This allowlist is required because the production schema has no authoritative organisation registry; the scheduler does not discover tenants through a global scan of tenant business tables. A missing or invalid allowlist leaves scheduled generation disabled. The scheduler uses `withOrg()` for every configured organisation, honours the active runtime fence, and uses only real SJM/Route Safety/device-location records. It does not email, message or externally distribute reports; external delivery requires tenant-managed recipients, delivery policy, and separate release/approval controls.


## Mission dossier, travel risk and field execution

The mission dossier is the operational mandate and evidence package for one SJM journey. It complements the existing traveller and flight programme, day-by-day activities, vehicle/Guardian assignments, Route Safety assessment and lifecycle. Those authoritative records are linked and re-used; the dossier does not create a second traveller registry, duplicate flight schedule or replace the route engine.

The supplied WS Insight operations pack informed the domain shape:
- Task-order examples (PDF pp. 1–3, 6–19 and 60–63) establish client/agreement references, authorised scope, multiple principals, assigned team and vehicles, itinerary/report deliverables, reporting times, and emergency/escalation contacts.
- Mission briefs (PDF pp. 29–46) add the client/task profile, principal and flight manifest references, team lead and driver, vehicle particulars, destination/meeting points, hospitals/police/fire/embassy references and movement planning.
- The Travel Threat Assessment, vehicle checklist and contingency material (PDF pp. 47–59) establish a dated threat posture, concerns, recommendations, source basis, medical/evacuation reference points, pre-departure vehicle/equipment checks and incident categories.
- Daily Task Report examples (PDF pp. 22–28 and 64–65) distinguish chronological actual activity from the plan and require a future-intentions section. A planned activity is never presented as a completed movement unless execution evidence says so.

The workflow is:

`Task Order → Mission Brief & Threat Assessment → Approved Dossier → Route/Programme Approval → Vehicle Pre-departure Checks → Live Execution → Incident/SITREP + DTR → Closeout`

### Dossier contents and governance

The versioned dossier contains:
- **Task Order:** task number, agreement reference/date, task name, service, authorised dates, scope, deliverables and human acceptance reference.
- **Mission Profile:** client point of contact, support type, task lead reference, command-post/ROC reference, mission area and attire/presentation notes.
- **Travel Threat Assessment:** one of NEGLIGIBLE, LOW, MODERATE, SUBSTANTIAL, SEVERE or CRITICAL; assessment timestamp; review due; narrative; concerns; recommendations; dated supporting sources; assessor staff reference.
- **Key Locations:** airport, lodging, meeting/office, hospital, police, fire/rescue, embassy/consulate and assembly-point records. Each requires an address, a verification source and verification timestamp. Coordinates are optional and validated as WGS-84 latitude/longitude when supplied.
- **Emergency Contacts:** role, name, phone, optional email/coverage hours, and verification timestamp.
- **Communications Plan:** primary method/channel reference, check-in interval, itinerary-update time, DTR time and escalation notes, all expressed in the journey timezone.
- **Future Intentions:** the next reporting period's planned actions, kept distinct from completed events.

Saving creates a DRAFT revision. A manager can approve only the newest draft after the server has validated its scope, dates, assessment freshness, dated threat source, verified key locations and verified contacts. Saving a replacement draft supersedes only an earlier draft and leaves the currently approved revision effective. The approved revision is superseded atomically only when the replacement draft passes validation and is approved; the full revision history is retained. Database constraints and a transition trigger prevent editing a saved revision's JSON content or rewriting its identity. The release service only accepts the latest APPROVED revision, and checks the assessment's due date again at route approval/departure.

### Vehicle readiness and incidents

For each directly assigned vehicle, an authorised driver, backup driver, CPO or dispatcher records an inspection against the mission-local departure date. The checklist follows the source material and includes fuel; engine oil; coolant/water; brake fluid; electricals/lights; tyres; spare wheel; jack/wheel brace; first-aid kit; warning triangles; high-visibility vests; communications/charging; tracking/personal safety device; maps/navigation; and food/water. Every item must be explicitly marked PASS or HOLD. NOT APPLICABLE is limited to the conditional stretcher and satellite-communications checks, and each such decision requires a recorded reason. Core checks such as brakes, tyres, fuel, restraints, documents and first aid cannot be waived as N/A. Any HOLD or missing inspection prevents road departure release. Inspection records are append-only; a new inspection does not rewrite an older one.

An assigned field duty role or manager can open an incident using a supported category (vehicle breakdown, collision, medical assistance, security concern, communications failure, flight disruption or other), severity, occurrence time and initial factual update. Subsequent SITREPs append current situation, actions recorded, assistance required, next-update time and status. Only an authorised manager can close the incident. The incident interface is a coordination and audit record, not a replacement for emergency services or the organisation's approved response procedures.

### Reporting, privacy and scheduled snapshots

The 18:00 itinerary/event update and 20:00 Daily Task Report examples are separate Task Order deliverables. The dossier stores both deadlines. Scheduled daily snapshot generation uses the latest approved mission's DTR time and journey timezone; the client-profile schedule remains the fallback for legacy tasks. The existing organisation allowlist and disabled-by-default behaviour remain. The scheduler saves a report inside Sonalit and records an event; it does not send email, WhatsApp or other external notifications.

A generated daily snapshot and an authored Daily Task Report are different records. The DTR authoring flow captures report date (in the journey timezone), day number, unique report reference, actual task update, issues/delays, a chronological actual-activity diary (mission-local time, location, details and remarks), future intentions and threat-posture commentary. The API validates diary order, rejects future dates and dates outside the approved task-order period, and checks that the DTR day number matches the authorised task start date. A field-duty operator can create a DRAFT; an authorised manager approves the latest revision. The prior APPROVED DTR remains the official report until the replacement is approved. Approved DTR content is included in that date's daily PDF/CSV snapshot. A scheduled snapshot with no approved DTR remains a snapshot, not a fabricated or implicitly approved DTR.

Pre-trip brief PDF/CSV can include controlled key-location and emergency-contact detail. Routine daily and SITREP exports exclude site addresses, exact coordinates, contact names, phone numbers and emails; they include the threat posture, future intentions and incident updates instead. Report access remains limited to journey-assigned operational personnel and authorised managers, and report responses are no-store.

The source pack contains traveller/next-of-kin and medical material. The SJM dossier deliberately does not copy those health fields into general mission records. Kenya's Data Protection Act requires personal-data collection to be necessary and privacy controls to be built in by design/default; health data has additional restrictions. Any future medical or next-of-kin workflow requires a separately approved purpose, lawful basis, access controls, retention policy and DPIA. See the [Kenya Data Protection Act (Cap. 411C)](https://new.kenyalaw.org/akn/ke/act/2019/24/eng@2022-12-31/source.pdf) and [ODPC Data Protection General Regulations](https://www.odpc.go.ke/).

### External design references

The workflow is informed by, but is not certified against, the following guidance:
- [ISO 31030:2021 — Travel risk management](https://www.iso.org/standard/54204.html) — organisational travel-risk policy, programme design, hazard/threat identification, risk assessment, prevention and mitigation.
- [ISO 22320:2018 — Incident management](https://www.iso.org/standard/67851.html) — roles and responsibilities, information management, resource management, coordination and multi-organisation cooperation.
- [ISO 31000:2018 — Risk management](https://www.iso.org/standard/65694.html) — principles, framework and process for managing risk.

These references inform product architecture; they do not make Sonalit an ISO-certified system or substitute for a human risk assessment, legal review or organisation-specific operating procedures.

## Validation

Run `pnpm --filter fleetops-backend test -- --runInBand` and `pnpm --filter @sonalit/web typecheck`. CI also checks migrations, backend integration, OpenAPI drift, browser E2E, dependency audit and container build. The mission-dossier test suite covers complete/invalid task orders, source-dated assessments, verified key-site/contact records and PASS/HOLD inspection outcomes. SJM readiness tests cover multi-principal journeys, approved-dossier release checks and date-matched road-vehicle inspection gates. Report tests verify that sensitive mission contact/location detail is excluded from routine daily/SITREP JSON, PDF and CSV outputs. DTR tests cover dated, versioned submissions and the distinction between approved report content and generated snapshots.

## Aviation data and live airspace

SJM's aviation layer uses the OpenSky Network REST API as its preferred aircraft-state source. It is independent from Guardian telemetry, operator-entered airline status, commercial flight-information services, and the authorised journey arrival/handover process.

### Provider contract and operating limits

OpenSky `GET /states/all` returns bounded state-vector snapshots, not a continuous TCP/WebSocket transponder stream. Authenticated REST state vectors have five-second time resolution; the service therefore polls a contracted geographic rectangle and shares the latest validated snapshot across SJM API replicas. The initial default is a 120-second polling interval. The adapter raises that interval when the configured geographic query cost and daily credit budget require it.

OpenSky state-vector fields used by SJM are:
- ICAO24 address, callsign and origin-country inference;
- WGS-84 latitude/longitude, position timestamp and last-contact timestamp;
- barometric altitude and geometric altitude (where provided), ground speed, true track, vertical rate and on-ground state;
- squawk, source type and aircraft category when present.

The adapter does not invent aircraft registration, origin/destination, route, airline schedule, gate, delay, cancellation or arrival messages. OpenSky's REST API does not provide commercial flight schedules or FLIFO disruption events. State vectors can identify their reported source as ADS-B, ASTERIX, MLAT or FLARM; which sources are actually present depends on OpenSky receiver coverage in the queried region. An exact callsign correlation is therefore only a correlation against a current aircraft state vector; it is not proof of passenger identity, flight schedule, arrival, handover or journey closure.

For 3D placement, only an ADS-B geometric-altitude value from position source `0` is treated as WGS-84 ellipsoid height. Other geometric altitude values remain explicitly labelled but are not assumed to share that vertical datum; barometric altitude is never used as ellipsoid height. If no trustworthy geometric height is available, the aircraft marker is placed at the ellipsoid surface while its reported altitude remains visible in the detail panel.

### Licensing and credentials

OpenSky's current Terms of Use require written permission and a licence for any for-profit/commercial entity and for any operational REST API use in a live product, service or automated system. This includes internal operational use. Feed activation is therefore blocked until the intended Sonalit commercial and operational scope, tenant display/redistribution rights and any required data-sharing restrictions are confirmed in a written agreement directly with OpenSky Network.

The authorised runtime configuration is:
- `SJM_AIRSPACE_FEED_ENABLED=true`
- `SJM_AIRSPACE_LICENSE_CONFIRMED=true` only after the written operational/commercial licence and intended tenant-display/redistribution scope have been reviewed and approved
- `OPENSKY_CLIENT_ID` and `OPENSKY_CLIENT_SECRET` as server-side secrets (OAuth2 API-client credentials, never browser credentials)
- `SJM_AIRSPACE_BOUNDS` as a bounded operational rectangle in `south west north east` order
- `OPENSKY_CREDIT_TIER=standard` (default), `active_feeder` or `licensed`, matching the actual OpenSky account entitlement; this is a deployment declaration, not an entitlement check against OpenSky
- `OPENSKY_CREDIT_WINDOW=daily` with `OPENSKY_CREDIT_BUDGET=3000` for the conservative standard-account profile; the standard authenticated allowance is 4,000 credits/day, active-feeder is up to 8,000/day, and the standard tier is capped in code at 4,000/day
- `OPENSKY_CREDIT_WINDOW=hourly` is accepted only with `OPENSKY_CREDIT_TIER=licensed`, and a budget no greater than the documented licensed-user tier of 14,400 credits/hour
- `OPENSKY_POLL_INTERVAL_SECONDS` for the desired poll interval (default 120 seconds in daily mode and 5 seconds in hourly mode; the effective interval is never shorter than the budget calculation or the five-second API time resolution)

OpenSky REST API authentication uses the OAuth2 client-credentials flow. Access tokens expire after 30 minutes and are refreshed server-side. Basic username/password authentication is not supported. API rate-limit headers are monitored; HTTP 429 responses are respected using the provider's retry-after header instead of being hammered with immediate retries.

### Quota and polling model

The documented `/states/all` credit cost is based on the bounding-box area: up to 25 square degrees costs 1 credit, up to 100 costs 2, up to 400 costs 3, and larger supported queries cost 4. The documented quotas include 4,000 credits per day for a standard authenticated user, 8,000 per day for an active feeder, and 14,400 per hour for a licensed user. SJM defaults to a 3,000-credit daily budget, caps the standard tier at 4,000/day and the active-feeder tier at 8,000/day, and permits hourly mode only when the operator explicitly declares the licensed account tier. These environment values do not prove that OpenSky has granted the entitlement; the written agreement and account scope must be independently verified. SJM calculates a minimum safe poll interval from the declared budget and configured rectangle. For the current example `-5 32 6 42` (110 square degrees), the request costs 3 credits; at 120-second polling the projected use is approximately 2,160 credits per day. A licensed hourly profile can request five-second snapshots only when the account's hourly quota is confirmed; for the same rectangle, that is approximately 2,160 credits per hour.

The adapter polls only the configured rectangle, bounds aircraft and trail history, rejects malformed/future/out-of-order positions, preserves source timestamps and freshness, and stores the current snapshot in Redis. A Redis lease elects one ingest owner across API replicas; all replicas read the same shared snapshot. If Redis is unavailable, the feed fails closed instead of opening duplicate provider queries or returning a replica-local cache. The 3D globe consumes the shared provider snapshot; it does not extrapolate trajectories between observations.

No anonymous/public API fallback, synthetic aircraft, unauthorised secondary accounts or credit-limit circumvention is permitted. OpenSky coverage varies geographically; the quality and continuity of coverage in each contracted operating region, especially East Africa, must be measured during an authorised evaluation before the feed is treated as operationally suitable.

The browser receives only the bounded, normalised state snapshot and its provenance. It never receives OAuth credentials. The OpenSky dataset's use and subsequent disclosure remain subject to the licence's restrictions. An empty view does not establish that no aircraft are present.

A provider-reported aircraft position or apparent landing never transitions the SJM lifecycle, confirms a client flight schedule, completes a stop, verifies principal custody or closes a journey. Those remain separate authorised operations with their own evidence.

### Federated providers and data authority

The airspace endpoint composes a provider registry with independently sourced records. It does not merge the providers into one authority or allow one provider's status to overwrite another provider's evidence.

**Aircraft surveillance**

- **ADSB.lol — open-data regional feed.** The public API requires no key or local receiver and publishes its aircraft database under ODbL 1.0. SJM calls `/v2/lat/{lat}/lon/{lon}/dist/250` around either the journey's resolved airport or a user-selected 3D globe point; each response covers at most 250 NM and is cached briefly, not treated as a global snapshot. Dynamic rate limits apply. The adapter remains opt-in through `SJM_ADSBLOL_ENABLED=true` and `SJM_ADSBLOL_ODBL_COMPLIANCE_CONFIRMED=true`. ODbL requires attribution and may require share-alike for a publicly used derivative database. SJM credits and links ADSB.lol and the ODbL licence, keeps the source's records identifiable, and does not create/re-publish a proprietary derivative aircraft database. The provider asks production integrators to contact it before sustained production use. See [ADSB.lol API](https://api.adsb.lol/docs), [about](https://www.adsb.lol/about/) and [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
- **FlyItalyADSB — free regional feed.** Its Free plan provides 30 requests/minute, 300,000 requests/month and a 500 km radius; no receiver or paid subscription is required for the regional API. Data is CC BY-SA 4.0: visibly credit FlyItalyADSB and share adapted datasets/feeds under the same licence. The service has no SLA and reports thinner receiver coverage in Africa. The provider permits a server-side key to serve the Sonalit application and cache results, but prohibits real-time resale/redistribution as a separate API/feed for other products without written agreement. SJM therefore uses the feed only inside its informational user interface and does not repackage it. Enablement requires `SJM_FLYITALYADSB_ENABLED=true`, a server-side `FLYITALYADSB_API_KEY` (the adapter also accepts the Railway variable name `FlyItaly_API_KEY`), `SJM_FLYITALYADSB_CC_BY_SA_COMPLIANCE_CONFIRMED=true` after the share-alike/attribution review, and `SJM_FLYITALYADSB_INFORMATIONAL_USE_CONFIRMED=true` for informational aircraft awareness only—not safety-of-life, ATC, navigation, passenger identification, person tracking or harassment. A shared cache, lock and global product quota use Redis when available, or the isolated SJM PostgreSQL provider-state tables when Redis is disabled; both paths enforce an internal budget of 25 requests/minute and 270,000/month against the single product key. The 60-second cache is keyed by selected area, provider timestamps and position ages are verified, and positions older than 60 seconds are withheld. See the [API limits](https://flyitalyadsb.com/en/data/api/), [current terms](https://flyitalyadsb.com/en/terms/) and [FAQ](https://flyitalyadsb.com/en/faq/).
- **OpenSky Network — educational access, but not automatic live-product permission.** Its data licence is for non-profit research and non-profit education; a for-profit entity needs written permission regardless of whether the particular project is monetised. In addition, use of the REST API inside any live product/service/automated system requires a written agreement even for non-profits. We will not switch on the OpenSky worker until the legal entity/use has been accurately declared and OpenSky has approved the educational live integration in writing. See [OpenSky terms](https://opensky-network.org/about/terms-of-use).
- **adsb.fi** public endpoints are not enabled for this organisational SJM service: their published API terms restrict use to personal, non-commercial purposes, which should not be assumed to cover an organisation's hosted educational product without written permission.
- **adsb.win** permits free personal/non-commercial use of its public map and API, but says its aggregate database is not open data. We will not ingest, mirror or republish its database without explicit integration rights. See [privacy and licence](https://adsb.win/privacy-license).
- Provider records remain separate, with source, timestamp, freshness, bounds and licence. Aircraft state observations do not establish an airline schedule, passenger identity, arrival or handover.

### Global live-feed path — no subscription, but a receiver is required

- **ADSBHub** is the strongest no-subscription route to a broad global community feed. Every participant must contribute at least one live ADS-B receiver. After registration and source-IP allowlisting, the service sends the aggregate from all contributing stations over TCP at `data.adsbhub.org:5002` in SBS/30003 CSV or compressed VRS. Its terms explicitly permit publication and other use, including commercial use; it disclaims feed-quality and service availability responsibility. A maintained receiver and a long-running TCP ingest/parser are required. The host IP must be allowlisted; Railway Static Outbound IPs are available only on Pro, while ADSBHub station settings also expose a dynamic-IP update key. We should choose a feeder/ingest host with predictable networking and run a coverage pilot before calling the result global. See [ADSBHub feed access and terms](https://data.adsbhub.org/howtogetdata.php) and [station settings](https://www.adsbhub.org/setting.php).
- **ADSB.lol feeder access** also exposes a feeder-only whole-world snapshot at most twice per minute through its `re-api`, bound to the feeder IP. Its separate raw BEAST/MLAT output is currently documented as permanently paused due to resource costs; do not build the global plan around that paused stream. See [feeder re-api](https://www.adsb.lol/docs/feeders-only/re-api/) and [BEAST/MLAT status](https://www.adsb.lol/docs/feeders-only/beast-mlat-out/).
- **FlightAware Firehose** remains the paid enterprise alternative for global positions and richer FLIFO events, with custom pricing and contractual service options; it is not required for the initial educational feed plan. See [FlightAware Firehose](https://www.flightaware.com/commercial/firehose/) and [documentation](https://www.flightaware.com/firehose/documentation).
- **Selection guidance:** combine ADSB.lol and FlyItalyADSB for receiver-free regional queries around any selected map point worldwide. Their free APIs provide on-demand bounded area coverage (250 NM and 500 km respectively), not a complete global snapshot. Do not pursue a receiver-dependent feed for this educational preview. Keep aircraft positions separate from commercial flight status, weather, NOTAM and journey-arrival evidence. No source should be called complete or operationally assured until measured against representative routes and airports, and accepted against explicit coverage/freshness thresholds.

**Commercial flight information**
- **AeroDataBox** is the selected optional provider for airline flight-number schedule/status. The current adapter consumes `/flights/number/{flightNumber}` and normalizes scheduled, revised, estimated and actual departure/arrival milestones; separate airport departure/arrival-board endpoints are not yet wired. Its documentation warns that live status is not available at every airport and coverage/quality markers must be inspected per airport. SJM preserves UTC timestamps and the provider's airport-local strings independently; the UI labels the two rather than converting an airport movement to the dispatcher's device timezone.
- The integration uses `/flights/number/{flightNumber}`; activation additionally requires the correct subscription gateway/key header, a commercial-use permission, and written confirmation that the intended customer-facing/downstream derived-work use is covered. API general-commercial-use rights and commercial B2B derived-work/sub-licensing rights are not assumed to be interchangeable.
- No AeroDataBox credential is configured by this change. With no licensed account the flight-status result is `NOT_CONFIGURED`, not an inferred timetable.
- OpenSky's historic flight endpoints can help with retrospective aircraft/airport movement research, but their batch update means they are not substituted for current airline schedule, gate, delay or cancellation feeds.

**Aviation weather**
- **AviationWeather.gov Data API** is integrated server-side for worldwide METAR and TAF observations/forecasts and the international SIGMET response. The service is not called directly from browsers (CORS is not permitted); requests use a descriptive User-Agent, a verified ICAO station code (resolved from the journey's IATA/ICAO code through OurAirports) and a five-minute application cache. Provider 204/no-data, rate-limit and outage responses remain explicit.
- Its documented service limit is 100 requests/minute and most endpoint queries return at most 400 entries. Global SIGMET results are presented as provider notices, not as route-intersection analysis or an automated threat assessment. The SJM route must not be labelled safe/unsafe from an unfiltered global list.
- The UI accepts a journey airport code as a three-letter IATA or four-letter ICAO identifier. SJM resolves the exact code against OurAirports; a unique ICAO match enables the METAR/TAF lookup, while an ambiguous or unknown code leaves the weather tile unrequested.

**Aeronautical reference and NOTAM authority**
- **OurAirports** provides public-domain airport reference data, updated nightly, but disclaims accuracy and fitness-for-use. SJM resolves exact IATA/ICAO identifiers from its `airports.csv` dataset, caches the index in each API process for 24 hours and caches provider download failures for 15 minutes. An API replica may perform its own daily refresh; this reference cache is not represented as a single shared feed. Multiple airports for one IATA code are returned as `AMBIGUOUS` and are never auto-selected. This lookup does not certify an airport, runway, station or navigation procedure.
- **open flightmaps (OFMA)** grants a royalty-free General Users License that includes commercial use, but regional coverage and quality vary, and the project states that its data is not certified for primary navigation. It is an optional supplementary aeronautical reference, not a clearance or NOTAM authority. No OFMA data is synced by this change.
- **KCAA AIM / Nairobi FIR** is the official local NOTAM and pre-flight briefing authority. KCAA says NOTAM/briefing access is granted through its online briefing request process. SJM links operators to the official AIM service; it does not scrape authenticated portals or manufacture NOTAMs.
- **EUROCONTROL MyEAD** is a candidate global system-to-system source for worldwide NOTAM and aeronautical data, subject to its Data User Agreement and any service/royalty charges. **EAD Basic is explicitly not for operational use** and is never ingested into SJM.
- No NOTAM source is marked live/available until an authorised operational data agreement or authenticated feed is implemented, tested and accepted. A missing NOTAM response is not evidence that no restrictions exist.

**Federation and product invariants**
- Each source has an independent status, timestamp, scope, licence, evidence class, error state and refresh policy. An unavailable source never becomes a blank-success tile. The UI's `multi_provider` indicator requires at least two aviation data providers to return usable records; the OurAirports reference lookup is counted separately and never treated as a live aviation feed.
- Open data is not assumed to mean unrestricted commercial reuse. ODbL/share-alike, attribution, derived-work, downstream display and retention obligations are recorded per source.
- Source datasets remain isolated in their own caches/read models where licences require it; the API response is a composed view, not an implicitly merged derivative database.
- No external feed directly changes SJM journey status, flight status, movement instructions, CPO/driver tasking, passenger custody or handover confirmation. An authorised human reviews consequential actions.
- The federated API response is not a certified flight-planning, dispatch, air-traffic-control or navigation service.

## API

### 3D airspace basemap configuration

The Cesium globe consumes an HTTPS XYZ **raster** tile template. OpenFreeMap's SJM styles are vector styles for MapLibre and are not interchangeable with this Cesium imagery provider.

For a dedicated hosted or self-managed raster source, configure these **build-time public** web variables:
- `VITE_SJM_AIRSPACE_TILE_URL` — HTTPS XYZ template containing `{z}`, `{x}` and `{y}`.
- `VITE_SJM_AIRSPACE_TILE_ATTRIBUTION` — visible source credit required by that provider.
- `VITE_SJM_AIRSPACE_TILE_ATTRIBUTION_URL` — optional HTTPS link to the provider's attribution/licence page.
- `VITE_SJM_AIRSPACE_TILE_MAX_ZOOM` — optional integer zoom ceiling from 0 to 22 (default 19).

The resolver rejects HTTP, credential-bearing URLs, incomplete XYZ templates and missing attribution. A rejected or absent configuration falls back visibly to the attributed OpenStreetMap public raster source; the UI exposes the fallback reason in the map element's data attributes. This fallback is suitable for development and controlled preview, **not a production availability commitment**. OSM's public tile servers are best-effort, have no SLA and require visible attribution and compliant caching; do not bulk-prefetch or build offline archives from that service. Choose a provider with terms appropriate to Sonalit's expected traffic or operate a properly provisioned tile service before production-scale release. Any token placed in a `VITE_*` variable is shipped to browsers: use only a provider-issued public, origin-restricted token, never a private server credential.

## Validation
Run pnpm --filter fleetops-backend test -- --runInBand and pnpm --filter @sonalit/web typecheck. CI also checks migrations, backend integration, OpenAPI drift, browser E2E, dependency audit and container build. Preview route delivery has been verified; authenticated operator walkthrough and post-merge runtime verification remain separate release gates.


## SJM evidence capture and custody

The SJM field workspace has an authenticated evidence-register API and online capture flow.

- GET /api/v1/sjm/journeys/:id/evidence lists records only after current tenant and journey-membership checks.
- POST /api/v1/sjm/journeys/:id/evidence/upload-url creates an UPLOAD_PENDING record and a short-lived private R2 PUT capability.
- POST /api/v1/sjm/journeys/:id/evidence/:evidenceId/renew-upload-url renews the capability for an existing pending record after the same journey and roster checks.
- POST /api/v1/sjm/journeys/:id/evidence/:evidenceId/commit verifies exact object metadata, content length, content type, supported file signature and server-computed SHA-256 before transitioning the row to VERIFIED.
- POST /api/v1/sjm/journeys/:id/evidence/:evidenceId/download-url issues a short-lived private download URL only for a verified record and logs the capability issuance.

The initial upload contract allows JPEG/PNG photographs, MP4 clips and PDF documents. Size limits are 20 MiB for images, 100 MiB for MP4 and 25 MiB for PDF. SVG and arbitrary file types are not accepted. The browser never receives R2 credentials or a public object URL. R2 PUTs use the atomic If-None-Match: * condition so a valid upload capability cannot overwrite an existing object key; ambiguous retries must pass server-side object verification before the UI can report success. See Cloudflare's [R2 conditional PutObject documentation](https://developers.cloudflare.com/r2/api/s3/extensions/).

Captured timestamps supplied by a browser are unverified device time. Optional location is requested only after an explicit user action and is recorded as BROWSER_GEOLOCATION_UNVERIFIED, with reported accuracy; it is not GPS proof, background tracking or independent verification. A successful upload transfer is not server acceptance until commit returns VERIFIED.

**Operational dependencies and limitations**
- SJM evidence storage uses only the dedicated server-side variables `SJM_R2_ACCOUNT_ID`, `SJM_R2_ACCESS_KEY`, `SJM_R2_SECRET_KEY` and `SJM_R2_BUCKET`. The evidence adapter does not fall back to the application-wide `R2_*` variables and fails closed when the dedicated configuration is absent. The SJM access key and secret must each be different from the generic application `R2_ACCESS_KEY` and `R2_SECRET_KEY`; the adapter rejects either reused value. Provision a bucket-scoped keypair whose permissions cover only the dedicated evidence bucket; do not reuse account-wide or Guardian/convoy media credentials. Actual R2 API-token permissions still require owner/admin verification outside this PR.
- Provision a **separate private R2 bucket exclusively for SJM evidence**. Do not use `sonalit-convoy-photos`: its existing Cloudflare configuration has active public custom domains. Keep both custom-domain and managed `r2.dev` public access disabled for the dedicated SJM bucket. The code explicitly rejects the known shared public bucket and rejects an SJM bucket name that matches the legacy `R2_BUCKET` setting.
- Configure bucket CORS only for the exact approved Sonalit application origins and `PUT`; allow the signed request headers `Content-Type`, `If-None-Match`, `x-amz-meta-evidence-id` and `x-amz-meta-journey-id`. Expose no wildcard origin and no unnecessary methods. Browser PUT fails closed until the dedicated bucket and CORS policy are provisioned and verified.
- No SJM bucket or SJM-specific credentials are provisioned by this PR. The existing production Railway service currently exposes only the generic `R2_*` variable names to this review; OAuth redaction prevents confirmation of their values. This is not evidence that the required `SJM_R2_*` variables exist.
- The current field evidence upload is online-only. Media blobs do not yet have their own durable offline outbox, resumable/multipart workflow or background transfer.
- The evidence record and custody event schema are tenant-scoped with FORCE RLS. The current capture API records creation, verification, rejection and secure-download-capability issuance. A full review UI, retention scheduler, legal hold, external transfer controls and independent custody/audit assessment remain future work.
- Presigned download URLs remain usable until their short expiry even if a user's membership is revoked immediately after issuance; the URL is limited to 120 seconds. Do not distribute them in general mission messages or client notifications.

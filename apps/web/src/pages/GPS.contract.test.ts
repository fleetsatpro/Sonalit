import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { getGpsAlertCoordinate } from '../features/live-fleet/components/GpsOperationalAlertRail.js';
import { fmtHealthAge, isHealthTimestampStale } from '../features/live-fleet/components/DetailCard.js';

const page = readFileSync(new URL('./GPS.tsx', import.meta.url), 'utf8');
const status = readFileSync(new URL('../features/live-fleet/components/StatusStrip.tsx', import.meta.url), 'utf8');
const register = readFileSync(new URL('../features/live-fleet/components/VehiclePanel.tsx', import.meta.url), 'utf8');
const map = readFileSync(new URL('../features/live-fleet/components/FleetMap.tsx', import.meta.url), 'utf8');
const styles = readFileSync(new URL('../features/live-fleet/styles/gps-command.css', import.meta.url), 'utf8');
const markers = readFileSync(new URL('../lib/operationalMapMarkers.ts', import.meta.url), 'utf8');
const detail = readFileSync(new URL('../features/live-fleet/components/DetailCard.tsx', import.meta.url), 'utf8');
const alertRail = readFileSync(new URL('../features/live-fleet/components/GpsOperationalAlertRail.tsx', import.meta.url), 'utf8');
const convoyPanel = readFileSync(new URL('../features/live-fleet/components/ConvoyIntegrityPanel.tsx', import.meta.url), 'utf8');

describe('GPS operations workspace contract', () => {
  it('derives the selected detail record from the latest fleet snapshot', () => {
    expect(page).toContain('const selected = useMemo(');
    expect(page).toContain('allVehicles.find(vehicle => vehicle.id === selectedId)');
    expect(page).not.toContain('useState<LiveVehicle | null>');
  });

  it('counts only validated coordinates and clearly discloses units without a fix', () => {
    expect(page).toContain('function validPosition(vehicle: LiveVehicle): boolean');
    expect(page).toContain('const visiblePositionedCount = useMemo(');
    expect(page).toContain('const visibleNoFixCount = filteredVehicles.length - visiblePositionedCount');
    expect(page).toContain('validPosition(vehicle)');
    expect(page).toContain('no valid coordinate and are not plotted');
  });

  it('uses explicit feed health and never labels every page load as live', () => {
    expect(page).toContain('gpsSyncAgeSeconds > 45');
    expect(page).toContain("gpsError ? 'error' : gpsSyncStale || isDegraded || auxiliaryError ? 'warning' : gpsLastSyncAt ? 'available' : 'waiting'");
    expect(page).toContain("? 'GPS feed degraded'");
    expect(page).toContain("? 'GPS snapshot is stale'");
    expect(page).toContain('Waiting for first GPS sync');
    expect(page).toContain('Last confirmed');
    expect(page).not.toContain('LIVE FLEET</span>');
  });

  it('keeps status filtering accessible without a one-second React clock update', () => {
    expect(status).toContain('aria-pressed={selected}');
    expect(status).toContain('role="group"');
    expect(status).not.toContain('setInterval');
  });

  it('sends one search and status-filtered fleet snapshot to both map and manifest', () => {
    expect(page).toContain('const filteredVehicles = useMemo(() => filteredGroups.flatMap(group => group.vehicles), [filteredGroups])');
    expect(page).toContain('groups={manifestGroups}');
    expect(page).toContain('vehicles={filteredVehicles}');
    expect(page).toContain('onVisibleVehiclesChange={handleVisibleVehiclesChange}');
  });

  it('lets the operator scope the manifest to the current map viewport without losing all-fleet access', () => {
    expect(page).toContain('const [syncListToMap, setSyncListToMap] = useState(true)');
    expect(page).toContain('const mapVisibleIdSet = useMemo(() => mapVisibleIds ? new Set(mapVisibleIds) : null, [mapVisibleIds])');
    expect(page).toContain('mapVisibleIdSet.has(vehicle.id)');
    expect(page).toContain('syncToMap={syncListToMap}');
    expect(page).toContain('onToggleSyncToMap={() => setSyncListToMap(enabled => !enabled)}');
  });

  it('provides a whole-fleet recovery action that clears search and status filters', () => {
    expect(page).toContain("setStatusFilter('all')");
    expect(page).toContain("setSearch('')");
    expect(page).toContain('setFitToFleetRevision(revision => revision + 1)');
    expect(page).toContain('fitToFleetRevision={fitToFleetRevision}');
  });

  it('keeps valid-coordinate coverage distinct from filtered and unpositioned units', () => {
    expect(page).toContain('const visibleNoFixCount = filteredVehicles.length - visiblePositionedCount');
    expect(page).toContain('<small>FIXED</small>');
    expect(page).toContain('<small>UNPLACED</small>');
  });

  it('switches the manifest between regional summaries and individual units by map zoom', () => {
    expect(page).toContain('buildRegionalFleetSummaries(inMapArea, mapViewport.zoom)');
    expect(page).toContain('mapViewport.zoom > 7.0');
    expect(page).toContain('regionalSummaries={regionalSummaries}');
    expect(page).toContain('onZoomToRegion={handleZoomToRegion}');
  });

  it('saves and restores named workspaces with map camera and operational filters', () => {
    expect(page).toContain("sonalit:gps-workspaces:v1");
    expect(page).toContain('center: mapViewport.center');
    expect(page).toContain('zoom: mapViewport.zoom');
    expect(page).toContain('statusFilter');
    expect(page).toContain('syncListToMap');
    expect(page).toContain('cameraRequest={cameraRequest}');
    expect(page).toContain('gps-console__workspace-popover');
    expect(page).toContain('onClick={saveWorkspace}');
    expect(page).toContain('Save view');
  });

  it('saves and restores basemap and overlay configuration with each named workspace', () => {
    expect(page).toContain('mapSettings?: FleetMapSettings');
    expect(page).toContain('mapSettings,');
    expect(page).toContain('const restoredMapSettings = workspace.mapSettings ?? DEFAULT_GPS_MAP_SETTINGS');
    expect(page).toContain('mapSettingsRequest={mapSettingsRequest}');
    expect(page).toContain('onMapSettingsChange={handleMapSettingsChange}');
  });

  it('keeps expensive world-context enrichment opt-in on the GPS map', () => {
    expect(map).toContain('useState(false)');
  });

  it('keeps the map as the main work surface and moves saved views off the permanent header stack', () => {
    expect(page).toContain('gps-console__body');
    expect(page).toContain('gps-console__workspace-popover');
    expect(page).not.toContain('gps-console__readout');
    expect(page).not.toContain('gps-console__status-wrap');
    expect(page).not.toContain('gps-console__workspace-bar');
  });

  it('keeps the counted status filters beside the register they control', () => {
    expect(register).toContain("import StatusStrip from './StatusStrip.js'");
    expect(register).toContain('counts: StatusCounts');
    expect(register).toContain('activeStatus:');
    expect(register).toContain('onStatusFilter:');
    expect(register).toContain('<StatusStrip counts={counts} active={activeStatus} onFilter={onStatusFilter} />');
  });

  it('keeps the coordinate readout separate from the map control dock and emergency overlays', () => {
    expect(styles).toContain('.gps-console .spatial-map-surface[data-spatial-surface="fleet-2d"] .fleet-map-control-dock{\n  left:auto;\n  right:14px;');
    expect(styles).toContain('max-width:calc(100% - var(--gps-panel-width) - 270px);');
    expect(styles).toContain('transform:none;');
    expect(styles).toContain('left:7px;right:7px;bottom:7px;max-width:calc(100% - 14px);transform:none');
    expect(styles).toContain('.gps-console .fleet-map-coordinate{');
    expect(styles).toContain('left:calc(var(--gps-panel-width) + 27px);');
    expect(styles).toContain('.gps-console__empty-state{');
    expect(styles).toContain('bottom:151px;');
  });

  it('uses a compact field-control masthead and a full-bleed map stage', () => {
    expect(page).toContain('gps-console__metrics');
    expect(page).toContain('MOVEMENT INTELLIGENCE');
    expect(page).toContain('LIVE GEOSPATIAL / 01');
    expect(styles).toContain('.gps-console__map-region{\n  position:absolute;\n  inset:0;');
    expect(styles).toContain('.gps-console__sidebar{\n  position:absolute;');
  });

  it('keeps the map legend explicit and the map surface visually instrumented', () => {
    expect(page).toContain('gps-console__map-legend');
    expect(page).toContain('mapLayerLabel');
    expect(styles).toContain('--gps-accent:var(--p-orange,#f97316)');
    expect(styles).toContain('var(--d-font');
    expect(styles).toContain('.gps-console__map-legend');
  });

  it('keeps GPS map labels readable at street zoom without changing marker data semantics', () => {
    expect(markers).toContain('sml-device-marker[data-profile="gps"] .sml-device-marker__identity{font-size:12px}');
    expect(markers).toContain('sml-device-marker[data-profile="gps"][data-labels="true"] .sml-device-marker__identity{font-size:12px}');
    expect(markers).toContain('sml-device-marker[data-profile="gps"][data-labels="true"] .sml-device-marker__detail{font-size:11px}');
    expect(markers).toContain('sml-device-marker[data-profile="gps"][data-labels="true"] .sml-device-marker__label{opacity:1;visibility:visible;transform:translateY(-50%)}');
    expect(markers).toContain('max-width:min(190px,52vw)');
  });

  it('gives GPS vehicles and Guardian officers distinct operational map symbols', () => {
    expect(markers).toContain('GPS PROFILE / SYMBOL PASS 02');
    expect(markers).toContain('[data-profile="gps"][data-density="regional"] .sml-device-marker__icon-shell');
    expect(markers).toContain('[data-kind="guardian"][data-density="regional"]');
    expect(markers).toContain('sml-device-marker__bearing');
    expect(markers).toContain('sml-gps-selected-ring');
    expect(markers).toContain('[data-state="sos"] .sml-device-marker__ring');
  });

  it('uses the second-pass instrument hierarchy rather than rounded dashboard chrome', () => {
    expect(styles).toContain('GPS LIVE / CONTROL SURFACE — PASS 02');
    expect(styles).toContain('min-height:62px;');
    expect(styles).toContain('background:rgba(5,11,20,.96)');
    expect(styles).toContain('border-radius:0');
  });

  it('keeps the selected-unit details aligned with GPS Live', () => {
    expect(detail).toContain('gps-detail-card__header');
    expect(detail).toContain('gps-detail-card__metrics');
    expect(detail).toContain('gps-detail-card__health');
    expect(detail).toContain('gps-detail-card__actions');
    expect(detail).toContain('gps-detail-card__voice-notes');
    expect(detail).toContain('gps-detail-card__captures');
  });

  it('loads unresolved organisation-scoped alerts and refreshes from the existing realtime channel', () => {
    expect(alertRail).toContain("['gps-operational-alerts', orgId]");
    expect(alertRail).toContain("params: { limit: 100, resolved: 'false' }");
    expect(alertRail).toContain("throw new Error('invalid_alerts_payload')");
    expect(alertRail).toContain("if (!Array.isArray(rows))");
    expect(alertRail).toContain("event.type === 'alert.new'");
    expect(alertRail).toContain('acknowledge');
    expect(alertRail).toContain('ALERT SERVICE UNAVAILABLE');
    expect(alertRail).toContain('NO UNRESOLVED ALERTS');
    expect(alertRail).toContain('SHOWING LAST CONFIRMED QUEUE');
    expect(alertRail).toContain('ACKNOWLEDGEMENT NOT CONFIRMED');
    expect(alertRail).toContain('acknowledge.isError &&');
    expect(styles).toContain('.gps-alert-rail__ack-error');
  });

  it('normalises database decimal coordinate strings before focusing an alert on the map', () => {
    expect(getGpsAlertCoordinate({ lat: '-1.286389', lng: '36.817223' })).toEqual([36.817223, -1.286389]);
    expect(getGpsAlertCoordinate({ lat: 0, lng: 180 })).toEqual([180, 0]);
    expect(getGpsAlertCoordinate({ lat: 91, lng: 36 })).toBeNull();
    expect(getGpsAlertCoordinate({ lat: '-1.2', lng: 'not-a-coordinate' })).toBeNull();
    expect(getGpsAlertCoordinate({ lat: ' ', lng: '36' })).toBeNull();
    expect(getGpsAlertCoordinate({ lat: null, lng: 36 })).toBeNull();
  });

  it('clears conflicting manifest filters before locating an alert-linked unit', () => {
    expect(page).toContain('const handleLocateAlert = useCallback((alert: GpsOperationalAlert) => {');
    expect(page).toContain("setStatusFilter('all')");
    expect(page).toContain("setSearch('')");
    expect(page).toContain('getGpsAlertCoordinate(alert)');
    expect(page).toContain('<GpsOperationalAlertRail onLocate={handleLocateAlert} />');
  });

  it('distinguishes realtime push connectivity from a working REST GPS polling path', () => {
    expect(page).toContain('getSnapshot as getConnectivitySnapshot');
    expect(page).toContain('subscribe as subscribeConnectivity');
    expect(page).toContain("PUSH {realtimeConnected ? 'CONNECTED' : 'DISCONNECTED · POLL ACTIVE'}");
    expect(page).toContain("'GPS snapshot current'");
  });

  it('treats invalid or future device-health timestamps as stale instead of inventing an age', () => {
    const now = Date.parse('2026-12-28T12:00:00.000Z');
    expect(isHealthTimestampStale(null, now)).toBe(true);
    expect(isHealthTimestampStale('not-a-date', now)).toBe(true);
    expect(isHealthTimestampStale('2026-12-28T11:45:00.000Z', now)).toBe(false);
    expect(isHealthTimestampStale('2026-12-28T10:00:00.000Z', now)).toBe(true);
    expect(isHealthTimestampStale('2026-12-28T13:00:00.000Z', now)).toBe(true);
    expect(fmtHealthAge('not-a-date', now)).toBe('timestamp invalid');
    expect(fmtHealthAge('2026-12-28T13:00:00.000Z', now)).toBe('clock skew');
  });

  it('uses service-acceptance wording rather than claiming device command delivery', () => {
    expect(detail).toContain('Capture command accepted by service — awaiting device upload');
    expect(detail).toContain('Alert command accepted by service — device acknowledgement pending');
    expect(detail).toContain('Message command accepted by service — device acknowledgement pending');
    expect(detail).not.toContain('Message delivered to device');
    expect(detail).not.toContain('Alert sent to device');
  });

  it('does not use previous tenant alert data as placeholder content during an organisation switch', () => {
    expect(alertRail).toContain('enabled: !!orgId');
    expect(alertRail).not.toContain('placeholderData: previous => previous');
    expect(alertRail).toContain('ORGANISATION SCOPE UNAVAILABLE');
  });

  it('uses canonical server corridor evaluation and keeps missing-route state explicit', () => {
    expect(convoyPanel).toContain('/convoys/${convoyId}/corridor');
    expect(convoyPanel).toContain("throw new Error('invalid_corridor_payload')");
    expect(convoyPanel).toContain("throw new Error('invalid_deviation_history_payload')");
    expect(convoyPanel).toContain('member.status === \'off_route\'');
    expect(convoyPanel).toContain('member.status === \'behind\'');
    expect(convoyPanel).toContain('member.status === \'ahead\'');
    expect(convoyPanel).toContain('NO PLANNED ROUTE CORRIDOR');
    expect(convoyPanel).toContain('Convoy positions are not scored against an assumed route');
    expect(convoyPanel).toContain('CORRIDOR SERVICE UNAVAILABLE');
    expect(convoyPanel).toContain('last_fix_at');
    expect(convoyPanel).toContain('position_state');
    expect(convoyPanel).toContain('CONF ');
    expect(convoyPanel).toContain('X-TRACK');
    expect(convoyPanel).toContain('fix_count ?? 0) === 0');
    expect(convoyPanel).toContain("position_state === 'stale' ? 'LAST' : 'FOCUS'");
    expect(convoyPanel).toContain('function memberTone(member: ConvoyMemberPosition)');
    expect(convoyPanel).not.toContain('CorridorMember');
    expect(convoyPanel).toContain("member.status === 'no_fix'");
    expect(convoyPanel).toContain("'UNAVAILABLE' : corridorQuery.isFetching");
    expect(convoyPanel).toContain("OPERATIONAL SCOPE UNAVAILABLE");
    expect(convoyPanel).toContain("corridorQuery.data?.config.corridor_km == null ? 'N/A'");
    expect(convoyPanel).toContain("corridorQuery.data?.risk?.exposed_km == null ? 'N/A'");
    expect(convoyPanel).toContain("corridorQuery.data?.risk?.available === false ? 'UNAVAILABLE'");
    expect(convoyPanel).toContain('ROUTE RISK ASSESSMENT UNAVAILABLE · EXPOSURE UNVERIFIED');
    expect(convoyPanel).toContain('corridorQuery.data?.risk?.available === true && corridorQuery.data.risk.blocked');
  });

  it('replays recorded convoy device fixes and labels them separately from current live markers', () => {
    expect(convoyPanel).toContain('/corridor/replay');
    expect(convoyPanel).toContain("throw new Error('invalid_replay_payload')");
    expect(convoyPanel).toContain('params: { hours: replayHours, frames: 90 }');
    expect(convoyPanel).toContain('Scrub historical convoy movement');
    expect(convoyPanel).toContain('HISTORICAL FIXES · LIVE DEVICE MARKERS REMAIN DISTINCT');
    expect(convoyPanel).toContain('setTimeout(() => setFrameIndex');
    expect(map).toContain('gps-selected-convoy-route');
    expect(map).toContain('gps-convoy-replay-positions');
    expect(map).toContain('gps-convoy-replay-labels');
    expect(map).toContain('Historical fixes use their own symbol treatment and never replace live device markers');
  });

  it('keeps convoy route and historical overlays scoped to the selected convoy on GPS Live', () => {
    expect(page).toContain('selected?.convoy_id && <ConvoyIntegrityPanel');
    expect(page).toContain('convoyRoute={convoyRoute}');
    expect(page).toContain('convoyReplayPositions={convoyReplayPositions}');
    expect(page).toContain('handleFitConvoyRoute');
    expect(page).toContain('handleLocateConvoyMember');
    expect(page).toContain('onLocateMember={handleLocateConvoyMember}');
    expect(page).toContain('setConvoyRoute([])');
    expect(page).toContain('setConvoyReplayPositions(null)');
  });

  it('reflows the instrument masthead and map workspace for tablet widths', () => {
    expect(styles).toContain('@media(max-width:1119px)');
    expect(styles).toContain('grid-template-columns:minmax(0,1fr) auto');
    expect(styles).toContain('.gps-console__mobile-switch{');
    expect(styles).toContain('.gps-console__sidebar[data-mobile-visible="true"]{display:flex}');
  });
});

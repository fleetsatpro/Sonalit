import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const page = readFileSync(new URL('./GPS.tsx', import.meta.url), 'utf8');
const status = readFileSync(new URL('../features/live-fleet/components/StatusStrip.tsx', import.meta.url), 'utf8');
const map = readFileSync(new URL('../features/live-fleet/components/FleetMap.tsx', import.meta.url), 'utf8');

describe('GPS operations workspace contract', () => {
  it('derives the selected detail record from the latest fleet snapshot', () => {
    expect(page).toContain('const selected = useMemo(');
    expect(page).toContain('allVehicles.find(vehicle => vehicle.id === selectedId)');
    expect(page).not.toContain('useState<LiveVehicle | null>');
  });

  it('counts only validated coordinates as positioned and discloses units without a fix', () => {
    expect(page).toContain('function validPosition(vehicle: LiveVehicle): boolean');
    expect(page).toContain('const noFixCount = allVehicles.length - positionedCount');
    expect(page).toContain('NOT PLACED ON MAP');
  });

  it('uses explicit feed health and never labels every page load as live', () => {
    expect(page).toContain('gpsSyncAgeSeconds > 45');
    expect(page).toContain("gpsError ? 'error' : gpsSyncStale || isDegraded || auxiliaryError ? 'warning' : gpsLastSyncAt ? 'available' : 'waiting'");
    expect(page).toContain('GPS SNAPSHOT STALE');
    expect(page).toContain('GPS SYNC HEALTHY');
    expect(page).toContain("gpsLastSyncAt ? 'available' : 'waiting'");
    expect(page).toContain('AWAITING FIRST GPS SYNC');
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
    expect(page).toContain('WITH VALID COORDINATES');
  });

  it('switches the manifest between regional summaries and individual units by map zoom', () => {
    expect(page).toContain('buildRegionalFleetSummaries(inMapArea, mapViewport.zoom)');
    expect(page).toContain('mapViewport.zoom > 9.05');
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
    expect(page).toContain('SAVE VIEW');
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
});

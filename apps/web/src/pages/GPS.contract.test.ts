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
    expect(page).toContain("gpsError ? 'error' : isDegraded || auxiliaryError ? 'warning' : gpsLastSyncAt ? 'available' : 'waiting'");
    expect(page).toContain('POSITION FEED AVAILABLE');
    expect(page).toContain("gpsLastSyncAt ? 'available' : 'waiting'");
    expect(page).toContain('AWAITING FIRST GPS SYNC');
    expect(page).not.toContain('LIVE FLEET</span>');
  });

  it('keeps status filtering accessible without a one-second React clock update', () => {
    expect(status).toContain('aria-pressed={selected}');
    expect(status).toContain('role="group"');
    expect(status).not.toContain('setInterval');
  });

  it('sends the same filtered fleet collection to both the manifest and map', () => {
    expect(page).toContain('const visibleVehicles = useMemo(() => visibleGroups.flatMap(group => group.vehicles), [visibleGroups])');
    expect(page).toContain('groups={visibleGroups}');
    expect(page).toContain('vehicles={visibleVehicles}');
  });

  it('keeps valid-coordinate coverage distinct from filtered and unpositioned units', () => {
    expect(page).toContain('const visibleNoFixCount = visibleVehicles.length - visiblePositionedCount');
    expect(page).toContain('WITH VALID COORDINATES');
  });

  it('keeps expensive world-context enrichment opt-in on the GPS map', () => {
    expect(map).toContain('useState(false)');
  });
});

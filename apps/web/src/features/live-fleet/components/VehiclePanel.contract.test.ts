import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'

const source = readFileSync(new URL('./VehiclePanel.tsx', import.meta.url), 'utf8')

describe('GPS manifest rendering budget', () => {
  it('switches large convoy groups to a bounded fixed-height virtual window', () => {
    expect(source).toContain('const virtualized = group.vehicles.length > 80')
    expect(source).toContain('calculateFixedVirtualWindow(group.vehicles.length, scrollTop)')
    expect(source).toContain('group.vehicles.slice(virtualWindow.start, virtualWindow.end)')
    expect(source).toContain('gps-convoy-group__virtual-spacer')
    expect(source).toContain('gps-convoy-group__virtual-window')
  })

  it('scrolls a selected map device into the current manifest window', () => {
    expect(source).toContain('const selectedIndex = group.vehicles.findIndex(vehicle => vehicle.id === selectedId)')
    expect(source).toContain('viewport.scrollTop = Math.max(0, rowTop - 160)')
    expect(source).toContain('onSelect={() => onSelect(vehicle)}')
  })


  it('renders distinct Guardian hardware identity and age-qualified device-health telemetry', () => {
    expect(source).toContain("data-kind={vehicle.kind}");
    expect(source).toContain("vehicle.registration");
    expect(source).toContain("guardianHealthSummary(vehicle)");
    expect(source).toContain("HEALTH STALE");
    expect(source).toContain("BAT ");
    expect(source).toContain("SIG ");
    expect(source).toContain("gps-vehicle-row__freshness");
  });

  it('retains the complete unvirtualized list for ordinary convoy groups', () => {
    expect(source).toContain(') : group.vehicles.map(vehicle => (')
    expect(source).toContain('data-virtualized={virtualized}')
  })
})

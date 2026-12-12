import { describe, expect, it } from 'vitest'
import { buildRegionalFleetSummaries, calculateFixedVirtualWindow, selectDetailedGpsMarkerCandidates } from './fleetViewportModel.js'
import type { LiveVehicle } from '../types/fleet.js'

function vehicle(id: number, lat: number, lng: number, options: Partial<LiveVehicle> = {}): LiveVehicle {
  return {
    id: 'unit-' + id,
    registration: 'UNIT-' + id,
    convoy_id: null,
    convoy_name: null,
    status: 'move',
    lat,
    lng,
    speed_kmh: 48,
    heading: 90,
    last_ping_at: null,
    last_seen_at: null,
    accuracy_m: null,
    secondsAgo: 8,
    panic_active: false,
    location_desc: '',
    kind: 'vehicle',
    battery_level: null,
    signal_strength: null,
    health_recorded_at: null,
    officer_name: null,
    officer_phone: null,
    ...options,
  }
}

describe('zoom-adaptive fleet regional summaries', () => {
  it('groups nearby devices into coarse areas when zoomed out', () => {
    const units = [
      vehicle(1, -1.28, 36.81),
      vehicle(2, -1.31, 36.84),
      vehicle(3, -1.22, 36.77),
    ]
    const summaries = buildRegionalFleetSummaries(units, 3)
    expect(summaries).toHaveLength(1)
    expect(summaries[0]?.total).toBe(3)
    expect(summaries[0]?.vehicles).toBe(3)
  })

  it('reveals more granular areas as map zoom increases', () => {
    const units = [vehicle(1, -1.28, 36.81), vehicle(2, 0.45, 39.66)]
    const broad = buildRegionalFleetSummaries(units, 3)
    const close = buildRegionalFleetSummaries(units, 8)
    expect(close.length).toBeGreaterThanOrEqual(broad.length)
    expect(close.reduce((sum, area) => sum + area.total, 0)).toBe(2)
  })

  it('preserves device-kind and operational-status counts and prioritises SOS', () => {
    const units = [
      vehicle(1, -1.28, 36.81, { kind: 'vehicle', status: 'move' }),
      vehicle(2, -1.29, 36.82, { kind: 'guardian', status: 'sos', panic_active: true }),
      vehicle(3, -1.3, 36.83, { kind: 'vehicle', status: 'idle' }),
    ]
    const area = buildRegionalFleetSummaries(units, 3)[0]!
    expect(area.total).toBe(3)
    expect(area.vehicles).toBe(2)
    expect(area.guardians).toBe(1)
    expect(area.moving).toBe(1)
    expect(area.idle).toBe(1)
    expect(area.sos).toBe(1)
  })

  it('never invents a location for records without valid coordinates', () => {
    const units = [
      vehicle(1, -1.28, 36.81),
      vehicle(2, 999, 999),
      vehicle(3, Number.NaN, 36.81),
    ]
    expect(buildRegionalFleetSummaries(units, 3).reduce((sum, area) => sum + area.total, 0)).toBe(1)
  })

  it('handles a 25,000-unit synthetic fleet without dropping positioned records', () => {
    const units = Array.from({ length: 25_000 }, (_, index) => {
      const lat = -4 + ((index * 37) % 900) / 100
      const lng = 28 + ((index * 53) % 1400) / 100
      return vehicle(index, lat, lng)
    })
    const start = performance.now()
    const summaries = buildRegionalFleetSummaries(units, 5)
    const elapsedMs = performance.now() - start
    console.info('[GPS PERF] 25,000 device fixes → ' + summaries.length + ' regional cells in ' + elapsedMs.toFixed(1) + 'ms')
    expect(summaries.reduce((sum, area) => sum + area.total, 0)).toBe(25_000)
    expect(summaries.length).toBeGreaterThan(0)
    expect(elapsedMs).toBeLessThan(1500)
  })
})

describe('bounded detailed GPS marker selection', () => {
  it('keeps selected and SOS units before routine HTML markers', () => {
    const units = [
      ...Array.from({ length: 100 }, (_, index) =>
        vehicle(index, -1.2 + index / 1000, 36.8, { status: 'move' })),
      vehicle(101, -1.3, 36.8, { status: 'sos', panic_active: true }),
      vehicle(102, -1.4, 36.8, { status: 'idle' }),
    ]
    const selected = 'unit-102'
    const markers = selectDetailedGpsMarkerCandidates(units, selected, 12)
    expect(markers).toHaveLength(12)
    expect(markers[0]?.id).toBe(selected)
    expect(markers[1]?.id).toBe('unit-101')
  })

  it('never exceeds the DOM marker budget for a high-density city view', () => {
    const units = Array.from({ length: 25_000 }, (_, index) =>
      vehicle(index, -1.35 + (index % 100) / 10000, 36.8 + (index % 130) / 10000, {
        status: index % 23 === 0 ? 'sos' : index % 3 === 0 ? 'move' : 'idle',
        panic_active: index % 23 === 0,
      }))
    const start = performance.now()
    const markers = selectDetailedGpsMarkerCandidates(units, 'unit-24999', 72)
    const elapsedMs = performance.now() - start
    console.info('[GPS PERF] 25,000 visible fixes → ' + markers.length + ' rich DOM markers in ' + elapsedMs.toFixed(1) + 'ms')
    expect(markers).toHaveLength(72)
    expect(markers[0]?.id).toBe('unit-24999')
    expect(markers.length).toBeLessThanOrEqual(72)
    expect(elapsedMs).toBeLessThan(1500)
  })
})

describe('virtualized fleet manifest window', () => {
  it('mounts a bounded overscanned window for a 25,000-unit convoy', () => {
    const window = calculateFixedVirtualWindow(25_000, 1_000_000)
    expect(window.start).toBeGreaterThan(0)
    expect(window.end - window.start).toBeLessThanOrEqual(16)
    expect(window.offset).toBe(window.start * 80)
    expect(window.totalHeight).toBe(2_000_000)
  })

  it('handles top, bottom and invalid scroll positions safely', () => {
    const top = calculateFixedVirtualWindow(20, 0)
    const bottom = calculateFixedVirtualWindow(20, 99_999)
    const invalid = calculateFixedVirtualWindow(Number.NaN, Number.NaN)
    const shrunkAfterSearch = calculateFixedVirtualWindow(10, 99_999)
    expect(top.start).toBe(0)
    expect(top.end).toBe(16)
    expect(bottom.end).toBe(20)
    expect(shrunkAfterSearch.start).toBeLessThan(10)
    expect(shrunkAfterSearch.end).toBe(10)
    expect(invalid).toEqual({ start: 0, end: 0, offset: 0, totalHeight: 0 })
  })
})

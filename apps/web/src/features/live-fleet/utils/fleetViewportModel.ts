import type { LiveVehicle } from '../types/fleet.js'

export interface FleetRegionSummary {
  id: string
  label: string
  center: [number, number]
  bounds: [[number, number], [number, number]]
  total: number
  vehicles: number
  guardians: number
  moving: number
  idle: number
  stopped: number
  offline: number
  sos: number
}

function hasPosition(vehicle: LiveVehicle): boolean {
  return vehicle.lat != null && vehicle.lng != null &&
    Number.isFinite(vehicle.lat) && Number.isFinite(vehicle.lng) &&
    vehicle.lat >= -90 && vehicle.lat <= 90 &&
    vehicle.lng >= -180 && vehicle.lng <= 180
}

function coordinateLabel(value: number, positive: string, negative: string): string {
  return Math.abs(value).toFixed(1) + '°' + (value >= 0 ? positive : negative)
}

/**
 * Build truthful, zoom-adaptive geographic summaries for the GPS manifest.
 * Cell sizes are deliberately approximate and labelled as grid areas rather
 * than being presented as administrative regions or named cities.
 */
export function buildRegionalFleetSummaries(
  vehicles: readonly LiveVehicle[],
  zoom: number,
): FleetRegionSummary[] {
  const cellDegrees = zoom < 3.5 ? 8 : zoom < 5.5 ? 3 : 1.25
  const buckets = new Map<string, FleetRegionSummary>()

  for (const vehicle of vehicles) {
    if (!hasPosition(vehicle)) continue

    const latitude = vehicle.lat!
    const longitude = vehicle.lng!
    const row = Math.floor((latitude + 90) / cellDegrees)
    const south = -90 + row * cellDegrees
    const gridLatitude = south + cellDegrees / 2
    // All positions in one latitude row share the same longitude width, so
    // cell IDs and map bounds cannot drift based on insertion order.
    const longitudeStep = cellDegrees / Math.max(0.3, Math.cos(gridLatitude * Math.PI / 180))
    const column = Math.floor((longitude + 180) / longitudeStep)
    const id = row + ':' + column
    let summary = buckets.get(id)

    if (!summary) {
      const west = -180 + column * longitudeStep
      const north = Math.min(90, south + cellDegrees)
      const east = Math.min(180, west + longitudeStep)
      const centerLat = (south + north) / 2
      const centerLng = (west + east) / 2
      summary = {
        id,
        label: coordinateLabel(centerLat, 'N', 'S') + ' · ' + coordinateLabel(centerLng, 'E', 'W'),
        center: [centerLng, centerLat],
        bounds: [[west, south], [east, north]],
        total: 0,
        vehicles: 0,
        guardians: 0,
        moving: 0,
        idle: 0,
        stopped: 0,
        offline: 0,
        sos: 0,
      }
      buckets.set(id, summary)
    }

    summary.total += 1
    if (vehicle.kind === 'guardian') summary.guardians += 1
    else summary.vehicles += 1
    if (vehicle.status === 'move') summary.moving += 1
    else if (vehicle.status === 'idle') summary.idle += 1
    else if (vehicle.status === 'stop') summary.stopped += 1
    else if (vehicle.status === 'offline') summary.offline += 1
    if (vehicle.status === 'sos' || vehicle.panic_active) summary.sos += 1
  }

  return [...buckets.values()].sort((a, b) =>
    b.sos - a.sos || b.moving - a.moving || b.total - a.total || a.label.localeCompare(b.label)
  )
}

/**
 * Select a bounded set of rich HTML markers for the visible map.
 * MapLibre's clustered/vector layers remain the representation for every
 * positioned device; DOM is reserved for operator focus and priority cues.
 */
export function selectDetailedGpsMarkerCandidates(
  vehicles: readonly LiveVehicle[],
  selectedId: string | null,
  limit = 72,
): LiveVehicle[] {
  const boundedLimit = Math.max(0, Math.min(256, Math.floor(limit)))
  if (boundedLimit === 0 || vehicles.length === 0) return []
  const priority = (vehicle: LiveVehicle): number => {
    if (vehicle.id === selectedId) return 0
    if (vehicle.panic_active || vehicle.status === 'sos') return 1
    if (vehicle.status === 'move') return 2
    if (vehicle.status === 'idle') return 3
    if (vehicle.status === 'stop') return 4
    return 5
  }
  return vehicles
    .map((vehicle, index) => ({ vehicle, index, priority: priority(vehicle) }))
    .sort((a, b) => a.priority - b.priority || a.index - b.index)
    .slice(0, boundedLimit)
    .map(item => item.vehicle)
}


export interface FixedVirtualWindow {
  start: number
  end: number
  offset: number
  totalHeight: number
}

/** Fixed-row windowing for large manifest groups; mounts only visible rows plus overscan. */
export function calculateFixedVirtualWindow(
  total: number,
  scrollTop: number,
  rowHeight = 80,
  viewportHeight = 480,
  overscan = 5,
): FixedVirtualWindow {
  const safeTotal = Math.max(0, Math.floor(Number.isFinite(total) ? total : 0))
  const safeRowHeight = Math.max(1, Number.isFinite(rowHeight) ? rowHeight : 80)
  const safeViewportHeight = Math.max(safeRowHeight, Number.isFinite(viewportHeight) ? viewportHeight : 480)
  const safeOverscan = Math.max(0, Math.floor(Number.isFinite(overscan) ? overscan : 5))
  const rawFirstVisible = Math.floor(Math.max(0, Number.isFinite(scrollTop) ? scrollTop : 0) / safeRowHeight)
  const firstVisible = safeTotal > 0 ? Math.min(safeTotal - 1, rawFirstVisible) : 0
  const start = Math.max(0, firstVisible - safeOverscan)
  const end = Math.min(safeTotal, start + Math.ceil(safeViewportHeight / safeRowHeight) + safeOverscan * 2)
  return { start, end, offset: start * safeRowHeight, totalHeight: safeTotal * safeRowHeight }
}

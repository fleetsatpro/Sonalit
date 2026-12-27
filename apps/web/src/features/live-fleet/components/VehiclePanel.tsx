import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, Crosshair, RadioTower, Search, Truck, UserRound } from 'lucide-react'
import type { CSSProperties } from 'react'
import type { ConvoyGroup, LiveVehicle, LiveStatus, StatusCounts } from '../types/fleet.js'
import StatusStrip from './StatusStrip.js'
import { calculateFixedVirtualWindow } from '../utils/fleetViewportModel.js'
import type { FleetRegionSummary } from '../utils/fleetViewportModel.js'

const STATUS_COLOR: Record<LiveStatus, string> = {
  move: '#45c99a', idle: '#e6b45e', stop: '#9aa7b7', offline: '#748297', sos: '#f06b78',
}

function formatAge(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return 'AGE N/A'
  if (seconds < 60) return Math.floor(seconds) + 's'
  if (seconds < 3600) return Math.floor(seconds / 60) + 'm'
  if (seconds < 86400) return Math.floor(seconds / 3600) + 'h'
  return Math.floor(seconds / 86400) + 'd'
}

function guardianHealthSummary(vehicle: LiveVehicle): { label: string; stale: boolean } {
  if (!vehicle.health_recorded_at) return { label: 'HEALTH NOT REPORTED', stale: true }
  const recordedAt = Date.parse(vehicle.health_recorded_at)
  if (!Number.isFinite(recordedAt)) return { label: 'HEALTH TIMESTAMP INVALID', stale: true }
  const ageSeconds = Math.max(0, Math.floor((Date.now() - recordedAt) / 1000))
  if (ageSeconds > 30 * 60) return { label: 'HEALTH STALE · ' + formatAge(ageSeconds), stale: true }
  const battery = vehicle.battery_level != null && Number.isFinite(vehicle.battery_level) &&
    vehicle.battery_level >= 0 && vehicle.battery_level <= 100
    ? Math.round(vehicle.battery_level) : null
  const signal = vehicle.signal_strength != null && Number.isFinite(vehicle.signal_strength) &&
    vehicle.signal_strength >= 0 && vehicle.signal_strength <= 100
    ? Math.round(vehicle.signal_strength) : null
  const readings = [
    battery == null ? null : 'BAT ' + battery + '%',
    signal == null ? null : 'SIG ' + signal + '%',
  ].filter(Boolean)
  return {
    label: readings.length ? readings.join('  ·  ') + '  ·  ' + formatAge(ageSeconds) + ' ago' : 'HEALTH VALUES UNAVAILABLE · ' + formatAge(ageSeconds) + ' ago',
    stale: false,
  }
}

function VehicleRow({ vehicle, selected, onSelect }: {
  vehicle: LiveVehicle; selected: boolean; onSelect: () => void
}) {
  const color = STATUS_COLOR[vehicle.status]
  const speed = Number.isFinite(vehicle.speed_kmh) && vehicle.speed_kmh >= 0 ? Math.round(vehicle.speed_kmh) : null
  const hasFix = vehicle.lat != null && vehicle.lng != null &&
    Number.isFinite(vehicle.lat) && Number.isFinite(vehicle.lng) &&
    vehicle.lat >= -90 && vehicle.lat <= 90 && vehicle.lng >= -180 && vehicle.lng <= 180
  const age = formatAge(vehicle.secondsAgo)
  const statusLabel = vehicle.status === 'move' ? 'Moving' : vehicle.status === 'stop' ? 'Stopped' : vehicle.status === 'sos' ? 'SOS active' : vehicle.status === 'offline' ? 'Offline' : vehicle.status === 'idle' ? 'Idle' : 'Available'
  const isGuardian = vehicle.kind === 'guardian'
  const identity = isGuardian ? (vehicle.officer_name || 'Unassigned field officer') : vehicle.registration
  const location = vehicle.location_desc?.trim() && vehicle.location_desc.trim().toLowerCase() !== 'unknown'
    ? vehicle.location_desc.trim()
    : hasFix ? vehicle.lat!.toFixed(4) + ', ' + vehicle.lng!.toFixed(4) : 'No confirmed GPS position'
  const health = isGuardian ? guardianHealthSummary(vehicle) : null

  return (
    <button
      type="button"
      className="gps-vehicle-row"
      data-kind={vehicle.kind}
      data-status={vehicle.status}
      data-selected={selected}
      aria-pressed={selected}
      onClick={onSelect}
      style={{ '--gps-row-accent': color } as CSSProperties}
      title={identity + ' · ' + vehicle.registration + ' · ' + statusLabel + ' · GPS fix ' + age}
    >
      <span className="gps-vehicle-row__icon" data-kind={vehicle.kind} aria-hidden="true">
        {isGuardian ? <RadioTower size={20} strokeWidth={1.75} /> : <Truck size={21} strokeWidth={1.75} />}
      </span>
      <span className="gps-vehicle-row__copy">
        <span className="gps-vehicle-row__identity">
          <strong>{identity || 'Unidentified unit'}</strong>
          <span className="gps-vehicle-row__kind">{isGuardian ? 'Officer' : 'Vehicle'}</span>
          {vehicle.status === 'sos' && <em>Emergency</em>}
        </span>
        <span className="gps-vehicle-row__meta">
          <span className="gps-vehicle-row__type">{isGuardian ? vehicle.registration : (vehicle.convoy_name || 'Independent asset')}</span>
          <span className="gps-vehicle-row__separator" aria-hidden="true">·</span>
          <span className="gps-vehicle-row__position" title={location}>{location}</span>
        </span>
        {health && <span className="gps-vehicle-row__health" data-stale={health.stale}>{health.label}</span>}
      </span>
      <span className="gps-vehicle-row__telemetry">
        <strong>{speed == null ? '—' : speed}<small>km/h</small></strong>
        <span className="gps-vehicle-row__state" data-status={vehicle.status}>{statusLabel}</span>
        <span className="gps-vehicle-row__freshness" data-stale={vehicle.secondsAgo > 15 * 60}>
          <i aria-hidden="true" /> Fix {age}
        </span>
      </span>
    </button>
  )
}

function ConvoySection({ group, selectedId, onSelect }: {
  group: ConvoyGroup; selectedId: string | null; onSelect: (vehicle: LiveVehicle) => void
}) {
  const [open, setOpen] = useState(true)
  const [scrollTop, setScrollTop] = useState(0)
  const rowsRef = useRef<HTMLDivElement>(null)
  const hasSos = useMemo(() => group.vehicles.some(vehicle => vehicle.status === 'sos'), [group.vehicles])
  const moving = useMemo(() => group.vehicles.reduce((count, vehicle) => count + (vehicle.status === 'move' ? 1 : 0), 0), [group.vehicles])
  const isOfficerGroup = group.id === '__guardian'
  const virtualized = group.vehicles.length > 80
  const virtualWindow = calculateFixedVirtualWindow(group.vehicles.length, scrollTop)
  useEffect(() => {
    if (!virtualized || !open || !selectedId || !rowsRef.current) return
    const selectedIndex = group.vehicles.findIndex(vehicle => vehicle.id === selectedId)
    if (selectedIndex < 0) return
    const rowTop = selectedIndex * 80
    const viewport = rowsRef.current
    if (rowTop < viewport.scrollTop || rowTop + 80 > viewport.scrollTop + 480) {
      viewport.scrollTop = Math.max(0, rowTop - 160)
    }
  }, [group.vehicles, selectedId, virtualized, open])

  return (
    <section className="gps-convoy-group">
      <button
        type="button"
        className="gps-convoy-group__heading"
        aria-expanded={open}
        onClick={() => setOpen(value => !value)}
        data-alert={hasSos}
      >
        <span className="gps-convoy-group__icon" aria-hidden="true">
          {isOfficerGroup ? <UserRound size={16} /> : <Truck size={17} />}
        </span>
        <span className="gps-convoy-group__copy">
          <strong>{group.name}</strong>
          <small>
            {group.origin && group.destination ? group.origin + ' → ' + group.destination : isOfficerGroup ? 'Field response units' : group.vehicles.length + ' assigned units'}
          </small>
        </span>
        <span className="gps-convoy-group__counts">
          {hasSos && <em>SOS</em>}
          {moving > 0 && <b>{moving} MOVING</b>}
          <span>{group.vehicles.length}</span>
        </span>
        <ChevronDown className="gps-convoy-group__chevron" size={15} aria-hidden="true" />
      </button>
      {open && (
        <div
          className="gps-convoy-group__rows"
          data-virtualized={virtualized}
          ref={virtualized ? rowsRef : undefined}
          onScroll={virtualized ? event => setScrollTop(event.currentTarget.scrollTop) : undefined}
          aria-label={group.name + ' unit manifest'}
        >
          {virtualized ? (
            <div className="gps-convoy-group__virtual-spacer" style={{ height: virtualWindow.totalHeight }}>
              <div className="gps-convoy-group__virtual-window" style={{ top: virtualWindow.offset }}>
                {group.vehicles.slice(virtualWindow.start, virtualWindow.end).map(vehicle => (
                  <VehicleRow
                    key={vehicle.id}
                    vehicle={vehicle}
                    selected={selectedId === vehicle.id}
                    onSelect={() => onSelect(vehicle)}
                  />
                ))}
              </div>
            </div>
          ) : group.vehicles.map(vehicle => (
            <VehicleRow
              key={vehicle.id}
              vehicle={vehicle}
              selected={selectedId === vehicle.id}
              onSelect={() => onSelect(vehicle)}
            />
          ))}
        </div>
      )}
    </section>
  )
}

interface Props {
  groups: ConvoyGroup[]
  counts: StatusCounts
  activeStatus: 'all' | LiveStatus
  onStatusFilter: (filter: 'all' | LiveStatus) => void
  selectedId: string | null
  collapsed: boolean
  onToggleCollapse: () => void
  onSelect: (vehicle: LiveVehicle) => void
  search: string
  onSearchChange: (value: string) => void
  syncToMap: boolean
  mapVisibleCount: number
  onToggleSyncToMap: () => void
  regionalSummaries: FleetRegionSummary[] | null
  onZoomToRegion: (bounds: FleetRegionSummary['bounds']) => void
}

export default function VehiclePanel({ groups, counts, activeStatus, onStatusFilter, selectedId, collapsed, onToggleCollapse, onSelect, search, onSearchChange, syncToMap, mapVisibleCount, onToggleSyncToMap, regionalSummaries, onZoomToRegion }: Props) {

  return (
    <div className="gps-vehicle-panel" data-collapsed={collapsed}>
      <button type="button" className="gps-vehicle-panel__collapse" onClick={onToggleCollapse}
        aria-label={collapsed ? 'Expand fleet list' : 'Collapse fleet list'}
        aria-expanded={!collapsed}>
        <ChevronDown size={14} aria-hidden="true" />
      </button>
      <div className="gps-vehicle-panel__header">
        <div>
          <span className="gps-vehicle-panel__eyebrow">{regionalSummaries ? 'AREA INTELLIGENCE' : 'FIELD MANIFEST'}</span>
          <strong>{regionalSummaries ? 'Operating areas' : 'Asset manifest'}</strong>
        </div>
        <div className="gps-vehicle-panel__tools">
          <button type="button" className="gps-vehicle-panel__scope"
            data-active={syncToMap} aria-pressed={syncToMap} onClick={onToggleSyncToMap}
            title={syncToMap ? 'Showing units in the current map area. Click to show all filtered units.' : 'Showing all filtered units. Click to scope the list to the current map area.'}>
            <Crosshair size={13} aria-hidden="true" />
            <span>{syncToMap ? 'In frame' : 'All assets'}</span>
            <b>{mapVisibleCount}</b>
          </button>
          <span className="gps-vehicle-panel__total">{groups.reduce((sum, group) => sum + group.vehicles.length, 0)}</span>
        </div>
      </div>

      <div className="gps-vehicle-panel__search">
        <Search size={14} aria-hidden="true" />
        <input
          value={search}
          onChange={event => onSearchChange(event.target.value)}
          placeholder="Search asset, officer or convoy"
          aria-label="Search operational units"
        />
        {search && <button type="button" onClick={() => onSearchChange('')} aria-label="Clear search">×</button>}
      </div>

      <div className="gps-vehicle-panel__filters">
        <StatusStrip counts={counts} active={activeStatus} onFilter={onStatusFilter} />
      </div>

      <div className="gps-vehicle-panel__list">
        {regionalSummaries !== null ? (
          regionalSummaries.length === 0 ? (
            <div className="gps-vehicle-panel__empty">
              <Crosshair size={19} aria-hidden="true" />
              <strong>No positioned units in this map area</strong>
              <span>Pan the map or use Fit Fleet to bring device locations into view.</span>
            </div>
          ) : (
            <div className="gps-region-list">
              <div className="gps-region-list__hint">Zoom out for area counts · zoom in for unit detail</div>
              {regionalSummaries.map(summary => (
                <button type="button" className="gps-region-card" key={summary.id}
                  onClick={() => onZoomToRegion(summary.bounds)}
                  aria-label={'Zoom into area ' + summary.label + ', ' + summary.total + ' units'}>
                  <span className="gps-region-card__top">
                    <span>Area</span>
                    <b>{summary.total} units</b>
                  </span>
                  <strong>{summary.label}</strong>
                  <span className="gps-region-card__composition">
                    {summary.vehicles} vehicles <i /> {summary.guardians} officers
                  </span>
                  <span className="gps-region-card__stats">
                    <span data-tone="moving">{summary.moving} moving</span>
                    <span>{summary.idle + summary.stopped} stationary</span>
                    {summary.offline > 0 && <span data-tone="offline">{summary.offline} offline</span>}
                    {summary.sos > 0 && <span data-tone="sos">{summary.sos} SOS</span>}
                  </span>
                  <span className="gps-region-card__action">Zoom to area <Crosshair size={13} aria-hidden="true" /></span>
                </button>
              ))}
            </div>
          )
        ) : groups.length === 0 ? (
          <div className="gps-vehicle-panel__empty">
            <Search size={19} aria-hidden="true" />
            <strong>{syncToMap ? 'No units in this map area' : 'No matching units'}</strong>
            <span>{syncToMap ? 'Pan or zoom out, or switch to All units to restore the full filtered manifest.' : 'Try a different registration, officer or convoy.'}</span>
          </div>
        ) : groups.map(group => (
          <ConvoySection key={group.id} group={group} selectedId={selectedId} onSelect={onSelect} />
        ))}
      </div>
    </div>
  )
}

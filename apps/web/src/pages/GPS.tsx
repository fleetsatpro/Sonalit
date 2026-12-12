import { useCallback, useEffect, useMemo, useState } from 'react'
import { Activity, AlertTriangle, List, LocateFixed, Map, MapPin, RefreshCw, ShieldAlert } from 'lucide-react'
import '../features/live-fleet/styles/gps-command.css'
import { useLiveFleet } from '../features/live-fleet/hooks/useLiveFleet.js'
import StatusStrip from '../features/live-fleet/components/StatusStrip.js'
import VehiclePanel from '../features/live-fleet/components/VehiclePanel.js'
import FleetMap from '../features/live-fleet/components/FleetMap.js'
import DetailCard from '../features/live-fleet/components/DetailCard.js'
import type { LiveVehicle, LiveStatus } from '../features/live-fleet/types/fleet.js'

function useIsMobile() {
  const [mobile, setMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth < 1024)
  useEffect(() => {
    const query = window.matchMedia('(max-width: 1023px)')
    const update = () => setMobile(query.matches)
    update()
    query.addEventListener?.('change', update)
    return () => query.removeEventListener?.('change', update)
  }, [])
  return mobile
}

function validPosition(vehicle: LiveVehicle): boolean {
  return vehicle.lat != null && vehicle.lng != null &&
    Number.isFinite(vehicle.lat) && Number.isFinite(vehicle.lng) &&
    vehicle.lat >= -90 && vehicle.lat <= 90 &&
    vehicle.lng >= -180 && vehicle.lng <= 180
}

export default function GPS() {
  const {
    groups, counts, refresh, gpsLastSyncAt, gpsError, auxiliaryError,
    isInitialLoading, isDegraded,
  } = useLiveFleet()
  const isMobile = useIsMobile()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [trackedId, setTrackedId] = useState<string | null>(null)
  const [panelOpen, setPanelOpen] = useState(true)
  const [statusFilter, setStatusFilter] = useState<'all' | LiveStatus>('all')
  const [search, setSearch] = useState('')
  const [mobileTab, setMobileTab] = useState<'map' | 'list'>('map')
  const [syncListToMap, setSyncListToMap] = useState(true)
  const [mapVisibleIds, setMapVisibleIds] = useState<string[] | null>(null)
  const [fitToFleetRevision, setFitToFleetRevision] = useState(0)
  const handleVisibleVehiclesChange = useCallback((ids: string[]) => {
    setMapVisibleIds(current => {
      if (current && current.length === ids.length && current.every((id, index) => id === ids[index])) return current
      return ids
    })
  }, [])
  const handleFitFleet = useCallback(() => {
    setStatusFilter('all')
    setSearch('')
    setFitToFleetRevision(revision => revision + 1)
  }, [])

  const allVehicles = useMemo(() => groups.flatMap(group => group.vehicles), [groups])
  const selected = useMemo(
    () => selectedId ? allVehicles.find(vehicle => vehicle.id === selectedId) ?? null : null,
    [allVehicles, selectedId],
  )
  const statusGroups = useMemo(() => {
    if (statusFilter === 'all') return groups
    return groups
      .map(group => ({ ...group, vehicles: group.vehicles.filter(vehicle => vehicle.status === statusFilter) }))
      .filter(group => group.vehicles.length > 0)
  }, [groups, statusFilter])

  // Search and status are a single operational query shared by the manifest and map.
  const filteredGroups = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return statusGroups
    return statusGroups
      .map(group => ({
        ...group,
        vehicles: group.vehicles.filter(vehicle => [
          vehicle.registration, vehicle.officer_name ?? '', vehicle.convoy_name ?? '', group.name,
        ].some(value => value.toLowerCase().includes(query))),
      }))
      .filter(group => group.vehicles.length > 0)
  }, [statusGroups, search])
  const filteredVehicles = useMemo(() => filteredGroups.flatMap(group => group.vehicles), [filteredGroups])
  const mapVisibleIdSet = useMemo(() => mapVisibleIds ? new Set(mapVisibleIds) : null, [mapVisibleIds])
  const manifestGroups = useMemo(() => {
    if (!syncListToMap || !mapVisibleIdSet) return filteredGroups
    return filteredGroups
      .map(group => ({ ...group, vehicles: group.vehicles.filter(vehicle => mapVisibleIdSet.has(vehicle.id)) }))
      .filter(group => group.vehicles.length > 0)
  }, [filteredGroups, syncListToMap, mapVisibleIdSet])
  const mapAreaUnitCount = mapVisibleIds === null
    ? filteredVehicles.length
    : filteredVehicles.reduce((count, vehicle) => count + (mapVisibleIdSet?.has(vehicle.id) ? 1 : 0), 0)

  const positionedCount = useMemo(
    () => allVehicles.reduce((total, vehicle) => total + (validPosition(vehicle) ? 1 : 0), 0),
    [allVehicles],
  )
  const noFixCount = allVehicles.length - positionedCount
  const visiblePositionedCount = useMemo(
    () => filteredVehicles.reduce((total, vehicle) => total + (validPosition(vehicle) ? 1 : 0), 0),
    [filteredVehicles],
  )
  const visibleNoFixCount = filteredVehicles.length - visiblePositionedCount

  useEffect(() => {
    const filteredIds = new Set(filteredVehicles.map(vehicle => vehicle.id))
    if (selectedId && !filteredIds.has(selectedId)) setSelectedId(null)
    if (trackedId && !filteredIds.has(trackedId)) setTrackedId(null)
  }, [filteredVehicles, selectedId, trackedId])

  const handleSelect = (vehicle: LiveVehicle) => setSelectedId(current => current === vehicle.id ? null : vehicle.id)
  const gpsSyncAgeSeconds = gpsLastSyncAt
    ? Math.max(0, Math.floor((Date.now() - gpsLastSyncAt) / 1000))
    : null
  const gpsSyncStale = gpsSyncAgeSeconds !== null && gpsSyncAgeSeconds > 45
  const syncLabel = gpsLastSyncAt
    ? new Date(gpsLastSyncAt).toLocaleTimeString('en-GB', {
      timeZone: 'Africa/Nairobi', hour: '2-digit', minute: '2-digit', second: '2-digit',
    }) + ' EAT'
    : 'Awaiting first sync'
  const feedState = gpsError ? 'error' : gpsSyncStale || isDegraded || auxiliaryError ? 'warning' : gpsLastSyncAt ? 'available' : 'waiting'
  const feedLabel = gpsError
    ? 'GPS FEED DEGRADED'
    : gpsSyncStale
      ? 'GPS SNAPSHOT STALE'
      : isDegraded || auxiliaryError
        ? 'GPS ACTIVE · SUPPORTING FEED DEGRADED'
        : feedState === 'waiting' ? 'AWAITING FIRST GPS SYNC' : 'GPS SYNC HEALTHY'
  const issueText = gpsError
    ? 'The primary position feed is unavailable. Last confirmed fixes remain visible and are not presented as current.'
    : gpsSyncStale
      ? 'No successful GPS poll has completed within 45 seconds. Last confirmed positions remain visible with their individual fix ages.'
      : 'A supporting fleet service is degraded. GPS positions remain the authoritative map input.'
  const metrics = [
    { label: 'FLEET UNITS', value: counts.all, note: counts.officers + ' field officers', tone: 'neutral' },
    { label: 'MOVING', value: counts.move, note: 'Reported in motion', tone: 'positive' },
    { label: 'STATIONARY', value: counts.idle + counts.stop, note: 'Idle or stopped', tone: 'amber' },
    { label: 'ACTIVE SOS', value: counts.sos, note: counts.sos > 0 ? 'Requires attention' : 'No active emergency', tone: 'critical' },
  ]

  return (
    <section className="gps-console" aria-label="Sonalit live fleet tracking">
      <header className="gps-console__header">
        <div className="gps-console__identity">
          <div className="gps-console__mark" aria-hidden="true"><MapPin size={20} strokeWidth={1.9} /></div>
          <div className="gps-console__heading-copy">
            <span className="gps-console__eyebrow">SONALIT <i /> FIELD OPERATIONS</span>
            <h1 className="gps-console__title">Fleet command</h1>
            <p className="gps-console__subtitle">Live position picture across vehicles and Guardian field units</p>
          </div>
        </div>
        <div className="gps-console__actions">
          <div className="gps-console__feed" data-state={feedState} role="status" aria-live="polite">
            <span className="gps-console__feed-dot" aria-hidden="true" />
            <span className="gps-console__feed-copy"><b>{feedLabel}</b><small>LAST GPS SYNC <strong>{syncLabel}</strong></small></span>
          </div>
          {counts.sos > 0 && (
            <div className="gps-console__alert-count" role="status" aria-label={counts.sos + ' active SOS alerts'}>
              <ShieldAlert size={15} aria-hidden="true" /><strong>{counts.sos}</strong><span>ACTIVE SOS</span>
            </div>
          )}
          <button type="button" className="gps-console__retry" onClick={() => { void refresh() }}
            disabled={isInitialLoading} aria-label="Refresh GPS and fleet feeds" title="Fetch the latest fleet and GPS snapshot">
            <RefreshCw size={14} aria-hidden="true" /><span>{isInitialLoading ? 'SYNCING' : 'REFRESH'}</span>
          </button>
          <button type="button" className="gps-console__fit" onClick={handleFitFleet}
            aria-label="Clear filters and show the whole fleet" title="Clear search and status filters, then fit the entire fleet on the map">
            <LocateFixed size={14} aria-hidden="true" /><span>FIT FLEET</span>
          </button>
          <div className="gps-console__mobile-switch" role="group" aria-label="GPS workspace view">
            <button type="button" aria-pressed={mobileTab === 'map'} onClick={() => setMobileTab('map')}><Map size={14} aria-hidden="true" /> MAP</button>
            <button type="button" aria-pressed={mobileTab === 'list'} onClick={() => setMobileTab('list')}><List size={14} aria-hidden="true" /> UNITS</button>
          </div>
        </div>
      </header>
      <section className="gps-console__metrics" aria-label="Fleet status summary">
        {metrics.map(metric => (
          <div className="gps-console__metric" data-tone={metric.tone} key={metric.label}>
            <span>{metric.label}</span><strong>{metric.value}</strong><small>{metric.note}</small>
          </div>
        ))}
        <div className="gps-console__coverage">
          <span className="gps-console__coverage-mark" aria-hidden="true"><Activity size={15} /></span>
          <div><b>{positionedCount} <i>/</i> {allVehicles.length}</b><span>WITH VALID COORDINATES</span></div>
          <div className="gps-console__coverage-track" aria-hidden="true">
            <span style={{ width: (allVehicles.length ? positionedCount / allVehicles.length * 100 : 0) + '%' }} />
          </div>
          {noFixCount > 0 && <small>{noFixCount} without fix</small>}
        </div>
      </section>
      {(gpsError || gpsSyncStale || isDegraded || auxiliaryError) && (
        <div className="gps-console__degraded" data-state={gpsError ? 'error' : 'warning'} role="alert">
          {gpsError ? <AlertTriangle size={16} aria-hidden="true" /> : <Activity size={16} aria-hidden="true" />}
          <div className="gps-console__degraded-copy">
            <b>{gpsError ? 'PRIMARY GPS TELEMETRY DEGRADED' : gpsSyncStale ? 'GPS SNAPSHOT OLDER THAN 45 SECONDS' : 'SUPPORTING SERVICE DEGRADED'}</b><span>{issueText}</span>
          </div>
        </div>
      )}
      <div className="gps-console__status-wrap"><StatusStrip counts={counts} active={statusFilter} onFilter={setStatusFilter} /></div>
      <div className="gps-console__body">
        <aside className="gps-console__sidebar" data-mobile-visible={isMobile && mobileTab === 'list' ? 'true' : 'false'} aria-label="Fleet units">
          <VehiclePanel groups={manifestGroups} selectedId={selectedId}
            collapsed={isMobile ? false : !panelOpen}
            onToggleCollapse={() => setPanelOpen(open => !open)}
            onSelect={vehicle => { handleSelect(vehicle); if (isMobile) setMobileTab('map') }}
            search={search} onSearchChange={setSearch}
            syncToMap={syncListToMap} mapVisibleCount={mapAreaUnitCount}
            onToggleSyncToMap={() => setSyncListToMap(enabled => !enabled)} />
        </aside>
        <main className="gps-console__map-region" aria-label="Live operational map">
          <div className="gps-console__map">
            <FleetMap vehicles={filteredVehicles} selectedId={selectedId} onSelect={handleSelect} trackedId={trackedId}
              onVisibleVehiclesChange={handleVisibleVehiclesChange} fitToFleetRevision={fitToFleetRevision} />
            <div className="gps-console__map-meta" aria-label="Map position coverage">
              <div className="gps-console__map-meta-copy">
                <span className="gps-console__map-meta-title">LIVE POSITION MAP</span>
                <span className="gps-console__map-meta-sub">Manifest and map filters are synchronised</span>
              </div>
              <span className="gps-console__map-meta-divider" aria-hidden="true" />
              <div className="gps-console__map-meta-stat"><b>{visiblePositionedCount}</b><span>ON MAP</span></div>
              <span className="gps-console__map-meta-divider" aria-hidden="true" />
              <div className="gps-console__map-meta-stat"><b>{visibleNoFixCount}</b><span>NO FIX</span></div>
            </div>
            {visibleNoFixCount > 0 && (
              <div className="gps-console__empty-state">
                {visibleNoFixCount} {visibleNoFixCount === 1 ? 'UNIT HAS' : 'UNITS HAVE'} NO VALID COORDINATE · NOT PLACED ON MAP
              </div>
            )}
            <DetailCard vehicle={selected} onClose={() => setSelectedId(null)} trackedId={trackedId}
              onToggleTrack={vehicle => setTrackedId(current => current === vehicle.id ? null : vehicle.id)} />
          </div>
        </main>
        {isInitialLoading && (
          <div className="gps-console__loading">
            <div className="gps-console__loading-chip"><RefreshCw size={14} aria-hidden="true" /> LOADING CONFIRMED GPS POSITIONS</div>
          </div>
        )}
      </div>
    </section>
  )
}

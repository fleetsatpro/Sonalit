import { useCallback, useEffect, useMemo, useState } from 'react'
import { Activity, AlertTriangle, Bookmark, Crosshair, List, LocateFixed, Map, RefreshCw, ShieldAlert, Trash2 } from 'lucide-react'
import '../features/live-fleet/styles/gps-command.css'
import { useLiveFleet } from '../features/live-fleet/hooks/useLiveFleet.js'
import StatusStrip from '../features/live-fleet/components/StatusStrip.js'
import VehiclePanel from '../features/live-fleet/components/VehiclePanel.js'
import FleetMap, { type FleetMapSettings, type FleetMapViewportSnapshot } from '../features/live-fleet/components/FleetMap.js'
import DetailCard from '../features/live-fleet/components/DetailCard.js'
import type { LiveVehicle, LiveStatus } from '../features/live-fleet/types/fleet.js'
import { buildRegionalFleetSummaries } from '../features/live-fleet/utils/fleetViewportModel.js'
import type { FleetRegionSummary } from '../features/live-fleet/utils/fleetViewportModel.js'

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

const DEFAULT_GPS_MAP_SETTINGS: FleetMapSettings = {
  mapMode: 'dark',
  trafficOn: false,
  worldSpatialOn: false,
}

type SavedGpsWorkspace = {
  id: string
  name: string
  center: [number, number]
  zoom: number
  search: string
  statusFilter: 'all' | LiveStatus
  syncListToMap: boolean
  mapSettings?: FleetMapSettings
  savedAt: string
}

const SAVED_GPS_WORKSPACES_KEY = 'sonalit:gps-workspaces:v1'

function readSavedGpsWorkspaces(): SavedGpsWorkspace[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(SAVED_GPS_WORKSPACES_KEY)
    if (!raw) return []
    const value: unknown = JSON.parse(raw)
    if (!Array.isArray(value)) return []
    return value.filter((entry): entry is SavedGpsWorkspace => {
      if (!entry || typeof entry !== 'object') return false
      const item = entry as Partial<SavedGpsWorkspace>
      return typeof item.id === 'string' && typeof item.name === 'string' &&
        Array.isArray(item.center) && item.center.length === 2 &&
        Number.isFinite(item.center[0]) && Number.isFinite(item.center[1]) &&
        Number(item.center[0]) >= -180 && Number(item.center[0]) <= 180 &&
        Number(item.center[1]) >= -90 && Number(item.center[1]) <= 90 &&
        typeof item.zoom === 'number' && Number.isFinite(item.zoom) &&
        typeof item.search === 'string' &&
        typeof item.statusFilter === 'string' &&
        (item.statusFilter === 'all' || ['move', 'idle', 'stop', 'offline', 'sos'].includes(item.statusFilter)) &&
        typeof item.syncListToMap === 'boolean' &&
        (item.mapSettings === undefined || (
          !!item.mapSettings && typeof item.mapSettings === 'object' &&
          ['dark', 'satellite', 'earth', 'latest'].includes(item.mapSettings.mapMode) &&
          typeof item.mapSettings.trafficOn === 'boolean' &&
          typeof item.mapSettings.worldSpatialOn === 'boolean'
        )) &&
        typeof item.savedAt === 'string'
    }).slice(0, 20)
  } catch {
    return []
  }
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
  const [mapViewport, setMapViewport] = useState<FleetMapViewportSnapshot | null>(null)
  const [mapSettings, setMapSettings] = useState<FleetMapSettings>(DEFAULT_GPS_MAP_SETTINGS)
  const [mapSettingsRequest, setMapSettingsRequest] = useState<{ settings: FleetMapSettings; revision: number } | null>(null)
  const [cameraRequest, setCameraRequest] = useState<{ center: [number, number]; zoom: number; revision: number } | null>(null)
  const [focusBoundsRequest, setFocusBoundsRequest] = useState<{ bounds: [[number, number], [number, number]]; revision: number } | null>(null)
  const [savedWorkspaces, setSavedWorkspaces] = useState<SavedGpsWorkspace[]>(readSavedGpsWorkspaces)
  const [workspaceDraft, setWorkspaceDraft] = useState('')
  const [workspaceOpen, setWorkspaceOpen] = useState(false)
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState('')
  const handleVisibleVehiclesChange = useCallback((snapshot: FleetMapViewportSnapshot) => {
    setMapViewport(current => {
      if (current && current.zoom === snapshot.zoom &&
        current.center[0] === snapshot.center[0] && current.center[1] === snapshot.center[1] &&
        current.vehicleIds.length === snapshot.vehicleIds.length &&
        current.vehicleIds.every((id, index) => id === snapshot.vehicleIds[index])) return current
      return snapshot
    })
    setMapVisibleIds(current => {
      const ids = snapshot.vehicleIds
      if (current && current.length === ids.length && current.every((id, index) => id === ids[index])) return current
      return ids
    })
  }, [])

  const handleMapSettingsChange = useCallback((settings: FleetMapSettings) => {
    setMapSettings(current =>
      current.mapMode === settings.mapMode &&
      current.trafficOn === settings.trafficOn &&
      current.worldSpatialOn === settings.worldSpatialOn
        ? current
        : settings
    )
  }, [])

  useEffect(() => {
    try {
      window.localStorage.setItem(SAVED_GPS_WORKSPACES_KEY, JSON.stringify(savedWorkspaces))
    } catch {
      // Saved workspaces are a convenience; storage can be blocked or full.
    }
  }, [savedWorkspaces])

  const saveWorkspace = useCallback(() => {
    const name = workspaceDraft.trim()
    if (!name || !mapViewport) return
    const workspace: SavedGpsWorkspace = {
      id: 'gps-' + Date.now().toString(36),
      name: name.slice(0, 48),
      center: mapViewport.center,
      zoom: mapViewport.zoom,
      search,
      statusFilter,
      syncListToMap,
      mapSettings,
      savedAt: new Date().toISOString(),
    }
    setSavedWorkspaces(current => [workspace, ...current.filter(item => item.name.toLowerCase() !== workspace.name.toLowerCase())].slice(0, 20))
    setSelectedWorkspaceId(workspace.id)
    setWorkspaceDraft('')
  }, [workspaceDraft, mapViewport, search, statusFilter, syncListToMap, mapSettings])

  const loadWorkspace = useCallback(() => {
    const workspace = savedWorkspaces.find(item => item.id === selectedWorkspaceId)
    if (!workspace) return
    setSearch(workspace.search)
    setStatusFilter(workspace.statusFilter)
    setSyncListToMap(workspace.syncListToMap)
    const restoredMapSettings = workspace.mapSettings ?? DEFAULT_GPS_MAP_SETTINGS
    setMapSettings(restoredMapSettings)
    setMapSettingsRequest(current => ({
      settings: restoredMapSettings,
      revision: (current?.revision ?? 0) + 1,
    }))
    setCameraRequest(current => ({
      center: workspace.center,
      zoom: workspace.zoom,
      revision: (current?.revision ?? 0) + 1,
    }))
  }, [savedWorkspaces, selectedWorkspaceId])

  const deleteWorkspace = useCallback(() => {
    if (!selectedWorkspaceId) return
    setSavedWorkspaces(current => current.filter(item => item.id !== selectedWorkspaceId))
    setSelectedWorkspaceId('')
  }, [selectedWorkspaceId])

  const handleZoomToRegion = useCallback((bounds: FleetRegionSummary['bounds']) => {
    setFocusBoundsRequest(current => ({ bounds, revision: (current?.revision ?? 0) + 1 }))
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
  const mapAreaUnitCount = useMemo(() => mapVisibleIds === null
    ? filteredVehicles.length
    : filteredVehicles.reduce((count, vehicle) => count + (mapVisibleIdSet?.has(vehicle.id) ? 1 : 0), 0),
  [mapVisibleIds, mapVisibleIdSet, filteredVehicles])
  const regionalSummaries = useMemo(() => {
    if (!syncListToMap || !mapVisibleIdSet || !mapViewport || mapViewport.zoom > 7.0) return null
    const inMapArea = filteredVehicles.filter(vehicle => mapVisibleIdSet.has(vehicle.id))
    return buildRegionalFleetSummaries(inMapArea, mapViewport.zoom)
  }, [syncListToMap, mapVisibleIdSet, mapViewport, filteredVehicles])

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
  const mapScaleLabel = !mapViewport ? 'AUTO FRAME' : mapViewport.zoom < 6.5 ? 'THEATRE VIEW' : mapViewport.zoom < 9.5 ? 'REGIONAL VIEW' : mapViewport.zoom < 13.5 ? 'LOCAL VIEW' : 'SITE VIEW'
  const metrics = [
    { label: 'TRACKED UNITS', value: counts.all, note: counts.officers + ' field officers', tone: 'neutral' },
    { label: 'IN MOTION', value: counts.move, note: 'Confirmed moving', tone: 'positive' },
    { label: 'STATIONARY', value: counts.idle + counts.stop, note: 'Idle or stopped', tone: 'amber' },
    { label: 'ACTIVE SOS', value: counts.sos, note: counts.sos > 0 ? 'Response required' : 'No active emergency', tone: 'critical' },
  ]

  return (
    <section className="gps-console" aria-label="Sonalit live fleet tracking">
      <header className="gps-console__header">
        <div className="gps-console__identity">
          <div className="gps-console__mark" aria-hidden="true">
            <Crosshair size={21} strokeWidth={1.65} />
            <span />
          </div>
          <div className="gps-console__heading-copy">
            <span className="gps-console__eyebrow"><b>SONALIT</b><i /> SPATIAL OPERATIONS</span>
            <h1 className="gps-console__title">Live fleet <span>POSITION INTELLIGENCE</span></h1>
            <p className="gps-console__subtitle">Verified positions across vehicles and Guardian field units</p>
          </div>
        </div>

        <div className="gps-console__actions">
          <div className="gps-console__feed" data-state={feedState} role="status" aria-live="polite">
            <span className="gps-console__feed-dot" aria-hidden="true" />
            <span className="gps-console__feed-copy">
              <b>{feedLabel}</b>
              <small><span>LAST SUCCESSFUL SYNC</span><strong>{syncLabel}</strong></small>
            </span>
          </div>
          {counts.sos > 0 && (
            <div className="gps-console__alert-count" role="status" aria-label={counts.sos + ' active SOS alerts'}>
              <ShieldAlert size={15} aria-hidden="true" />
              <strong>{counts.sos}</strong>
              <span>REQUIRES RESPONSE</span>
            </div>
          )}
          <button type="button" className="gps-console__retry" onClick={() => { void refresh() }}
            disabled={isInitialLoading} aria-label="Refresh GPS and fleet feeds" title="Fetch the latest fleet and GPS snapshot">
            <RefreshCw size={14} aria-hidden="true" /><span>{isInitialLoading ? 'SYNCING' : 'SYNC NOW'}</span>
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

      <div className="gps-console__workspace-bar" role="group" aria-label="Saved operational workspaces" data-expanded={workspaceOpen}>
        <button type="button" className="gps-console__workspace-intro"
          aria-expanded={workspaceOpen} onClick={() => setWorkspaceOpen(open => !open)}
          title={workspaceOpen ? 'Hide saved operational workspaces' : 'Show saved operational workspaces'}>
          <Bookmark size={14} aria-hidden="true" />
          <span><strong>SAVED VIEWS</strong><small>Map position · filters · layers</small></span>
          <b className="gps-console__workspace-count">{savedWorkspaces.length}</b>
          <span className="gps-console__workspace-chevron" aria-hidden="true">⌄</span>
        </button>
        <div className="gps-console__workspace-controls">
          <input value={workspaceDraft} maxLength={48} onChange={event => setWorkspaceDraft(event.target.value)}
            aria-label="Workspace name" placeholder="Name this operational view" />
          <button type="button" className="gps-console__workspace-save" onClick={saveWorkspace}
            disabled={!mapViewport || !workspaceDraft.trim()} title="Save current map position, zoom, search, status filter and map-area scope">
            <Bookmark size={13} aria-hidden="true" /> SAVE VIEW
          </button>
          <select value={selectedWorkspaceId} onChange={event => setSelectedWorkspaceId(event.target.value)}
            aria-label="Choose a saved workspace">
            <option value="">Choose saved view ({savedWorkspaces.length})</option>
            {savedWorkspaces.map(workspace => <option key={workspace.id} value={workspace.id}>{workspace.name}</option>)}
          </select>
          <button type="button" className="gps-console__workspace-load" onClick={loadWorkspace}
            disabled={!selectedWorkspaceId} title="Restore the saved map, zoom and filters">RESTORE</button>
          <button type="button" className="gps-console__workspace-delete" onClick={deleteWorkspace}
            disabled={!selectedWorkspaceId} aria-label="Delete selected saved workspace" title="Delete selected workspace">
            <Trash2 size={13} aria-hidden="true" />
          </button>
        </div>
      </div>

      <section className="gps-console__metrics" aria-label="Fleet status summary">
        <div className="gps-console__metrics-heading">
          <span>OPERATIONAL PICTURE</span>
          <small>LIVE SNAPSHOT</small>
        </div>
        {metrics.map((metric, index) => (
          <div className="gps-console__metric" data-tone={metric.tone} key={metric.label}>
            <span>{metric.label}</span>
            <strong>{metric.value}</strong>
            <small>{metric.note}</small>
          </div>
        ))}
        <div className="gps-console__coverage">
          <span className="gps-console__coverage-mark" aria-hidden="true"><Activity size={15} /></span>
          <div className="gps-console__coverage-copy">
            <b>{positionedCount}<i>/</i>{allVehicles.length}</b>
            <span>VALID FIXES</span>
          </div>
          <div className="gps-console__coverage-track" aria-hidden="true">
            <span style={{ width: (allVehicles.length ? positionedCount / allVehicles.length * 100 : 0) + '%' }} />
          </div>
          {noFixCount > 0 && <small>{noFixCount} awaiting position</small>}
        </div>
      </section>

      {(gpsError || gpsSyncStale || isDegraded || auxiliaryError) && (
        <div className="gps-console__degraded" data-state={gpsError ? 'error' : 'warning'} role="alert">
          {gpsError ? <AlertTriangle size={16} aria-hidden="true" /> : <Activity size={16} aria-hidden="true" />}
          <div className="gps-console__degraded-copy">
            <b>{gpsError ? 'PRIMARY GPS TELEMETRY DEGRADED' : gpsSyncStale ? 'GPS SNAPSHOT OLDER THAN 45 SECONDS' : 'SUPPORTING SERVICE DEGRADED'}</b>
            <span>{issueText}</span>
          </div>
        </div>
      )}

      <div className="gps-console__status-wrap">
        <StatusStrip counts={counts} active={statusFilter} onFilter={setStatusFilter} />
      </div>

      <div className="gps-console__body">
        <aside className="gps-console__sidebar" data-mobile-visible={isMobile && mobileTab === 'list' ? 'true' : 'false'} aria-label="Fleet units">
          <VehiclePanel groups={manifestGroups} selectedId={selectedId}
            collapsed={isMobile ? false : !panelOpen}
            onToggleCollapse={() => setPanelOpen(open => !open)}
            onSelect={vehicle => { handleSelect(vehicle); if (isMobile) setMobileTab('map') }}
            search={search} onSearchChange={setSearch}
            syncToMap={syncListToMap} mapVisibleCount={mapAreaUnitCount}
            onToggleSyncToMap={() => setSyncListToMap(enabled => !enabled)}
            regionalSummaries={regionalSummaries} onZoomToRegion={handleZoomToRegion} />
        </aside>

        <main className="gps-console__map-region" aria-label="Live operational map">
          <div className="gps-console__map">
            <FleetMap vehicles={filteredVehicles} selectedId={selectedId} onSelect={handleSelect} trackedId={trackedId}
              onVisibleVehiclesChange={handleVisibleVehiclesChange} fitToFleetRevision={fitToFleetRevision}
              cameraRequest={cameraRequest} focusBoundsRequest={focusBoundsRequest}
              mapSettingsRequest={mapSettingsRequest} onMapSettingsChange={handleMapSettingsChange} />

            <div className="gps-console__map-meta" aria-label="Map position coverage">
              <div className="gps-console__map-meta-copy">
                <span className="gps-console__map-meta-title">LIVE POSITION PICTURE</span>
                <span className="gps-console__map-meta-sub">{mapScaleLabel} <i /> {syncListToMap ? 'MANIFEST SCOPED TO MAP' : 'ALL FILTERED UNITS'}</span>
              </div>
              <span className="gps-console__map-meta-divider" aria-hidden="true" />
              <div className="gps-console__map-meta-stat"><b>{visiblePositionedCount}</b><span>POSITIONED</span></div>
              <span className="gps-console__map-meta-divider" aria-hidden="true" />
              <div className="gps-console__map-meta-stat"><b>{visibleNoFixCount}</b><span>NO FIX</span></div>
            </div>

            {visibleNoFixCount > 0 && (
              <div className="gps-console__empty-state">
                {visibleNoFixCount} {visibleNoFixCount === 1 ? 'UNIT HAS' : 'UNITS HAVE'} NO VALID COORDINATE · NOT PLOTTED
              </div>
            )}

            <DetailCard vehicle={selected} onClose={() => setSelectedId(null)} trackedId={trackedId}
              onToggleTrack={vehicle => setTrackedId(current => current === vehicle.id ? null : vehicle.id)} />
          </div>
        </main>

        {isInitialLoading && (
          <div className="gps-console__loading">
            <div className="gps-console__loading-chip"><RefreshCw size={14} aria-hidden="true" /> ACQUIRING CONFIRMED POSITIONS</div>
          </div>
        )}
      </div>
    </section>
  )
}

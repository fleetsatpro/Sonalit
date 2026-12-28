import { useCallback, useEffect, useMemo, useState } from 'react'
import { getSnapshot as getConnectivitySnapshot, subscribe as subscribeConnectivity } from '../lib/offline/connectivity.js'
import { Activity, AlertTriangle, Bookmark, Crosshair, List, LocateFixed, Map, RefreshCw, ShieldAlert, Trash2 } from 'lucide-react'
import '../features/live-fleet/styles/gps-command.css'
import { useLiveFleet } from '../features/live-fleet/hooks/useLiveFleet.js'
import VehiclePanel from '../features/live-fleet/components/VehiclePanel.js'
import FleetMap, { type FleetMapSettings, type FleetMapViewportSnapshot } from '../features/live-fleet/components/FleetMap.js'
import DetailCard from '../features/live-fleet/components/DetailCard.js'
import GpsOperationalAlertRail, { getGpsAlertCoordinate, type GpsOperationalAlert } from '../features/live-fleet/components/GpsOperationalAlertRail.js'
import ConvoyIntegrityPanel, { type ConvoyMemberPosition, type ConvoyReplayPosition, type ConvoyRoutePoint } from '../features/live-fleet/components/ConvoyIntegrityPanel.js'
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
  const [realtimeConnected, setRealtimeConnected] = useState(() => getConnectivitySnapshot().realtimeConnected)
  useEffect(() => {
    const update = (snapshot: ReturnType<typeof getConnectivitySnapshot>) => setRealtimeConnected(snapshot.realtimeConnected)
    update(getConnectivitySnapshot())
    return subscribeConnectivity(update)
  }, [])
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
  const [convoyRoute, setConvoyRoute] = useState<ConvoyRoutePoint[]>([])
  const [convoyReplayPositions, setConvoyReplayPositions] = useState<ConvoyReplayPosition[] | null>(null)

  const handleConvoyOverlayChange = useCallback((route: ConvoyRoutePoint[], positions: ConvoyReplayPosition[] | null) => {
    setConvoyRoute(current => {
      if (current.length === route.length && current.every((point, index) =>
        point.lat === route[index]?.lat && point.lng === route[index]?.lng)) return current
      return route
    })
    setConvoyReplayPositions(current => {
      if (current === null && positions === null) return current
      if (current && positions && current.length === positions.length && current.every((point, index) => {
        const incoming = positions[index]
        return point.id === incoming?.id &&
          point.lat === incoming?.lat &&
          point.lng === incoming?.lng &&
          point.status === incoming?.status &&
          point.position_state === incoming?.position_state &&
          point.position_confidence === incoming?.position_confidence
      })) return current
      return positions
    })
  }, [])

  const handleLocateConvoyMember = useCallback((member: ConvoyMemberPosition) => {
    if (member.lat == null || member.lng == null ||
      !Number.isFinite(member.lat) || !Number.isFinite(member.lng) ||
      member.lat < -90 || member.lat > 90 || member.lng < -180 || member.lng > 180) return
    setCameraRequest(current => ({
      center: [member.lng!, member.lat!],
      zoom: Math.max(mapViewport?.zoom ?? 0, 12),
      revision: (current?.revision ?? 0) + 1,
    }))
  }, [mapViewport])

  const handleFitConvoyRoute = useCallback((route: ConvoyRoutePoint[]) => {
    if (route.length < 2) return
    const longitudes = route.map(point => point.lng)
    const latitudes = route.map(point => point.lat)
    const west = Math.min(...longitudes), east = Math.max(...longitudes)
    const south = Math.min(...latitudes), north = Math.max(...latitudes)
    const xPad = Math.max(0.002, (east - west) * 0.08)
    const yPad = Math.max(0.002, (north - south) * 0.08)
    setFocusBoundsRequest(current => ({
      bounds: [[Math.max(-180, west - xPad), Math.max(-90, south - yPad)], [Math.min(180, east + xPad), Math.min(90, north + yPad)]],
      revision: (current?.revision ?? 0) + 1,
    }))
  }, [])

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

  useEffect(() => {
    if (!selected?.convoy_id) {
      setConvoyRoute([])
      setConvoyReplayPositions(null)
    }
  }, [selected?.convoy_id])

  const handleLocateAlert = useCallback((alert: GpsOperationalAlert) => {
    const target = allVehicles.find(vehicle =>
      (!!alert.vehicle_id && vehicle.id === alert.vehicle_id) ||
      (!!alert.vehicle_reg && vehicle.registration.toLowerCase() === alert.vehicle_reg.toLowerCase())
    )
    if (target) {
      setStatusFilter('all')
      setSearch('')
      setSelectedId(target.id)
    }

    const alertCoordinate = getGpsAlertCoordinate(alert)
    const targetCoordinate = target && validPosition(target) ? [target.lng!, target.lat!] as [number, number] : null
    const center = alertCoordinate ?? targetCoordinate
    if (center) {
      setCameraRequest(current => ({
        center,
        zoom: Math.max(mapViewport?.zoom ?? 0, 12),
        revision: (current?.revision ?? 0) + 1,
      }))
    }
  }, [allVehicles, mapViewport])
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
    ? 'GPS feed degraded'
    : gpsSyncStale
      ? 'GPS snapshot is stale'
      : isDegraded || auxiliaryError
        ? 'GPS active · supporting feed degraded'
        : feedState === 'waiting' ? 'Waiting for first GPS sync' : 'GPS snapshot current'
  const issueText = gpsError
    ? 'The primary position feed is unavailable. Last confirmed fixes remain visible and are not presented as current.'
    : gpsSyncStale
      ? 'No successful GPS poll has completed within 45 seconds. Last confirmed positions remain visible with their individual fix ages.'
      : 'A supporting fleet service is degraded. GPS positions remain the authoritative map input.'
  const mapScaleLabel = !mapViewport ? 'Auto frame' : mapViewport.zoom < 6.5 ? 'Global' : mapViewport.zoom < 9.5 ? 'Regional' : mapViewport.zoom < 13.5 ? 'Local' : 'Street'
  const mapLayerLabel = mapSettings.mapMode === 'dark' ? 'Streetwise' : mapSettings.mapMode === 'satellite' ? 'Hybrid' : mapSettings.mapMode === 'earth' ? 'Earth observation' : 'Latest imagery'
  return (
    <section className="gps-console gps-atlas" aria-label="Sonalit GPS Live field control workspace">
      <header className="gps-console__header">
        <div className="gps-console__brand">
          <div className="gps-console__mark" aria-hidden="true">
            <Crosshair size={22} strokeWidth={1.6} />
            <span />
          </div>
          <div className="gps-console__brand-copy">
            <span className="gps-console__eyebrow">SONALIT <i /> MOVEMENT INTELLIGENCE</span>
            <h1 className="gps-console__title">GPS <em>LIVE</em></h1>
          </div>
        </div>

        <div className="gps-console__metrics" aria-label="Fleet movement summary">
          <div data-metric="assets"><strong>{counts.all}</strong><span>Assets</span></div>
          <div data-metric="motion"><strong>{counts.move}</strong><span>In motion</span></div>
          <div data-metric="field"><strong>{counts.officers}</strong><span>Field links</span></div>
        </div>

        <div className="gps-console__feed" data-state={feedState} role="status" aria-live="polite">
          <span className="gps-console__feed-mark" aria-hidden="true"><i /></span>
          <span className="gps-console__feed-copy">
            <b>{feedLabel}</b>
            <small>REST snapshot <strong>{syncLabel}</strong> <i aria-hidden="true">·</i> PUSH {realtimeConnected ? 'CONNECTED' : 'DISCONNECTED · POLL ACTIVE'}</small>
          </span>
        </div>

        <div className="gps-console__actions">
          {counts.sos > 0 && (
            <button type="button" className="gps-console__alert-count"
              onClick={() => { setStatusFilter('sos'); if (isMobile) setMobileTab('list') }}
              aria-label={counts.sos + ' active SOS alerts. Show them in the unit manifest.'}>
              <ShieldAlert size={15} aria-hidden="true" />
              <strong>{counts.sos}</strong>
              <span>Emergency</span>
            </button>
          )}
          <button type="button" className="gps-console__workspace-trigger"
            aria-expanded={workspaceOpen} onClick={() => setWorkspaceOpen(open => !open)}
            title="Open saved map workspaces">
            <Bookmark size={15} aria-hidden="true" />
            <span>Views</span><b>{savedWorkspaces.length}</b>
          </button>
          <button type="button" className="gps-console__retry" onClick={() => { void refresh() }}
            disabled={isInitialLoading} aria-label="Refresh GPS and fleet feeds" title="Fetch the latest confirmed GPS and fleet snapshot">
            <RefreshCw size={15} aria-hidden="true" /><span>{isInitialLoading ? 'Refreshing' : 'Refresh'}</span>
          </button>
          <button type="button" className="gps-console__fit" onClick={handleFitFleet}
            aria-label="Clear filters and frame all positioned units" title="Clear filters and frame the entire fleet">
            <LocateFixed size={15} aria-hidden="true" /><span>Frame all</span>
          </button>
          <div className="gps-console__mobile-switch" role="group" aria-label="GPS workspace view">
            <button type="button" aria-pressed={mobileTab === 'map'} onClick={() => setMobileTab('map')}>
              <Map size={15} aria-hidden="true" /><span>Map</span>
            </button>
            <button type="button" aria-pressed={mobileTab === 'list'} onClick={() => setMobileTab('list')}>
              <List size={15} aria-hidden="true" /><span>Units</span>
            </button>
          </div>
        </div>
      </header>

      <div className="gps-console__body">
        {workspaceOpen && (
          <section className="gps-console__workspace-popover" aria-label="Saved operational workspaces">
            <div className="gps-console__workspace-popover-head">
              <div><strong>Saved views</strong><small>Map extent, filters and layers</small></div>
              <button type="button" onClick={() => setWorkspaceOpen(false)} aria-label="Close saved views">×</button>
            </div>
            <div className="gps-console__workspace-controls">
              <input value={workspaceDraft} maxLength={48} onChange={event => setWorkspaceDraft(event.target.value)}
                aria-label="Workspace name" placeholder="Name this view" />
              <button type="button" className="gps-console__workspace-save" onClick={saveWorkspace}
                disabled={!mapViewport || !workspaceDraft.trim()} title="Save the current map position, zoom, filters and layers">
                <Bookmark size={13} aria-hidden="true" /><span>Save view</span>
              </button>
              <select value={selectedWorkspaceId} onChange={event => setSelectedWorkspaceId(event.target.value)}
                aria-label="Choose a saved workspace">
                <option value="">Choose saved view ({savedWorkspaces.length})</option>
                {savedWorkspaces.map(workspace => <option key={workspace.id} value={workspace.id}>{workspace.name}</option>)}
              </select>
              <button type="button" className="gps-console__workspace-load" onClick={loadWorkspace}
                disabled={!selectedWorkspaceId} title="Restore the saved map, zoom and filters">Restore</button>
              <button type="button" className="gps-console__workspace-delete" onClick={deleteWorkspace}
                disabled={!selectedWorkspaceId} aria-label="Delete selected saved workspace" title="Delete selected workspace">
                <Trash2 size={13} aria-hidden="true" />
              </button>
            </div>
          </section>
        )}
        <aside className="gps-console__sidebar" data-mobile-visible={isMobile && mobileTab === 'list' ? 'true' : 'false'} aria-label="Fleet units">
          <VehiclePanel groups={manifestGroups} counts={counts} activeStatus={statusFilter}
            onStatusFilter={setStatusFilter} selectedId={selectedId}
            collapsed={isMobile ? false : !panelOpen}
            onToggleCollapse={() => setPanelOpen(open => !open)}
            onSelect={vehicle => { handleSelect(vehicle); if (isMobile) setMobileTab('map') }}
            search={search} onSearchChange={setSearch}
            syncToMap={syncListToMap} mapVisibleCount={mapAreaUnitCount}
            onToggleSyncToMap={() => setSyncListToMap(enabled => !enabled)}
            regionalSummaries={regionalSummaries} onZoomToRegion={handleZoomToRegion} />
        </aside>

        <main className="gps-console__map-region" aria-label="Live movement map">
          <div className="gps-console__map">
            <FleetMap vehicles={filteredVehicles} selectedId={selectedId} onSelect={handleSelect} trackedId={trackedId}
              onVisibleVehiclesChange={handleVisibleVehiclesChange} fitToFleetRevision={fitToFleetRevision}
              cameraRequest={cameraRequest} focusBoundsRequest={focusBoundsRequest}
              mapSettingsRequest={mapSettingsRequest} onMapSettingsChange={handleMapSettingsChange}
              convoyRoute={convoyRoute} convoyReplayPositions={convoyReplayPositions} />
            {!selected && <GpsOperationalAlertRail onLocate={handleLocateAlert} />}
            {selected?.convoy_id && <ConvoyIntegrityPanel convoyId={selected.convoy_id}
              onOverlayChange={handleConvoyOverlayChange} onFitRoute={handleFitConvoyRoute}
              onLocateMember={handleLocateConvoyMember} />}
            {(gpsError || gpsSyncStale || isDegraded || auxiliaryError) && (
              <div className="gps-console__degraded" data-state={gpsError ? 'error' : 'warning'} role="alert">
                {gpsError ? <AlertTriangle size={15} aria-hidden="true" /> : <Activity size={15} aria-hidden="true" />}
                <div className="gps-console__degraded-copy">
                  <b>{gpsError ? 'GPS feed unavailable' : gpsSyncStale ? 'GPS snapshot is stale' : 'Supporting service degraded'}</b>
                  <span>{issueText}</span>
                </div>
              </div>
            )}

            <div className="gps-console__map-meta" aria-label="Current map frame and position quality">
              <div className="gps-console__map-meta-copy">
                <span className="gps-console__map-meta-kicker">LIVE GEOSPATIAL / 01</span>
                <strong className="gps-console__map-meta-title">{mapLayerLabel}</strong>
                <span className="gps-console__map-meta-sub">{mapScaleLabel} frame <i /> {syncListToMap ? 'Visible area' : 'Full manifest'}</span>
              </div>
              <div className="gps-console__map-meta-readout">
                <span><b>{visiblePositionedCount}</b><small>FIXED</small></span>
                <span><b>{visibleNoFixCount}</b><small>UNPLACED</small></span>
              </div>
            </div>

            {!selected && (
            <aside className="gps-console__map-legend" aria-label="Map status legend">
              <span className="gps-console__map-legend-title">SIGNAL KEY</span>
              <span data-status="move"><i /> Motion</span>
              <span data-status="idle"><i /> Idle</span>
              <span data-status="stop"><i /> Stationary</span>
              <span data-status="offline"><i /> Offline</span>
              <span data-status="sos"><i /> SOS</span>
            </aside>
            )}

            {visibleNoFixCount > 0 && (
              <div className="gps-console__empty-state">
                {visibleNoFixCount} {visibleNoFixCount === 1 ? 'unit has' : 'units have'} no valid coordinate and are not plotted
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

import { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AlertTriangle, Crosshair, Film, LoaderCircle, Pause, Play, Route, ShieldAlert } from 'lucide-react'
import { api } from '../../../lib/api.js'
import { useAuthStore } from '../../../stores/auth.js'

export interface ConvoyRoutePoint {
  lat: number
  lng: number
  name?: string | null
  seq?: number
}

export interface ConvoyReplayPosition {
  id: string
  name?: string | null
  officer_name?: string | null
  lat: number
  lng: number
  observed_lat?: number | null
  observed_lng?: number | null
  fix_age_ms?: number | null
  position_state?: string | null
  position_confidence?: number | null
  position_uncertainty_m?: number | null
  position_reason?: string | null
  status?: string | null
  severity?: string | null
  cross_track_km?: number | null
  schedule_delta_km?: number | null
}

export interface ConvoyMemberPosition {
  id: string
  name?: string | null
  officer_name?: string | null
  lat: number | null
  lng: number | null
  last_fix_at?: string | null
  position_source?: string | null
  position_state?: string | null
  position_confidence?: number | null
  position_uncertainty_m?: number | null
  position_reason?: string | null
  status?: string | null
  severity?: string | null
  cross_track_km?: number | null
  schedule_delta_km?: number | null
  schedule_delta_min?: number | null
  remaining_km?: number | null
  eta_min?: number | null
}

interface CorridorResponse {
  convoy: { id: string; name: string; status: string; departure_time?: string | null; route_origin?: string | null; route_destination?: string | null }
  config: { corridor_km?: number; schedule_tol_km?: number; started_at?: string | null; schedule_known?: boolean }
  route: ConvoyRoutePoint[]
  members: ConvoyMemberPosition[]
  summary: Record<string, number>
  risk?: { exposed_km?: number | null; blocked?: boolean | null; available?: boolean | null; worst?: unknown }
  evaluated_at: string
}

interface DeviationEvent {
  id: string
  event_type?: string | null
  severity?: string | null
  created_at?: string | null
  detail?: string | null
  message?: string | null
  description?: string | null
  metadata?: Record<string, unknown> | null
}

interface ReplayFrame {
  t: string
  members: ConvoyReplayPosition[]
}

interface ReplayResponse {
  route: ConvoyRoutePoint[]
  schedule_known?: boolean
  since: string
  until: string
  frames: ReplayFrame[]
  device_count: number
  fix_count: number
}

interface Props {
  convoyId: string
  onOverlayChange: (route: ConvoyRoutePoint[], positions: ConvoyReplayPosition[] | null) => void
  onFitRoute: (route: ConvoyRoutePoint[]) => void
  onLocateMember: (member: ConvoyMemberPosition) => void
}

function fmtAge(timestamp?: string | null): string {
  if (!timestamp) return 'FIX TIME UNKNOWN'
  const time = Date.parse(timestamp)
  if (!Number.isFinite(time)) return 'FIX TIME INVALID'
  const seconds = Math.floor((Date.now() - time) / 1000)
  if (seconds < -60) return 'CLOCK SKEW'
  if (seconds < 60) return 'FIX <1M'
  if (seconds < 3600) return 'FIX ' + Math.floor(seconds / 60) + 'M'
  if (seconds < 86400) return 'FIX ' + Math.floor(seconds / 3600) + 'H'
  return 'FIX ' + Math.floor(seconds / 86400) + 'D'
}

function fmtTime(timestamp?: string | null): string {
  if (!timestamp) return 'TIME NOT RECORDED'
  const date = new Date(timestamp)
  if (!Number.isFinite(date.getTime())) return 'TIME INVALID'
  return date.toLocaleTimeString('en-GB', { timeZone: 'Africa/Nairobi', hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' EAT'
}

function statusLabel(status?: string | null): string {
  switch (status) {
    case 'off_route': return 'OFF CORRIDOR'
    case 'behind': return 'BEHIND SCHEDULE'
    case 'ahead': return 'AHEAD OF PACE'
    case 'on_track': return 'ON TRACK'
    case 'no_fix': return 'NO GPS FIX'
    case 'no_route': return 'NO ROUTE MODEL'
    default: return (status || 'UNASSESSED').replaceAll('_', ' ').toUpperCase()
  }
}

function memberTone(member: ConvoyMemberPosition): string {
  if (member.status === 'off_route' || member.severity === 'high' || member.severity === 'critical') return 'critical'
  if (member.status === 'behind' || member.status === 'no_fix' || member.position_state === 'stale' || member.position_state === 'no_confident_estimate') return 'warning'
  if (member.status === 'ahead') return 'ahead'
  if (member.status === 'on_track') return 'good'
  return 'neutral'
}

function safeRoute(route: ConvoyRoutePoint[] | undefined): ConvoyRoutePoint[] {
  if (!Array.isArray(route)) return []
  return route.flatMap(point => {
    if (point?.lat == null || point?.lng == null) return []
    const lat = Number(point.lat)
    const lng = Number(point.lng)
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) return []
    return [{ ...point, lat, lng }]
  })
}

export default function ConvoyIntegrityPanel({ convoyId, onOverlayChange, onFitRoute, onLocateMember }: Props) {
  const orgId = useAuthStore(state => state.user?.org_id ?? '')
  const hasOrgScope = Boolean(orgId && convoyId)
  const [replayOpen, setReplayOpen] = useState(false)
  const [replayHours, setReplayHours] = useState<6 | 24 | 72>(24)
  const [frameIndex, setFrameIndex] = useState(0)
  const [playing, setPlaying] = useState(false)

  const corridorQuery = useQuery({
    queryKey: ['gps-convoy-corridor', orgId, convoyId],
    queryFn: async () => {
      const response = await api.get<{ data?: CorridorResponse }>(`/convoys/${convoyId}/corridor`)
      const corridor = response.data?.data
      if (!corridor || !corridor.convoy || !Array.isArray(corridor.route) || !Array.isArray(corridor.members)) {
        throw new Error('invalid_corridor_payload')
      }
      return corridor
    },
    enabled: hasOrgScope,
    staleTime: 8_000,
    refetchInterval: 15_000,
    retry: 1,
  })

  const deviationsQuery = useQuery({
    queryKey: ['gps-convoy-deviations', orgId, convoyId],
    queryFn: async () => {
      const response = await api.get<{ data?: DeviationEvent[] }>(`/convoys/${convoyId}/corridor/deviations`, { params: { limit: 5 } })
      const events = response.data?.data
      if (!Array.isArray(events)) throw new Error('invalid_deviation_history_payload')
      return events
    },
    enabled: hasOrgScope,
    staleTime: 20_000,
    refetchInterval: 30_000,
    retry: 1,
  })

  const route = useMemo(() => safeRoute(corridorQuery.data?.route), [corridorQuery.data?.route])
  const corridorReady = route.length >= 2
  const replayQuery = useQuery({
    queryKey: ['gps-convoy-replay', orgId, convoyId, replayHours],
    queryFn: async () => {
      const response = await api.get<{ data?: ReplayResponse }>(`/convoys/${convoyId}/corridor/replay`, {
        params: { hours: replayHours, frames: 90 },
      })
      const replay = response.data?.data
      if (!replay || !Array.isArray(replay.route) || !Array.isArray(replay.frames) ||
        !Number.isFinite(replay.fix_count) || !Number.isFinite(replay.device_count) ||
        replay.frames.some(frame => !Array.isArray(frame.members) || typeof frame.t !== 'string')) {
        throw new Error('invalid_replay_payload')
      }
      return replay
    },
    enabled: hasOrgScope && replayOpen && corridorReady,
    staleTime: 60_000,
    retry: 1,
  })

  const frames = replayQuery.data?.frames ?? []
  const safeFrameIndex = Math.max(0, Math.min(frameIndex, Math.max(0, frames.length - 1)))
  const currentFrame = frames[safeFrameIndex] ?? null
  const replayPositions = useMemo(() => (currentFrame?.members ?? []).filter(member =>
    Number.isFinite(member.lat) && Number.isFinite(member.lng) &&
    member.lat >= -90 && member.lat <= 90 && member.lng >= -180 && member.lng <= 180
  ), [currentFrame])

  useEffect(() => {
    setReplayOpen(false)
    setPlaying(false)
    setFrameIndex(0)
    onOverlayChange([], null)
  }, [convoyId, onOverlayChange])

  useEffect(() => {
    onOverlayChange(route, replayOpen && currentFrame ? replayPositions : null)
  }, [route, replayOpen, currentFrame, replayPositions, onOverlayChange])

  useEffect(() => {
    if (!playing || frames.length < 2) return
    if (safeFrameIndex >= frames.length - 1) {
      setPlaying(false)
      return
    }
    const timer = window.setTimeout(() => setFrameIndex(index => Math.min(index + 1, frames.length - 1)), 650)
    return () => window.clearTimeout(timer)
  }, [playing, safeFrameIndex, frames.length])

  const members = corridorQuery.data?.members ?? []
  const offRoute = members.filter(member => member.status === 'off_route').length
  const behind = members.filter(member => member.status === 'behind').length
  const ahead = members.filter(member => member.status === 'ahead').length
  const noFix = members.filter(member => member.status === 'no_fix' || member.position_state === 'stale' || member.position_state === 'no_confident_estimate').length
  const scheduleKnown = corridorQuery.data?.config.schedule_known !== false
  const evaluatedAt = corridorQuery.data?.evaluated_at
  const deviations = deviationsQuery.data ?? []

  const openReplay = () => {
    setFrameIndex(0)
    setPlaying(false)
    setReplayOpen(true)
  }

  const closeReplay = () => {
    setPlaying(false)
    setReplayOpen(false)
    setFrameIndex(0)
  }

  return (
    <aside className="gps-convoy-panel" aria-label="Convoy integrity and movement history" data-state={corridorQuery.isError || !hasOrgScope ? 'degraded' : 'available'}>
      <header className="gps-convoy-panel__header">
        <span className="gps-convoy-panel__mark"><Route size={15} /></span>
        <div className="gps-convoy-panel__title">
          <span>SECURITY MOVEMENT / 04D</span>
          <strong>Convoy integrity <b>{members.length}</b></strong>
        </div>
        <span className="gps-convoy-panel__feed" title={evaluatedAt ? 'Last server evaluation ' + fmtTime(evaluatedAt) : 'No corridor evaluation has been received'}>
          <i /> {!hasOrgScope ? 'SCOPE N/A' : corridorQuery.isError ? 'UNAVAILABLE' : corridorQuery.isFetching ? 'SYNC' : corridorQuery.data ? 'EVALUATED' : 'WAITING'}
        </span>
      </header>

      {!hasOrgScope ? (
        <div className="gps-convoy-panel__state gps-convoy-panel__state--error">
          <AlertTriangle size={15} /> OPERATIONAL SCOPE UNAVAILABLE
          <small>{!orgId ? 'No organisation context is available. Convoy data was not requested.' : 'No convoy is selected. Convoy data was not requested.'}</small>
        </div>
      ) : corridorQuery.isLoading ? (
        <div className="gps-convoy-panel__state"><LoaderCircle size={14} /> EVALUATING CANONICAL CORRIDOR</div>
      ) : corridorQuery.isError ? (
        <div className="gps-convoy-panel__state gps-convoy-panel__state--error">
          <AlertTriangle size={15} /> CORRIDOR SERVICE UNAVAILABLE
          <small>Live GPS remains visible. Convoy compliance could not be verified.</small>
        </div>
      ) : !corridorReady ? (
        <div className="gps-convoy-panel__state gps-convoy-panel__state--warning">
          <Route size={15} /> NO PLANNED ROUTE CORRIDOR
          <small>Convoy positions are not scored against an assumed route. Plan and approve a corridor in convoy operations.</small>
        </div>
      ) : (
        <>
          <div className="gps-convoy-panel__metrics">
            <div data-tone="critical"><strong>{offRoute}</strong><span>Off route</span></div>
            <div data-tone={scheduleKnown ? 'warning' : 'neutral'}><strong>{scheduleKnown ? behind : '—'}</strong><span>{scheduleKnown ? 'Behind' : 'Pace unknown'}</span></div>
            <div data-tone={scheduleKnown ? 'ahead' : 'neutral'}><strong>{scheduleKnown ? ahead : '—'}</strong><span>{scheduleKnown ? 'Ahead of pace' : 'Schedule unknown'}</span></div>
            <div data-tone="neutral"><strong>{noFix}</strong><span>No / stale fix</span></div>
          </div>
          <div className="gps-convoy-panel__route">
            <div className="gps-convoy-panel__route-copy">
              <span>{corridorQuery.data?.convoy.route_origin || 'ORIGIN NOT SET'}</span>
              <i />
              <span>{corridorQuery.data?.convoy.route_destination || 'DESTINATION NOT SET'}</span>
            </div>
            <div className="gps-convoy-panel__route-meta">
              <span>WIDTH {corridorQuery.data?.config.corridor_km == null ? 'N/A' : Number(corridorQuery.data.config.corridor_km).toFixed(1) + ' KM'}</span>
              <span>EXPOSURE {corridorQuery.data?.risk?.available === false ? 'UNAVAILABLE' : corridorQuery.data?.risk?.exposed_km == null ? 'N/A' : Number(corridorQuery.data.risk.exposed_km).toFixed(1) + ' KM'}</span>
              <span>{fmtTime(evaluatedAt)}</span>
            </div>
            {!scheduleKnown && <div className="gps-convoy-panel__blocked"><AlertTriangle size={12} /> SCHEDULE UNVERIFIED · CONVOY DEPARTURE TIME NOT RECORDED</div>}
            {corridorQuery.data?.risk?.available === false && <div className="gps-convoy-panel__blocked"><ShieldAlert size={12} /> ROUTE RISK ASSESSMENT UNAVAILABLE · EXPOSURE UNVERIFIED</div>}
            {corridorQuery.data?.risk?.available === true && corridorQuery.data.risk.blocked && <div className="gps-convoy-panel__blocked"><ShieldAlert size={12} /> STORED ROUTE HAS A BLOCKED RISK SEGMENT</div>}
            <div className="gps-convoy-panel__actions">
              <button type="button" onClick={() => onFitRoute(route)}><Crosshair size={12} /> FRAME CORRIDOR</button>
              <button type="button" onClick={openReplay} disabled={replayQuery.isFetching}><Film size={12} /> OPEN HISTORY</button>
            </div>
          </div>

          <div className="gps-convoy-panel__members">
            <div className="gps-convoy-panel__section-label">ESCORT / DEVICE ASSESSMENT</div>
            {members.length === 0 ? (
              <div className="gps-convoy-panel__empty">No Guardian devices are linked to this convoy.</div>
            ) : members.slice().sort((a, b) => {
              const order: Record<string, number> = { critical: 0, warning: 1, ahead: 2, good: 3, neutral: 4 }
              return order[memberTone(a)] - order[memberTone(b)]
            }).map(member => (
              <div className="gps-convoy-member" key={member.id} data-tone={memberTone(member)}>
                <span className="gps-convoy-member__signal"><i /></span>
                <div className="gps-convoy-member__copy">
                  <strong>{member.officer_name || member.name || 'Unidentified escort device'}</strong>
                  <span title={member.position_reason || undefined}>
                    {statusLabel(member.status)} · {fmtAge(member.last_fix_at)} · {member.position_confidence == null ? 'CONF N/A' : 'CONF ' + Math.round(Math.max(0, Math.min(1, member.position_confidence)) * 100) + '%'}
                  </span>
                </div>
                <div className="gps-convoy-member__deviation">
                  {member.cross_track_km == null ? '—' : member.cross_track_km.toFixed(1) + ' KM'}
                  <small title={member.schedule_delta_km == null ? 'Schedule position unavailable' : 'Along-route schedule delta'}>
                    X-TRACK · {member.schedule_delta_km == null ? 'PACE N/A' : (member.schedule_delta_km > 0 ? '+' : '') + member.schedule_delta_km.toFixed(1) + ' KM'}
                  </small>
                </div>
                <button type="button" className="gps-convoy-member__locate"
                  onClick={() => onLocateMember(member)} disabled={member.lat == null || member.lng == null}
                  title={member.position_state === 'stale' ? 'Focus the last recorded position; this fix is stale' : 'Focus the latest server-evaluated position'}>
                  <Crosshair size={12} /><span>{member.position_state === 'stale' ? 'LAST' : 'FOCUS'}</span>
                </button>
              </div>
            ))}
          </div>

          {deviationsQuery.isError ? (
            <div className="gps-convoy-panel__events"><div className="gps-convoy-panel__section-label">DEVIATION HISTORY UNAVAILABLE</div></div>
          ) : deviations.length > 0 && (
            <div className="gps-convoy-panel__events">
              <div className="gps-convoy-panel__section-label">RECORDED DEVIATIONS</div>
              {deviations.slice(0, 3).map(event => (
                <div className="gps-convoy-event" key={event.id}>
                  <span data-severity={event.severity || 'warning'} />
                  <div><strong>{event.detail || event.message || event.description || event.event_type || 'Route deviation'}</strong><small>{fmtTime(event.created_at)}</small></div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {replayOpen && (
        <section className="gps-convoy-replay" aria-label="Historical convoy replay">
          <div className="gps-convoy-replay__head">
            <div><span>RECORDED TELEMETRY</span><strong>Movement replay</strong></div>
            <button type="button" onClick={closeReplay} aria-label="Close movement replay">×</button>
          </div>
          <div className="gps-convoy-replay__ranges">
            {([6, 24, 72] as const).map(hours => (
              <button key={hours} type="button" data-active={replayHours === hours} onClick={() => { setReplayHours(hours); setFrameIndex(0); setPlaying(false) }}>
                {hours}H
              </button>
            ))}
            <span>{replayQuery.data?.fix_count ?? 0} FIXES · {replayQuery.data?.device_count ?? 0} DEVICES</span>
          </div>
          {replayQuery.isLoading ? (
            <div className="gps-convoy-replay__loading"><LoaderCircle size={13} /> RECONSTRUCTING RECORDED MOVEMENT</div>
          ) : replayQuery.isError ? (
            <div className="gps-convoy-replay__error">HISTORICAL REPLAY UNAVAILABLE</div>
          ) : (replayQuery.data?.fix_count ?? 0) === 0 ? (
            <div className="gps-convoy-replay__empty">No recorded convoy fixes in this time window. No movement has been invented.</div>
          ) : frames.length < 2 ? (
            <div className="gps-convoy-replay__empty">Not enough recorded convoy fixes in this time window.</div>
          ) : (
            <>
              <div className="gps-convoy-replay__time">{fmtTime(currentFrame?.t)} <span>FRAME {safeFrameIndex + 1}/{frames.length}</span></div>
              <input type="range" min={0} max={frames.length - 1} step={1} value={safeFrameIndex}
                onChange={event => { setPlaying(false); setFrameIndex(Number(event.target.value)) }}
                aria-label="Scrub historical convoy movement" />
              <div className="gps-convoy-replay__controls">
                <button type="button" onClick={() => { setPlaying(false); setFrameIndex(0) }} title="Restart replay">↤</button>
                <button type="button" data-primary="true" onClick={() => {
                  if (safeFrameIndex >= frames.length - 1) setFrameIndex(0)
                  setPlaying(value => !value)
                }}>{playing ? <Pause size={13} /> : <Play size={13} />}{playing ? 'PAUSE' : 'PLAY'}</button>
                <button type="button" onClick={() => { setPlaying(false); setFrameIndex(frames.length - 1) }} title="Jump to latest recorded frame">↦</button>
              </div>
            </>
          )}
          <div className="gps-convoy-replay__notice">{replayQuery.data?.schedule_known === false ? 'RECORDED FIXES · PACE UNVERIFIED · LIVE DEVICE MARKERS REMAIN DISTINCT' : 'HISTORICAL FIXES · LIVE DEVICE MARKERS REMAIN DISTINCT'}</div>
        </section>
      )}
    </aside>
  )
}

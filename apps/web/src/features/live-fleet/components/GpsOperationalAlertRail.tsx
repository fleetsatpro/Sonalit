import { useEffect, useMemo } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertOctagon, Bell, Check, ChevronRight, Crosshair, LoaderCircle, RadioTower } from 'lucide-react'
import { api } from '../../../lib/api.js'
import { normalizeList } from '../../../lib/normalize.js'
import { subscribe } from '../../../lib/centrifuge.js'
import { useAuthStore } from '../../../stores/auth.js'

export interface GpsOperationalAlert {
  id: string
  vehicle_id?: string | null
  vehicle_reg?: string | null
  convoy_name?: string | null
  severity: string
  type: string
  title?: string | null
  message?: string | null
  body?: string | null
  created_at?: string | null
  triggered_at?: string | null
  acknowledged_at?: string | null
  resolved_at?: string | null
  lat?: number | string | null
  lng?: number | string | null
}

interface Props {
  onLocate: (alert: GpsOperationalAlert) => void
}

const SEVERITY_ORDER: Record<string, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
}

function ageLabel(timestamp?: string | null): string {
  if (!timestamp) return 'TIME NOT RECORDED'
  const epoch = Date.parse(timestamp)
  if (!Number.isFinite(epoch)) return 'TIME UNCONFIRMED'
  const seconds = Math.floor((Date.now() - epoch) / 1000)
  if (seconds < -60) return 'CLOCK SKEW'
  if (seconds < 60) return 'JUST NOW'
  if (seconds < 3600) return Math.floor(seconds / 60) + 'M AGO'
  if (seconds < 86400) return Math.floor(seconds / 3600) + 'H AGO'
  return Math.floor(seconds / 86400) + 'D AGO'
}

export function getGpsAlertCoordinate(alert: Pick<GpsOperationalAlert, 'lat' | 'lng'>): [number, number] | null {
  const rawLat = typeof alert.lat === 'string' ? alert.lat.trim() : alert.lat
  const rawLng = typeof alert.lng === 'string' ? alert.lng.trim() : alert.lng
  const lat = rawLat == null || rawLat === '' ? NaN : Number(rawLat)
  const lng = rawLng == null || rawLng === '' ? NaN : Number(rawLng)
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) return null
  return [lng, lat]
}

function severityKey(value: string | null | undefined): string {
  const key = typeof value === 'string' ? value.toLowerCase() : 'medium'
  return Object.prototype.hasOwnProperty.call(SEVERITY_ORDER, key) ? key : 'medium'
}

export default function GpsOperationalAlertRail({ onLocate }: Props) {
  const orgId = useAuthStore(state => state.user?.org_id ?? '')
  const queryClient = useQueryClient()

  const alertsQuery = useQuery({
    queryKey: ['gps-operational-alerts', orgId],
    queryFn: async () => {
      const response = await api.get('/alerts', { params: { limit: 100, resolved: 'false' } })
      const payload: unknown = response.data
      const rows = Array.isArray(payload)
        ? payload
        : payload && typeof payload === 'object'
          ? (payload as Record<string, unknown>).data
          : null
      if (!Array.isArray(rows)) throw new Error('invalid_alerts_payload')
      return normalizeList<GpsOperationalAlert>(payload)
    },
    enabled: !!orgId,
    staleTime: 8_000,
    refetchInterval: 20_000,
    retry: 1,
  })

  useEffect(() => {
    if (!orgId) return
    return subscribe<{ type?: string }>(`org#${orgId}`, event => {
      if (event.type === 'alert.new') {
        void queryClient.invalidateQueries({ queryKey: ['gps-operational-alerts', orgId] })
      }
    })
  }, [orgId, queryClient])

  const acknowledge = useMutation({
    mutationFn: (id: string) => api.patch(`/alerts/${id}/acknowledge`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['gps-operational-alerts', orgId] }),
    onError: () => queryClient.invalidateQueries({ queryKey: ['gps-operational-alerts', orgId] }),
  })

  const rows = useMemo(() => {
    const source = alertsQuery.data?.data ?? []
    return [...source].sort((a, b) => {
      const severity = (SEVERITY_ORDER[severityKey(a.severity)] ?? 2) -
        (SEVERITY_ORDER[severityKey(b.severity)] ?? 2)
      if (severity !== 0) return severity
      return Date.parse(b.triggered_at ?? b.created_at ?? '') -
        Date.parse(a.triggered_at ?? a.created_at ?? '')
    })
  }, [alertsQuery.data])

  const criticalCount = rows.filter(row => severityKey(row.severity) === 'critical').length
  const highCount = rows.filter(row => severityKey(row.severity) === 'high').length

  return (
    <aside className="gps-alert-rail" aria-label="Operational alert queue" data-state={alertsQuery.isError ? 'degraded' : alertsQuery.isLoading ? 'loading' : 'available'}>
      <header className="gps-alert-rail__header">
        <span className="gps-alert-rail__icon" aria-hidden="true">
          {alertsQuery.isError ? <RadioTower size={15} /> : <Bell size={15} />}
        </span>
        <div className="gps-alert-rail__heading">
          <span>OPERATIONS / SIGNAL QUEUE</span>
          <strong>Open alerts <b>{rows.length}</b></strong>
        </div>
        <span className="gps-alert-rail__severity" aria-label={criticalCount + ' critical and ' + highCount + ' high severity alerts'}>
          {criticalCount > 0 && <i data-severity="critical">{criticalCount} C</i>}
          {highCount > 0 && <i data-severity="high">{highCount} H</i>}
          {criticalCount === 0 && highCount === 0 && <i data-severity="neutral">ACTIVE</i>}
        </span>
      </header>

      {!orgId ? (
        <div className="gps-alert-rail__state gps-alert-rail__state--error">
          <AlertOctagon size={15} /> ORGANISATION SCOPE UNAVAILABLE
          <small>The alert service cannot be queried without an active organisation context.</small>
        </div>
      ) : alertsQuery.isLoading && rows.length === 0 ? (
        <div className="gps-alert-rail__state"><LoaderCircle size={14} className="gps-alert-rail__spin" /> ACQUIRING ALERTS</div>
      ) : alertsQuery.isError && rows.length === 0 ? (
        <div className="gps-alert-rail__state gps-alert-rail__state--error">
          <AlertOctagon size={15} /> ALERT SERVICE UNAVAILABLE
          <small>Position data remains separate. The alert queue could not be confirmed.</small>
        </div>
      ) : rows.length === 0 ? (
        <div className="gps-alert-rail__state gps-alert-rail__state--clear">
          <Check size={15} /> NO UNRESOLVED ALERTS
          <small>This is the alert service response, not a declaration that every asset is safe.</small>
        </div>
      ) : (
        <div className="gps-alert-rail__list">
          {rows.slice(0, 3).map(alert => {
            const severity = severityKey(alert.severity)
            const locationAvailable = getGpsAlertCoordinate(alert) !== null
            const created = alert.triggered_at ?? alert.created_at
            const title = alert.title?.trim() || alert.message?.trim() || alert.type.replace(/[._]/g, ' ')
            const detail = alert.body?.trim() || alert.message?.trim() || alert.type.replace(/[._]/g, ' ')
            const isAcknowledged = !!alert.acknowledged_at

            return (
              <article className="gps-alert-item" key={alert.id} data-severity={severity} data-acknowledged={isAcknowledged}>
                <span className="gps-alert-item__severity-mark" aria-hidden="true" />
                <div className="gps-alert-item__main">
                  <div className="gps-alert-item__meta">
                    <span>{severity.toUpperCase()}</span>
                    <time>{ageLabel(created)}</time>
                  </div>
                  <strong title={title}>{title}</strong>
                  <p>{detail}</p>
                  <div className="gps-alert-item__context">
                    {alert.vehicle_reg && <span>{alert.vehicle_reg}</span>}
                    {alert.convoy_name && <span>{alert.convoy_name}</span>}
                    <span>{locationAvailable ? 'COORDINATE ATTACHED' : 'NO COORDINATE'}</span>
                  </div>
                  <div className="gps-alert-item__actions">
                    <button type="button" className="gps-alert-item__locate" onClick={() => onLocate(alert)} disabled={!locationAvailable && !alert.vehicle_id && !alert.vehicle_reg}>
                      <Crosshair size={12} /> LOCATE <ChevronRight size={12} />
                    </button>
                    {isAcknowledged ? (
                      <span className="gps-alert-item__acknowledged"><Check size={11} /> ACKNOWLEDGED</span>
                    ) : (
                      <button type="button" className="gps-alert-item__ack" onClick={() => acknowledge.mutate(alert.id)} disabled={acknowledge.isPending}>
                        {acknowledge.isPending && acknowledge.variables === alert.id
                          ? <LoaderCircle size={11} className="gps-alert-rail__spin" />
                          : <Check size={11} />}
                        ACK
                      </button>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {acknowledge.isError && (
        <div className="gps-alert-rail__ack-error" role="alert">
          ACKNOWLEDGEMENT NOT CONFIRMED · CHECK THE ALERT STATE AND RETRY
        </div>
      )}
      {rows.length > 3 && (
        <footer className="gps-alert-rail__footer">
          {rows.length - 3} MORE OPEN ALERT{rows.length - 3 === 1 ? '' : 'S'} · PRIORITISED BY SEVERITY
        </footer>
      )}
      {alertsQuery.isError && rows.length > 0 && (
        <footer className="gps-alert-rail__footer gps-alert-rail__footer--degraded">
          SHOWING LAST CONFIRMED QUEUE · REFRESH FAILED
        </footer>
      )}
    </aside>
  )
}

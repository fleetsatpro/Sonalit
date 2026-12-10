import { useState, useEffect, useCallback } from 'react';
import type { CSSProperties } from 'react';
import { MapPin, ChevronRight, X } from 'lucide-react';
import { api } from '../lib/api.js';
import { subscribe } from '../lib/centrifuge.js';
import { useAuthStore } from '../stores/auth.js';
import { isDeviceSeenRecently, isGpsFixFresh, latestTimestamp } from '../lib/gpsFreshness.js';

const C = {
  bg:'#080C14', surf:'#0D1420', panel:'#111827', border:'#1E2D40',
  gold:'#F0B429', green:'#22c55e', red:'#ef4444', amber:'#f59e0b', blue:'#3b82f6',
  cyan:'#06b6d4', dim:'#374151', sub:'#6b7280', mid:'#94a3b8', txt:'#cbd5e1', hi:'#f1f5f9',
};

const STATUS_COLOR: Record<string, string> = {
  available: C.green, on_mission: C.amber, sos: C.red, offline: C.dim,
};
const STATUS_ORDER: Record<string, number> = { sos: 0, on_mission: 1, available: 2, offline: 3 };

interface FieldOfficer {
  id: string; name: string; badge_number?: string; badge?: string; phone?: string;
  zone?: string; assigned_zone?: string; route?: string; rank?: string; status: string;
  device_id?: string | null;
  gps_lat?: number; gps_lng?: number; gps_locked?: boolean;
  battery_pct?: number; signal_pct?: number;
  missions_total?: number; checkin_rate?: number; sos_events_total?: number; seals_verified?: number;
  shift_start?: string; last_seen_at?: string; last_gps_at?: string;
  device_model?: string; device_imei?: string; app_version?: string;
  android_version?: string; knox_version?: string;
  // The actual source the Live Fleet GPS map reads (guardian_devices.last_*,
  // written by heartbeat/location-batch syncs) — distinct from gps_lat/gps_lng
  // above, which nothing in production currently writes to. An officer only
  // appears on the live map once last_lat/last_lng are populated.
  last_lat?: number; last_lng?: number; last_speed?: number; last_seen?: string;
  last_fix_at?: string; last_checkin_at?: string;
}

type FixState = 'no_device' | 'no_fix' | 'gps_stale' | 'device_offline' | 'on_map';

// Heartbeat/device activity and GPS freshness are separate facts.
function officerFix(o: FieldOfficer, now = Date.now()): {
  lat?: number | undefined; lng?: number | undefined; at?: string | undefined; state: FixState;
} {
  const lat = o.last_lat ?? o.gps_lat;
  const lng = o.last_lng ?? o.gps_lng;
  const at = o.last_fix_at ?? o.last_gps_at;
  const lastActivity = latestTimestamp(o.last_seen, o.last_checkin_at);
  if (!o.device_id) return { state: 'no_device' };
  if (!isDeviceSeenRecently(lastActivity, now)) return { lat, lng, at, state: 'device_offline' };
  if (lat == null || lng == null) return { at, state: 'no_fix' };
  if (!isGpsFixFresh(at, now)) return { lat, lng, at, state: 'gps_stale' };
  return { lat, lng, at, state: 'on_map' };
}

interface ActivityEvent { id?: string; type?: string; event?: string; created_at?: string; ts?: string; }

function fmtRel(ts?: string | null): string {
  if (!ts) return '—';
  const s = Math.floor((Date.now() - new Date(ts).getTime()) / 1000);
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

function StatusPill({ status }: { status: string }) {
  const c = STATUS_COLOR[status] || C.sub;
  return (
    <span style={{ background: `${c}20`, border: `1px solid ${c}50`, borderRadius: 3, padding: '2px 7px', fontSize: 9, fontFamily: 'JetBrains Mono, monospace', fontWeight: 700, color: c, letterSpacing: '0.08em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>
      {status?.replace('_', ' ') || 'unknown'}
    </span>
  );
}

function HealthBars({ battery, signal, gpsLocked }: { battery?: number | undefined; signal?: number | undefined; gpsLocked?: boolean | undefined }) {
  const bars = [
    { label: 'BAT', val: battery ?? 0, color: (battery ?? 0) < 20 ? C.red : (battery ?? 0) < 50 ? C.amber : C.green },
    { label: 'SIG', val: signal ?? 0, color: (signal ?? 0) < 30 ? C.red : C.green },
    { label: 'GPS', val: gpsLocked ? 100 : 0, color: gpsLocked ? C.green : C.sub },
  ];
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 3, width: 70 }}>
      {bars.map(({ label, val, color }) => (
        <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 8, color: C.sub, width: 22, flexShrink: 0 }}>{label}</span>
          <div style={{ flex: 1, height: 4, background: C.panel, borderRadius: 2, overflow: 'hidden' }}>
            <div style={{ width: `${val}%`, height: '100%', background: color, borderRadius: 2 }} />
          </div>
        </div>
      ))}
    </div>
  );
}

const OVERLAY: CSSProperties = { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 };
const MBOX: CSSProperties = { background: C.surf, border: `1px solid ${C.border}`, borderRadius: 8, padding: 20, width: '100%', maxWidth: 480, maxHeight: '90vh', overflowY: 'auto' };

function ModalHeader({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
      <span style={{ fontFamily: 'Barlow Condensed, sans-serif', fontWeight: 800, fontSize: 16, color: C.gold, letterSpacing: '0.08em' }}>{title}</span>
      <button onClick={onClose} style={{ background: 'none', border: 'none', color: C.sub, cursor: 'pointer', padding: 4 }}><X size={16} /></button>
    </div>
  );
}

const INPUT_S: CSSProperties = { width: '100%', background: C.panel, border: `1px solid ${C.border}`, borderRadius: 4, padding: '7px 10px', fontSize: 11, color: C.txt, outline: 'none', fontFamily: 'Inter, sans-serif', boxSizing: 'border-box' };

function EnrollOfficerModal({ onClose, onEnrolled }: { onClose: () => void; onEnrolled: () => void }) {
  const [form, setForm] = useState({ name: '', badge_number: '', phone: '', assigned_zone: '', status: 'offline' });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  async function submit() {
    if (!form.name.trim() || !form.badge_number.trim() || !form.phone.trim()) {
      setErr('Name, badge number and phone are required');
      return;
    }
    setSaving(true); setErr('');
    try {
      await api.post('/field-officers', { ...form, assigned_zone: form.assigned_zone || undefined });
      onEnrolled();
      onClose();
    } catch (ex: unknown) {
      const msg = ex && typeof ex === 'object' && 'response' in ex
        ? (ex as { response?: { data?: { message?: string } } }).response?.data?.message
        : undefined;
      setErr(msg || 'Failed to enroll officer — try again');
    } finally { setSaving(false); }
  }

  const field = (label: string, key: string, placeholder?: string) => (
    <div style={{ marginBottom: 10 }}>
      <label style={{ display: 'block', fontFamily: 'Barlow Condensed, sans-serif', fontWeight: 700, fontSize: 10, color: C.sub, letterSpacing: '0.08em', marginBottom: 4 }}>{label}</label>
      <input value={(form as Record<string, string>)[key]} onChange={set(key)} placeholder={placeholder}
        style={INPUT_S} />
    </div>
  );

  return (
    <div style={OVERLAY} onClick={onClose}>
      <div style={MBOX} onClick={e => e.stopPropagation()}>
        <ModalHeader title="ENROLL FIELD OFFICER" onClose={onClose} />
        {field('FULL NAME *', 'name', 'e.g. John Mwangi')}
        {field('BADGE NUMBER *', 'badge_number', 'e.g. KPS-2024-001')}
        {field('PHONE *', 'phone', 'e.g. +254712345678')}
        {field('ASSIGNED ZONE', 'assigned_zone', 'e.g. Westlands Sector 3')}
        <div style={{ marginBottom: 10 }}>
          <label style={{ display: 'block', fontFamily: 'Barlow Condensed, sans-serif', fontWeight: 700, fontSize: 10, color: C.sub, letterSpacing: '0.08em', marginBottom: 4 }}>INITIAL STATUS</label>
          <select value={form.status} onChange={set('status')} style={{ ...INPUT_S, color: C.txt }}>
            <option value="offline">Offline</option>
            <option value="available">Available</option>
          </select>
        </div>
        {err && <div style={{ color: C.red, fontSize: 10, fontFamily: 'JetBrains Mono, monospace', marginBottom: 10 }}>{err}</div>}
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={onClose} style={{ flex: 1, background: C.panel, border: `1px solid ${C.border}`, borderRadius: 4, padding: 9, color: C.mid, fontSize: 11, fontFamily: 'JetBrains Mono, monospace', cursor: 'pointer' }}>CANCEL</button>
          <button onClick={submit} disabled={saving}
            style={{ flex: 2, background: saving ? C.dim : C.gold, border: 'none', borderRadius: 4, padding: 9, fontFamily: 'Barlow Condensed, sans-serif', fontWeight: 800, fontSize: 13, letterSpacing: '0.08em', color: saving ? C.sub : '#000', cursor: saving ? 'not-allowed' : 'pointer' }}>
            {saving ? 'ENROLLING…' : 'ENROLL OFFICER'}
          </button>
        </div>
      </div>
    </div>
  );
}

function AssignZoneModal({ officer, onClose, onSaved }: { officer: FieldOfficer; onClose: () => void; onSaved: () => void }) {
  const [zone, setZone] = useState(officer.assigned_zone || officer.zone || '');
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    try {
      await api.patch(`/field-officers/${officer.id}`, { assigned_zone: zone });
      onSaved(); onClose();
    } catch { } finally { setSaving(false); }
  }

  return (
    <div style={OVERLAY} onClick={onClose}>
      <div style={{ ...MBOX, maxWidth: 360 }} onClick={e => e.stopPropagation()}>
        <ModalHeader title="ASSIGN ZONE" onClose={onClose} />
        <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 10, color: C.sub, marginBottom: 12 }}>
          Officer: {officer.name} · {officer.badge_number || officer.badge || '—'}
        </div>
        <input value={zone} onChange={e => setZone(e.target.value)} placeholder="e.g. Westlands Sector 3"
          style={{ ...INPUT_S, marginBottom: 12 }} />
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={onClose} style={{ flex: 1, background: C.panel, border: `1px solid ${C.border}`, borderRadius: 4, padding: 8, color: C.mid, fontSize: 11, fontFamily: 'JetBrains Mono, monospace', cursor: 'pointer' }}>CANCEL</button>
          <button onClick={save} disabled={saving}
            style={{ flex: 2, background: C.gold, border: 'none', borderRadius: 4, padding: 8, fontFamily: 'Barlow Condensed, sans-serif', fontWeight: 800, fontSize: 13, letterSpacing: '0.08em', color: '#000', cursor: 'pointer' }}>
            {saving ? 'SAVING…' : 'SAVE ZONE'}
          </button>
        </div>
      </div>
    </div>
  );
}

function SosStrip({ officers }: { officers: FieldOfficer[] }) {
  const sos = officers.filter(o => o.status === 'sos');
  if (!sos.length) return null;
  const top = sos[0]!;
  const fix = officerFix(top);
  return (
    <div style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.4)', borderRadius: 6, padding: '10px 16px', display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12, flexWrap: 'wrap' }}>
      <div style={{ width: 8, height: 8, borderRadius: '50%', background: C.red, animation: 'sosPulse 1s infinite', flexShrink: 0 }} />
      <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 11, fontWeight: 700, color: C.red, letterSpacing: '0.1em' }}>
        SOS — {top.name} · {top.badge_number || top.badge || '—'}
      </span>
      {fix.lat != null && <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 10, color: C.mid }}>{Number(fix.lat).toFixed(4)}, {Number(fix.lng).toFixed(4)}</span>}
      {top.battery_pct != null && <span style={{ color: C.amber, fontSize: 10, fontFamily: 'JetBrains Mono, monospace' }}>BAT {top.battery_pct}%</span>}
      <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
        <button onClick={() => top.phone && (window.location.href = `tel:${top.phone}`)}
          style={{ background: C.red, color: '#fff', border: 'none', borderRadius: 4, padding: '4px 12px', fontSize: 10, fontWeight: 700, cursor: 'pointer', fontFamily: 'JetBrains Mono, monospace' }}>CALL NOW</button>
        <button style={{ background: 'rgba(239,68,68,0.15)', color: C.red, border: `1px solid ${C.red}40`, borderRadius: 4, padding: '4px 12px', fontSize: 10, fontWeight: 700, cursor: 'pointer', fontFamily: 'JetBrains Mono, monospace' }}>DISPATCH</button>
      </div>
      {sos.length > 1 && <span style={{ fontSize: 10, color: C.red, fontFamily: 'JetBrains Mono, monospace' }}>+{sos.length - 1} more</span>}
    </div>
  );
}

function ExpandedRow({ officer }: { officer: FieldOfficer }) {
  const [activity, setActivity] = useState<ActivityEvent[]>([]);
  useEffect(() => {
    api.get<{ data?: ActivityEvent[] } | ActivityEvent[]>(`/field-officers/${officer.id}/activity`, { params: { limit: 5 } })
      .then(r => { const d = r.data; setActivity(Array.isArray(d) ? d : (d?.data ?? [])); })
      .catch(() => {});
  }, [officer.id]);
  const badge = officer.badge_number || officer.badge || '—';
  const imei = officer.device_imei ? `${officer.device_imei.slice(0, 4)}…${officer.device_imei.slice(-4)}` : '—';
  return (
    <tr>
      <td colSpan={8} style={{ background: C.panel, padding: '12px 16px', borderBottom: `1px solid ${C.border}` }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
          {[
            ['PROFILE', [['Badge', badge], ['Phone', officer.phone || '—'], ['Zone', officer.assigned_zone || officer.zone || '—'], ['Route', officer.route || '—'], ['Rank', officer.rank || '—']]],
            ['DEVICE', [['Model', officer.device_model || '—'], ['IMEI', imei], ['App Ver', officer.app_version || '—'], ['Android', officer.android_version || '—'], ['Knox', officer.knox_version || '—']]],
            ['PERFORMANCE', [['Missions', String(officer.missions_total ?? '—')], ['Check-in Rate', officer.checkin_rate != null ? `${officer.checkin_rate}%` : '—'], ['SOS Events', String(officer.sos_events_total ?? 0)], ['Seals Verified', String(officer.seals_verified ?? 0)], ['Shift Start', officer.shift_start ? fmtRel(officer.shift_start) : '—']]],
          ].map(([title, rows]) => (
            <div key={String(title)}>
              <div style={{ fontFamily: 'Barlow Condensed, sans-serif', fontWeight: 700, fontSize: 10, color: C.gold, letterSpacing: '0.08em', marginBottom: 6, textTransform: 'uppercase' }}>{String(title)}</div>
              {(rows as [string, string][]).map(([k, v]) => (
                <div key={k} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ color: C.sub, fontSize: 10 }}>{k}</span>
                  <span style={{ color: C.txt, fontSize: 10, fontFamily: 'JetBrains Mono, monospace' }}>{v}</span>
                </div>
              ))}
            </div>
          ))}
          <div>
            <div style={{ fontFamily: 'Barlow Condensed, sans-serif', fontWeight: 700, fontSize: 10, color: C.gold, letterSpacing: '0.08em', marginBottom: 6 }}>RECENT ACTIVITY</div>
            {activity.length === 0
              ? <div style={{ color: C.sub, fontSize: 10 }}>No recent events</div>
              : activity.slice(0, 5).map((ev, i) => (
                <div key={i} style={{ display: 'flex', gap: 6, marginBottom: 5 }}>
                  <div style={{ width: 4, height: 4, borderRadius: '50%', background: C.blue, marginTop: 4, flexShrink: 0 }} />
                  <div>
                    <div style={{ color: C.txt, fontSize: 10 }}>{ev.type || ev.event}</div>
                    <div style={{ color: C.sub, fontSize: 9, fontFamily: 'JetBrains Mono, monospace' }}>{fmtRel(ev.created_at || ev.ts)}</div>
                  </div>
                </div>
              ))}
          </div>
        </div>
      </td>
    </tr>
  );
}

const ACTION_MAP: Record<string, [string, string, boolean][]> = {
  sos:        [['CALL NOW', C.red, true], ['TRACK', C.amber, false], ['DISPATCH', C.gold, false]],
  on_mission: [['TRACK LIVE', C.gold, false], ['MESSAGE', C.blue, false], ['PROFILE', C.mid, false]],
  available:  [['ASSIGN', C.gold, false], ['MESSAGE', C.blue, false], ['PROFILE', C.mid, false]],
  offline:    [['PING', C.amber, false], ['MESSAGE', C.blue, false], ['PROFILE', C.mid, false]],
};

function OfficerActions({ officer, onAssign, onExpand }: { officer: FieldOfficer; onAssign: (o: FieldOfficer) => void; onExpand: () => void }) {
  function handle(label: string) {
    if (label === 'CALL NOW') { if (officer.phone) window.location.href = `tel:${officer.phone}`; return; }
    if (label === 'MESSAGE') { if (officer.phone) window.location.href = `sms:${officer.phone}`; return; }
    if (label === 'ASSIGN') { onAssign(officer); return; }
    onExpand();
  }
  const actions: [string, string, boolean][] = ACTION_MAP[officer.status] ?? ACTION_MAP['offline'] ?? [];
  return (
    <div style={{ display: 'flex', gap: 4 }}>
      {actions.map(([label, color, primary]) => (
        <button key={label} onClick={() => handle(label)}
          style={{ background: primary ? color : `${color}18`, border: `1px solid ${primary ? color : color + '40'}`, borderRadius: 3, padding: '3px 7px', fontSize: 9, fontFamily: 'JetBrains Mono, monospace', fontWeight: 700, color: primary ? '#fff' : color, cursor: 'pointer', whiteSpace: 'nowrap' }}>
          {label}
        </button>
      ))}
    </div>
  );
}

export default function FieldOfficers() {
  const user = useAuthStore(s => s.user);
  const [officers, setOfficers] = useState<FieldOfficer[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ status: '', search: '' });
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [liveEvents, setLiveEvents] = useState<{ label: string; ts: string }[]>([]);
  const [showEnroll, setShowEnroll] = useState(false);
  const [assignOfficer, setAssignOfficer] = useState<FieldOfficer | null>(null);

  const load = useCallback((silent = false) => {
    if (!silent) setLoading(true);
    const params: Record<string, string> = {};
    if (filters.status) params['status'] = filters.status;
    api.get<{ data?: FieldOfficer[] } | FieldOfficer[]>('/field-officers', { params })
      .then(r => { const d = r.data; setOfficers(Array.isArray(d) ? d : (d?.data ?? [])); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [filters.status]);

  useEffect(() => { load(); }, [load]);

  // Re-evaluate device-presence age even when no location event arrives.
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!document.hidden) load(true);
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [load]);

  useEffect(() => {
    if (!user?.org_id) return;
    return subscribe<{
      type?: string; officer_id?: string; label?: string; device_id?: string;
      lat?: number; lng?: number; speed?: number; timestamp?: string; last_seen_at?: string;
    }>(`org#${user.org_id}`, (msg) => {
      if (msg.type === 'officer:updated') load();
      if (msg.type === 'location' && msg.device_id) {
        const receivedAt = msg.last_seen_at ?? new Date().toISOString();
        setOfficers(prev => prev.map(o => o.device_id === msg.device_id ? {
          ...o,
          ...(msg.lat != null && { last_lat: msg.lat }),
          ...(msg.lng != null && { last_lng: msg.lng }),
          ...(msg.speed != null && { last_speed: msg.speed }),
          last_fix_at: msg.timestamp ?? o.last_fix_at,
          last_seen: receivedAt,
        } : o));
      }
      if (msg.label) setLiveEvents(prev => [{ label: msg.label!, ts: new Date().toISOString() }, ...prev].slice(0, 20));
    });
  }, [user?.org_id, load]);

  const sorted = [...officers].sort((a, b) => (STATUS_ORDER[a.status] ?? 4) - (STATUS_ORDER[b.status] ?? 4));
  const filtered = filters.search
    ? sorted.filter(o => {
        const q = filters.search.toLowerCase();
        return o.name?.toLowerCase().includes(q) || o.badge_number?.toLowerCase().includes(q) || o.phone?.includes(q);
      })
    : sorted;

  const thS = { padding: '6px 10px', fontFamily: 'Barlow Condensed, sans-serif', fontWeight: 700, fontSize: 10, color: C.sub, textTransform: 'uppercase' as const, letterSpacing: '0.08em', borderBottom: `1px solid ${C.border}`, textAlign: 'left' as const, whiteSpace: 'nowrap' as const };

  return (
    <div style={{ padding: 16, background: C.bg, minHeight: '100vh', fontFamily: 'Inter, sans-serif', fontSize: 12 }}>
      <style>{`@keyframes sosPulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.5;transform:scale(1.3)}}`}</style>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
        <div>
          <h1 style={{ fontFamily: 'Barlow Condensed, sans-serif', fontWeight: 800, fontSize: 20, color: C.gold, textTransform: 'uppercase', letterSpacing: '0.08em', margin: 0 }}>FIELD OFFICERS</h1>
          <p style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 10, color: C.sub, margin: '2px 0 0' }}>
            {officers.length} OFFICERS · {officers.filter(o => o.status === 'available').length} AVAILABLE · {officers.filter(o => o.status === 'sos').length} SOS
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {([['AVAILABLE', C.green], ['ON MISSION', C.amber], ['SOS', C.red], ['OFFLINE', C.dim]] as [string, string][]).map(([label, color]) => {
            const count = officers.filter(o => o.status === label.toLowerCase().replace(' ', '_')).length;
            return (
              <div key={label} style={{ background: `${color}18`, border: `1px solid ${color}40`, borderRadius: 4, padding: '4px 10px', textAlign: 'center' }}>
                <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 14, fontWeight: 700, color, lineHeight: 1 }}>{count}</div>
                <div style={{ fontFamily: 'Barlow Condensed, sans-serif', fontSize: 9, color: C.sub, letterSpacing: '0.08em' }}>{label}</div>
              </div>
            );
          })}
          <button onClick={() => setShowEnroll(true)}
            style={{ background: `${C.gold}18`, border: `1px solid ${C.gold}50`, borderRadius: 4, padding: '7px 14px', color: C.gold, fontSize: 11, fontFamily: 'Barlow Condensed, sans-serif', fontWeight: 700, letterSpacing: '0.08em', cursor: 'pointer' }}>
            + ENROLL OFFICER
          </button>
        </div>
      </div>

      <SosStrip officers={officers} />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: 12 }}>
        <div>
          <div style={{ background: C.surf, border: `1px solid ${C.border}`, borderRadius: 6, height: 120, marginBottom: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ textAlign: 'center' }}>
              <MapPin size={18} style={{ color: C.gold, marginBottom: 4 }} />
              <div style={{ fontFamily: 'Barlow Condensed, sans-serif', fontWeight: 700, fontSize: 11, color: C.gold, letterSpacing: '0.1em' }}>GPS MAP</div>
              <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 9, color: C.sub, marginTop: 2 }}>{officers.filter(o => officerFix(o).state === 'on_map').length} of {officers.length} on Live Fleet GPS</div>
              {officers.some(o => officerFix(o).state === 'no_device') && (
                <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 9, color: C.red, marginTop: 2 }}>
                  {officers.filter(o => officerFix(o).state === 'no_device').length} with no device linked
                </div>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, marginBottom: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            {['', 'available', 'on_mission', 'sos', 'offline'].map(s => (
              <button key={s} onClick={() => setFilters(f => ({ ...f, status: s }))}
                style={{ padding: '4px 10px', borderRadius: 3, border: `1px solid ${filters.status === s ? C.gold + '60' : C.border}`, background: filters.status === s ? `${C.gold}14` : C.surf, color: filters.status === s ? C.gold : C.mid, fontSize: 10, fontFamily: 'JetBrains Mono, monospace', cursor: 'pointer', fontWeight: 600 }}>
                {s || 'ALL'}
              </button>
            ))}
            <input value={filters.search} onChange={e => setFilters(f => ({ ...f, search: e.target.value }))}
              placeholder="Search name / badge…"
              style={{ marginLeft: 'auto', background: C.surf, border: `1px solid ${C.border}`, borderRadius: 4, padding: '4px 10px', fontSize: 11, color: C.txt, outline: 'none', width: 180, fontFamily: 'Inter, sans-serif' }} />
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: 40, color: C.sub, fontFamily: 'JetBrains Mono, monospace', fontSize: 11 }}>Loading…</div>
          ) : (
            <div style={{ background: C.surf, border: `1px solid ${C.border}`, borderRadius: 6, overflow: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                <thead>
                  <tr style={{ background: C.panel }}>
                    <th style={{ ...thS, width: 24 }} /><th style={thS}>Officer</th><th style={thS}>Status</th>
                    <th style={thS}>Zone</th><th style={thS}>Last GPS</th><th style={thS}>Health</th>
                    <th style={{ ...thS, textAlign: 'center' }}>Missions</th><th style={thS}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(o => {
                    const exp = expandedId === o.id;
                    const fix = officerFix(o);
                    return (
                      <>
                        <tr key={o.id} style={{ borderBottom: `1px solid ${C.border}`, background: exp ? C.panel : 'transparent', cursor: 'pointer' }}
                          onClick={() => setExpandedId(prev => prev === o.id ? null : o.id)}>
                          <td style={{ padding: '8px 10px' }}><ChevronRight size={12} style={{ color: C.sub, transform: exp ? 'rotate(90deg)' : 'none', transition: 'transform 0.15s' }} /></td>
                          <td style={{ padding: '8px 10px' }}>
                            <div style={{ fontFamily: 'Inter, sans-serif', fontSize: 11, fontWeight: 600, color: C.hi }}>{o.name || '—'}</div>
                            <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 9, color: C.sub }}>{o.badge_number || o.badge || '—'}</div>
                          </td>
                          <td style={{ padding: '8px 10px' }}><StatusPill status={o.status} /></td>
                          <td style={{ padding: '8px 10px', fontFamily: 'JetBrains Mono, monospace', fontSize: 10, color: C.mid }}>{o.assigned_zone || o.zone || '—'}</td>
                          <td style={{ padding: '8px 10px' }}>
                            {(fix.state === 'on_map' || fix.state === 'gps_stale' || fix.state === 'device_offline') && fix.lat != null && fix.lng != null && (
                              <>
                                <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 9, color: C.txt }}>{Number(fix.lat).toFixed(4)}, {Number(fix.lng).toFixed(4)}</div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 1 }}>
                                  <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 9, color: C.sub }}>{fmtRel(fix.at)}</span>
                                  <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 8, fontWeight: 700, letterSpacing: '0.05em', color: fix.state === 'on_map' ? C.green : fix.state === 'gps_stale' ? C.amber : C.red }}>
                                    {fix.state === 'on_map' ? 'ON MAP' : fix.state === 'gps_stale' ? 'GPS STALE' : 'DEVICE OFFLINE'}
                                  </span>
                                </div>
                              </>
                            )}
                            {fix.state === 'no_fix' && (
                              <span style={{ color: C.amber, fontSize: 9, fontFamily: 'JetBrains Mono, monospace' }} title="Device is connected but has not supplied a valid GPS coordinate yet">NO FIX YET</span>
                            )}
                            {fix.state === 'no_device' && (
                              <span style={{ color: C.red, fontSize: 9, fontFamily: 'JetBrains Mono, monospace', fontWeight: 700 }} title="No Guardian device linked to this officer at all — link one via Assign">NO DEVICE</span>
                            )}
                          </td>
                          <td style={{ padding: '8px 10px' }}><HealthBars battery={o.battery_pct} signal={o.signal_pct} gpsLocked={o.gps_locked} /></td>
                          <td style={{ padding: '8px 10px', textAlign: 'center', fontFamily: 'JetBrains Mono, monospace', fontSize: 11, fontWeight: 700, color: C.blue }}>{o.missions_total ?? 0}</td>
                          <td style={{ padding: '8px 10px' }} onClick={e => e.stopPropagation()}>
                            <OfficerActions officer={o} onAssign={setAssignOfficer} onExpand={() => setExpandedId(prev => prev === o.id ? null : o.id)} />
                          </td>
                        </tr>
                        {exp && <ExpandedRow key={`exp-${o.id}`} officer={o} />}
                      </>
                    );
                  })}
                  {!filtered.length && <tr><td colSpan={8} style={{ textAlign: 'center', padding: 24, color: C.sub, fontFamily: 'JetBrains Mono, monospace', fontSize: 11 }}>No officers match filters</td></tr>}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ background: C.surf, border: `1px solid ${C.border}`, borderRadius: 6, padding: 12 }}>
            <div style={{ fontFamily: 'Barlow Condensed, sans-serif', fontWeight: 700, fontSize: 12, color: C.gold, letterSpacing: '0.08em', marginBottom: 8 }}>LIVE ACTIVITY</div>
            {liveEvents.length === 0
              ? <div style={{ color: C.sub, fontSize: 10 }}>Waiting for events…</div>
              : liveEvents.map((ev, i) => (
                <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 6 }}>
                  <div style={{ width: 5, height: 5, borderRadius: '50%', background: C.gold, marginTop: 3, flexShrink: 0 }} />
                  <div>
                    <div style={{ color: C.txt, fontSize: 10 }}>{ev.label}</div>
                    <div style={{ color: C.sub, fontSize: 9, fontFamily: 'JetBrains Mono, monospace' }}>{fmtRel(ev.ts)}</div>
                  </div>
                </div>
              ))}
          </div>
          <div style={{ background: C.surf, border: `1px solid ${C.border}`, borderRadius: 6, padding: 12 }}>
            <div style={{ fontFamily: 'Barlow Condensed, sans-serif', fontSize: 12, fontWeight: 700, color: C.gold, letterSpacing: '0.08em', marginBottom: 8 }}>SHIFT STATS</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {([
                ['Missions Today', officers.reduce((s, o) => s + (o.missions_total || 0), 0), C.blue],
                ['Avg Check-in', officers.length ? Math.round(officers.reduce((s, o) => s + (o.checkin_rate || 0), 0) / officers.length) + '%' : '—', C.green],
                ['SOS Events', officers.reduce((s, o) => s + (o.sos_events_total || 0), 0), C.red],
                ['Seals Verified', officers.reduce((s, o) => s + (o.seals_verified || 0), 0), C.amber],
              ] as [string, number | string, string][]).map(([label, val, color]) => (
                <div key={label} style={{ background: C.panel, borderRadius: 4, padding: '8px 10px' }}>
                  <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 16, fontWeight: 700, color, lineHeight: 1 }}>{val}</div>
                  <div style={{ fontSize: 10, color: C.sub, marginTop: 2 }}>{label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {showEnroll && <EnrollOfficerModal onClose={() => setShowEnroll(false)} onEnrolled={load} />}
      {assignOfficer && <AssignZoneModal officer={assignOfficer} onClose={() => setAssignOfficer(null)} onSaved={load} />}
    </div>
  );
}

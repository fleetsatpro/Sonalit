import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { getVisibleNavGroups, isIntelligenceAdminRole, NAV_GROUPS } from './navigation.js';

const routerSource = readFileSync(new URL('../router.tsx', import.meta.url), 'utf8');
const copilotSource = readFileSync(new URL('../pages/Copilot.tsx', import.meta.url), 'utf8');
const orbitSource = readFileSync(new URL('../pages/Orbit.tsx', import.meta.url), 'utf8');
const orbitCss = readFileSync(new URL('../styles/orbit.css', import.meta.url), 'utf8');
const communications = readFileSync(new URL('../pages/Communications.jsx', import.meta.url), 'utf8');
const communicationsShell = readFileSync(new URL('../pages/CommunicationsControlPlane.js', import.meta.url), 'utf8');
const communicationsAuthority = readFileSync(new URL('../pages/CommunicationsAuthorityV2.tsx', import.meta.url), 'utf8');
const communicationsPublications = readFileSync(new URL('../pages/CommunicationsPublications.jsx', import.meta.url), 'utf8');
const clientPulse = readFileSync(new URL('../pages/cds/ClientPulseSettings.tsx', import.meta.url), 'utf8');

function visiblePaths(role: unknown): string[] {
  return getVisibleNavGroups(role).flatMap((group) => group.items.map((item) => item.path));
}

describe('canonical application navigation', () => {
  it('recognizes only the explicitly authorized Intelligence Centre roles', () => {
    expect(isIntelligenceAdminRole('admin')).toBe(true);
    expect(isIntelligenceAdminRole('super_admin')).toBe(true);
    expect(isIntelligenceAdminRole('Admin')).toBe(true);
    expect(isIntelligenceAdminRole('dispatcher')).toBe(false);
    expect(isIntelligenceAdminRole('ops_manager')).toBe(false);
    expect(isIntelligenceAdminRole(undefined)).toBe(false);
    expect(isIntelligenceAdminRole(null)).toBe(false);
  });

  it('does not expose the admin-only Intelligence Centre in non-admin menus', () => {
    for (const role of ['dispatcher', 'ops_manager', 'driver', 'client', null, undefined]) {
      expect(visiblePaths(role)).not.toContain('/intelligence');
    }
  });

  it('shows Intelligence Centre to admins while leaving route authorization separate', () => {
    expect(visiblePaths('admin')).toContain('/intelligence');
    expect(visiblePaths('super_admin')).toContain('/intelligence');
  });

  it('lists Guardian once and does not repeat a destination across folders', () => {
    const paths = visiblePaths('admin');
    expect(paths.filter((path) => path === '/guardian')).toHaveLength(1);
    expect(new Set(paths).size).toBe(paths.length);
  });

  it('does not mutate the canonical registry while filtering by role', () => {
    const before = NAV_GROUPS.map((group) => group.items.map((item) => item.path));
    getVisibleNavGroups('dispatcher');
    getVisibleNavGroups('admin');
    expect(NAV_GROUPS.map((group) => group.items.map((item) => item.path))).toEqual(before);
  });

  it('does not leave an empty Intelligence folder for non-admin users', () => {
    expect(getVisibleNavGroups('dispatcher').some((group) => group.label === 'Intelligence Centre')).toBe(false);
    expect(getVisibleNavGroups('admin').some((group) => group.label === 'Intelligence Centre')).toBe(true);
  });

  it('exposes one Copilot destination and keeps the older AI URLs as compatibility redirects', () => {
    const paths = visiblePaths('admin');
    expect(paths.filter((path) => path === '/copilot')).toHaveLength(1);
    expect(paths).not.toContain('/ai-decisions');
    expect(routerSource).toContain("path:'/ai',beforeLoad:()=>{throw redirect({to:'/copilot',replace:true})}");
    expect(routerSource).toContain("path:'/ai-decisions',beforeLoad:()=>{throw redirect({to:'/copilot',replace:true})}");
    expect(routerSource).toContain("path:'/copilot',component:lazyRouteComponent(()=>import('./pages/Copilot.js'))");
    expect(routerSource).not.toContain("import('./pages/AIDecision.js')");
  });

  it('keeps unique AI decision evidence and feedback in the canonical Copilot page', () => {
    for (const contract of [
      "['ai-anomalies']",
      'Independent agent findings',
      'Operational artifacts reported by dispatch',
      'Decision outcome feedback',
      '/ai/dispatch/confirm',
      '/ai/decision/history?limit=12',
    ]) {
      expect(copilotSource).toContain(contract);
    }
  });

  it('uses distinct labels for alerts, Guardian reconstruction and communications control', () => {
    const labelFor = (path: string) => NAV_GROUPS.flatMap((group) => group.items).find((item) => item.path === path)?.label;
    expect(labelFor('/alerts')).toBe('Alerts & Cases');
    expect(labelFor('/incidents')).toBe('Guardian Event Reconstruction');
    expect(labelFor('/messages')).toBe('Ops Comms Channels');
    expect(labelFor('/communications')).toBe('Communications Control');
  });

  it('makes Orbit workspace folders operable without hover and exposes expanded state', () => {
    expect(orbitSource).toContain('const [expandedGroup, setExpandedGroup] = useState<string | null>(null)');
    expect(orbitSource).toContain('aria-expanded={expanded}');
    expect(orbitSource).toContain('aria-controls={groupId}');
    expect(orbitSource).toContain('hidden={!expanded}');
    expect(orbitSource).toContain('setExpandedGroup((current) => current === group.label ? null : group.label)');
    expect(orbitSource).toContain('getVisibleNavGroups(role)');
  });

  it('provides visible keyboard focus and keeps collapsed workspace links out of navigation', () => {
    expect(orbitCss).toContain('.m-strip-head:focus-visible');
    expect(orbitCss).toContain('outline:3px solid var(--son-theme-accent)');
    expect(orbitCss).toContain('.m-strip-body[hidden]{display:none}');
    expect(orbitCss).toContain('min-height:76px');
    expect(orbitCss).not.toContain('.m-strip:hover .m-strip-body');
  });

  it('keeps supporting Communications screens above the former 8–11px label floor', () => {
    for (const source of [communicationsAuthority, communicationsPublications, clientPulse]) {
      expect(source).not.toMatch(/text-\[(?:8|9|10|11)px\]/);
    }
  });

  it('keeps one communications workspace selector instead of nesting duplicate screens', () => {
    expect(communicationsShell).toContain('Publications');
    expect(communicationsShell).toContain('Distribution');
    expect(communicationsShell).toContain('Client Pulse');
    expect(communicationsShell).toContain('Authority');
    expect(communicationsShell).toContain('aria-label="Communications workspaces"');
    expect(communicationsShell).toContain('role="tablist"');
    expect(communicationsShell).toContain('role="tab"');
    expect(communicationsShell).toContain('aria-selected={view===id}');
    expect(communicationsShell).toContain('role="tabpanel"');
    expect(communicationsShell).toContain("'ArrowRight','ArrowLeft','Home','End'");
    expect(communicationsShell).toContain('min-h-11');
    expect(communications).toContain('<Clients onEnroll');
    expect(communications).not.toContain('ClientPulseSettingsView');
    expect(communications).not.toContain('CommunicationsAuthorityV2');
    expect(communications).not.toContain('<nav');
  });
});

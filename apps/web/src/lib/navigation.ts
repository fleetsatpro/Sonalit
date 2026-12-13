export interface NavItem {
  path: string;
  art: string;
  label: string;
}

export interface NavGroup {
  label: string;
  hue: string;
  items: NavItem[];
}

/**
 * Canonical application navigation registry.
 *
 * Keep access policy here instead of duplicating role predicates in individual
 * menu components. Route-level authorization remains mandatory in router.tsx;
 * hiding a destination is a discoverability rule, never an authorization
 * boundary.
 */
export const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Command',
    hue: '255,178,62',
    items: [
      { path: '/command', art: 'nav-command', label: 'Command Center' },
      { path: '/gps', art: 'nav-gps', label: 'GPS Live' },
      { path: '/gev', art: 'nav-globe', label: "God's Eye View" },
      { path: '/weather-studio', art: 'nav-weather', label: 'Weather Studio' },
      { path: '/replay', art: 'nav-analytics', label: 'Ops Replay' },
      { path: '/panic-center', art: 'nav-beacon', label: 'Panic Center' },
      { path: '/messages', art: 'nav-headset', label: 'Ops Comms Channels' },
      { path: '/copilot', art: 'nav-command', label: 'Sonalit Copilot' },
    ],
  },
  {
    label: 'Security',
    hue: '255,59,92',
    items: [
      { path: '/alerts', art: 'nav-beacon', label: 'Alerts & Cases' },
      { path: '/signal-health', art: 'nav-satellite', label: 'Signal Integrity' },
      { path: '/guardian', art: 'nav-shield', label: 'Guardian AI' },
      { path: '/optical-recon', art: 'nav-camera', label: 'Optical Recon' },
      { path: '/geofences', art: 'nav-map', label: 'Geofences' },
      { path: '/corridor', art: 'nav-camera', label: 'XD Live Surveillance' },
      { path: '/rules', art: 'nav-dossier', label: 'Rules' },
      { path: '/route-analysis', art: 'nav-map', label: 'Route Safety' },
      { path: '/identity', art: 'nav-shield', label: 'Identity & Access' },
    ],
  },
  {
    label: 'Protective Mobility',
    hue: '76,190,160',
    items: [
      { path: '/sjm', art: 'nav-aircraft', label: 'Secure Journey Management' },
      { path: '/sjm/field', art: 'nav-suv', label: 'Field Operations' },
    ],
  },
  {
    label: 'Intelligence Centre',
    hue: '84,217,255',
    items: [
      { path: '/intelligence', art: 'nav-analytics', label: 'Intelligence Centre' },
    ],
  },
  {
    label: 'Surveillance',
    hue: '183,157,255',
    items: [
      { path: '/surveillance', art: 'nav-camera', label: 'Covert Captures' },
      { path: '/surveillance/camera-wall', art: 'nav-camera', label: 'Camera Wall' },
      { path: '/incidents', art: 'nav-beacon', label: 'Guardian Event Reconstruction' },
      { path: '/drive', art: 'nav-globe', label: '3D Drive Replay' },
    ],
  },
  {
    label: 'Fleet',
    hue: '55,230,255',
    items: [
      { path: '/convoys', art: 'nav-suv', label: 'Convoys' },
      { path: '/handover', art: 'nav-dossier', label: 'Handover' },
      { path: '/fleet', art: 'nav-sedan', label: 'Fleet' },
      { path: '/drivers', art: 'nav-headset', label: 'Drivers' },
      { path: '/field-officers', art: 'nav-suv', label: 'Field Officers' },
      { path: '/devices', art: 'nav-satellite', label: 'Devices' },
      { path: '/fuel', art: 'nav-sedan', label: 'Fuel' },
      { path: '/maintenance', art: 'nav-dossier', label: 'Maintenance' },
      { path: '/shifts', art: 'nav-headset', label: 'Shifts' },
    ],
  },
  {
    label: 'Executive & Reporting',
    hue: '34,227,154',
    items: [
      { path: '/shipments', art: 'nav-ship', label: 'Shipments' },
      { path: '/cargo-portal', art: 'nav-dossier', label: 'Cargo Portal' },
      { path: '/analytics', art: 'nav-analytics', label: 'Analytics' },
      { path: '/reports', art: 'nav-dossier', label: 'Reports' },
      { path: '/convoy-reports', art: 'nav-dossier', label: 'Convoy Reports' },
      { path: '/finance', art: 'nav-analytics', label: 'Finance' },
      { path: '/claims', art: 'nav-dossier', label: 'Claims' },
      { path: '/executive', art: 'nav-sedan', label: 'Executive' },
      { path: '/communications', art: 'nav-headset', label: 'Communications Control' },
      { path: '/settings', art: 'nav-command', label: 'Settings' },
    ],
  },
  {
    label: 'Container Management',
    hue: '255,122,0',
    items: [
      { path: '/cds', art: 'nav-ship', label: 'Container Management' },
    ],
  },
];

const INTELLIGENCE_ADMIN_ROLES = new Set(['admin', 'super_admin']);

export function isIntelligenceAdminRole(role: unknown): boolean {
  return typeof role === 'string' && INTELLIGENCE_ADMIN_ROLES.has(role.trim().toLowerCase());
}

/**
 * Return navigation groups that the current role may discover.
 * The authoritative route guard must still be retained for direct URLs.
 */
export function getVisibleNavGroups(role: unknown): NavGroup[] {
  const canOpenIntelligence = isIntelligenceAdminRole(role);

  return NAV_GROUPS
    .map((group) => ({
      ...group,
      items: group.items.filter((item) =>
        item.path !== '/intelligence' || canOpenIntelligence,
      ),
    }))
    .filter((group) => group.items.length > 0);
}

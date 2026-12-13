export const SONALIT_THEMES = [
  {
    id: 'obsidian',
    name: 'Obsidian Command',
    description: 'Signature operations console with deep-space surfaces and cyan telemetry.',
    mode: 'dark',
    chrome: '#030711',
    accent: '#22e8ff',
    swatches: ['#030711', '#101a30', '#22e8ff', '#8b6bff'],
  },
  {
    id: 'arctic',
    name: 'Arctic Signal',
    description: 'Bright analytical workspace with cool surfaces and precise blue signal accents.',
    mode: 'light',
    chrome: '#f7fbff',
    accent: '#1677ff',
    swatches: ['#f7fbff', '#ffffff', '#1677ff', '#0e8f72'],
  },
  {
    id: 'graphite',
    name: 'Graphite Pro',
    description: 'Neutral executive control-room finish for dense operational sessions.',
    mode: 'dark',
    chrome: '#0a0b0d',
    accent: '#d1d5db',
    swatches: ['#0a0b0d', '#23282e', '#d1d5db', '#aeb9c8'],
  },
  {
    id: 'copper',
    name: 'Copper Dusk',
    description: 'Warm field-operations palette with restrained copper and teal instrumentation.',
    mode: 'dark',
    chrome: '#100b09',
    accent: '#f5c48d',
    swatches: ['#100b09', '#322019', '#f5c48d', '#f6a46a'],
  },
  {
    id: 'signal',
    name: 'Signal Lime',
    description: 'High-visibility tactical display tuned for rapid state recognition.',
    mode: 'dark',
    chrome: '#080c07',
    accent: '#d9ff69',
    swatches: ['#080c07', '#202b1e', '#d9ff69', '#8ef0cb'],
  },
  {
    id: 'daylight',
    name: 'Ivory Daylight',
    description: 'Low-glare daylight workspace for field and tablet operations.',
    mode: 'light',
    chrome: '#f8faf8',
    accent: '#0b8f72',
    swatches: ['#f8faf8', '#d7e1db', '#0b8f72', '#c65a0a'],
  },
] as const;

export type SonalitTheme = typeof SONALIT_THEMES[number]['id'];

export function normalizeTheme(value: unknown): SonalitTheme {
  // Legacy aliases are normalized here so every consumer (bootstrap, store,
  // Settings and tests) converges on one persisted production identity.
  if (value === 'dark') return 'obsidian';
  if (value === 'light' || value === 'ivory') return 'daylight';
  return SONALIT_THEMES.some((theme) => theme.id === value)
    ? value as SonalitTheme
    : 'obsidian';
}

export function getTheme(theme: unknown) {
  const id = normalizeTheme(theme);
  return SONALIT_THEMES.find((item) => item.id === id) ?? SONALIT_THEMES[0];
}

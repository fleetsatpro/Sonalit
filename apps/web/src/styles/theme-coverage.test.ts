import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { SONALIT_THEMES } from './themes.js';

const coverageCss = readFileSync(new URL('./theme-coverage.css', import.meta.url), 'utf8');
const themeSystemCss = readFileSync(new URL('./theme-system.css', import.meta.url), 'utf8');
const applicationCss = readFileSync(new URL('./application.css', import.meta.url), 'utf8');

describe('Sonalit theme coverage layer', () => {
  it('declares browser chrome behaviour for every production theme', () => {
    for (const theme of SONALIT_THEMES) {
      expect(coverageCss).toContain(`html[data-theme="${theme.id}"]`);
    }
  });

  it('bridges every historically isolated application design system', () => {
    for (const root of [
      '.portal-root',
      '.sonalit-intelligence-shell',
      '.intelligence-centre',
      '.ics-root',
      '.ic2-root',
      '.icx-root',
      '.icd-root',
      '.ipd-root',
      '.intelligence-live',
      '.ia-page',
      '.spatial-command',
      '.spatial-surface',
      '.spatial-map-surface',
      '.rp',
      '.meridian',
      '.sonalit-login-root',
      '.accordion-gallery',
    ]) {
      expect(coverageCss).toContain(root);
    }
  });

  it('loads the coverage layer after every feature stylesheet and leaves intentional overlays alone', () => {
    // Authenticated styles are lazy-loaded as one ordered cascade. Public marketing
    // assets are deliberately separate and must not be forced into this layer.
    const coverageImport = applicationCss.indexOf(`@import './theme-coverage.css';`);
    for (const featureStyle of [
      `@import './theme-system.css';`,
      `@import './intelligence-centre-premium.css';`,
      `@import './intelligence-centre-signature.css';`,
      `@import './intelligence-centre-craft.css';`,
      `@import './intelligence-centre-clarity.css';`,
      `@import './sonalit-typography-motion.css';`,
    ]) {
      expect(coverageImport).toBeGreaterThan(applicationCss.indexOf(featureStyle));
    }
    expect(themeSystemCss).not.toContain('[class*="bg-black/"]');
  });

  it('covers legacy presentation-neutral utility families without remapping status colours', () => {
    for (const token of [
      'bg-slate-950',
      'bg-gray-900',
      'bg-neutral-800',
      'bg-ink-0',
      'text-slate-400',
      'text-neutral-300',
      'text-white',
      'border-white/10',
      'bg-violet-600',
      'bg-blue-600',
      'text-0',
      'text-2',
    ]) {
      expect(coverageCss).toContain(`[class~="${token}"]`);
    }
    expect(coverageCss).not.toContain('[class~="bg-red-600"]');
    expect(coverageCss).not.toContain('[class~="bg-green-600"]');
    expect(coverageCss).not.toContain('[class~="bg-amber-600"]');
  });

  it('keeps active Intel Hub mobile labels readable and interactive targets accessible', () => {
    expect(coverageCss).toContain('font-size: max(14px, .875rem) !important');
    expect(coverageCss).toContain('min-height: 44px;');
    expect(coverageCss).toContain('.icd-row aside');
    expect(coverageCss).toContain('.ipd-card-actions button');
    expect(coverageCss).toContain('.ics-register-tools label');
    expect(coverageCss).toContain(':focus-visible');
  });

  it('exposes one semantic theme-token API over the six established runtime palettes', () => {
    for (const token of [
      '--son-theme-bg: var(--d-void)',
      '--son-theme-surface: var(--d-carbon)',
      '--son-theme-surface-2: var(--d-well)',
      '--son-theme-border: var(--d-rim2)',
      '--son-theme-text: var(--d-t1)',
      '--son-theme-muted: var(--d-t2)',
      '--son-theme-accent: var(--d-sig)',
      '--son-theme-accent-2: var(--d-orange)',
      '--son-theme-glow: var(--d-sglow)',
    ]) {
      expect(themeSystemCss).toContain(token);
    }
    for (const token of [
      '--icw-void: var(--son-theme-bg)',
      '--icw-surface: var(--son-theme-surface)',
      '--icw-text: var(--son-theme-text)',
      '--icw-cyan: var(--son-theme-accent)',
      '--intel-crystal-critical: var(--son-theme-danger)',
      '--intel-crystal-high: var(--son-theme-warning)',
      '--intel-crystal-low: var(--son-theme-positive)',
    ]) {
      expect(coverageCss).toContain(token);
    }
    for (const token of [
      '--m-void: var(--son-theme-bg)',
      '--m-rim: var(--son-theme-border)',
      '--m-chalk: var(--son-theme-text)',
      '--m-crimson: var(--son-theme-danger)',
      '--m-amber: var(--son-theme-warning)',
      '--m-teal: var(--son-theme-positive)',
      '--o-void: var(--son-theme-bg)',
    ]) {
      expect(coverageCss).toContain(token);
    }


    const previewPalette = {
      obsidian: ['#030711', '#22e8ff'],
      arctic: ['#f7fbff', '#1677ff'],
      graphite: ['#0a0b0d', '#d1d5db'],
      copper: ['#100b09', '#f5c48d'],
      signal: ['#080c07', '#d9ff69'],
      daylight: ['#f8faf8', '#0b8f72'],
    } as const;

    for (const theme of SONALIT_THEMES) {
      expect(theme.chrome).toBe(previewPalette[theme.id][0]);
      expect(theme.accent).toBe(previewPalette[theme.id][1]);
    }
  });
});

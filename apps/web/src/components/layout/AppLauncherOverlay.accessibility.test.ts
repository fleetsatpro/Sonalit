import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const launcher = readFileSync(new URL('./AppLauncherOverlay.tsx', import.meta.url), 'utf8');
const launcherCss = readFileSync(new URL('../../styles/app-launcher.css', import.meta.url), 'utf8');
const topbar = readFileSync(new URL('../dashboard/Topbar.tsx', import.meta.url), 'utf8');
const appShell = readFileSync(new URL('./AppShell.tsx', import.meta.url), 'utf8');
const rail = readFileSync(new URL('./Rail.tsx', import.meta.url), 'utf8');

describe('application launcher accessibility contract', () => {
  it('uses a native modal dialog with a programmatic name and description', () => {
    expect(launcher).toContain('<dialog');
    expect(launcher).toContain('aria-modal="true"');
    expect(launcher).toContain('aria-labelledby=');
    expect(launcher).toContain('aria-describedby=');
    expect(launcher).toContain('dialog.showModal()');
  });

  it('supports dismissal and folder-back behavior without escaping the modal', () => {
    expect(launcher).toContain('onCancel={handleCancel}');
    expect(launcher).toContain('event.preventDefault()');
    expect(launcher).toContain('if (selectedGroup) setSelectedGroupLabel(null)');
    expect(launcher).toContain('else onClose()');
  });

  it('uses the shared sprite artwork component for rail and launcher destinations', () => {
    expect(rail).toContain('export function NavArtwork');
    expect(launcher).toContain("import { NavArtwork } from './Rail.js'");
    expect(launcher).toContain('<NavArtwork name={item.art}');
  });

  it('uses the same role-filtered registry as the other navigation surfaces', () => {
    expect(launcher).toContain('getVisibleNavGroups(userRole)');
    expect(launcher).not.toContain('NAV_GROUPS.map');
    expect(appShell).toContain('menuOpen={launcherOpen}');
    expect(topbar).toContain("aria-haspopup='dialog'");
    expect(topbar).toContain("aria-expanded={menuOpen}");
  });

  it('provides keyboard grid movement and visible focus styling', () => {
    expect(launcher).toContain('function moveGridFocus');
    expect(launcher).toContain('onClick={() => setSelectedGroupLabel(group.label)}');
    expect(launcher).toContain('selectedGroupLabel');
    expect(launcher).toContain("'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'");
    expect(launcher).toContain('focusTarget?.focus()');
    expect(launcherCss).toContain(':focus-visible');
    expect(launcherCss).toContain('outline: 3px solid var(--son-theme-accent)');
  });

  it('uses usable touch targets, readable copy and reduced-motion support', () => {
    expect(launcherCss).toContain('min-height: 44px');
    expect(launcherCss).toContain('font-size: 14px');
    expect(launcherCss).toContain('prefers-reduced-motion: reduce');
  });

  it('keeps its styles scoped and theme-token driven', () => {
    expect(launcher).toContain("import '../../styles/app-launcher.css'");
    expect(launcher).not.toContain("import '../../styles/orbit.css'");
    expect(launcherCss).toContain('var(--son-theme-bg)');
    expect(launcherCss).toContain('var(--son-theme-surface)');
    expect(launcherCss).toContain('var(--son-theme-accent)');
    expect(launcherCss).not.toContain('#');
  });
});

import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type SyntheticEvent } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { Home, X, ArrowLeft, BrainCircuit, LayoutDashboard, ShieldAlert, ShieldCheck, Truck, Briefcase, type LucideIcon } from 'lucide-react';
import { useAuthStore } from '../../stores/auth.js';
import { getVisibleNavGroups } from '../../lib/navigation.js';
import { NavArtwork } from './Rail.js';
import '../../styles/app-launcher.css';

const GROUP_COVER: Record<string, LucideIcon> = {
  Command: LayoutDashboard,
  Security: ShieldAlert,
  'Protective Mobility': ShieldCheck,
  Fleet: Truck,
  Business: Briefcase,
  'Intelligence Centre': BrainCircuit,
};

/**
 * Accessible Orbit app launcher.
 *
 * A native modal dialog supplies the inert background, focus containment,
 * Escape handling and focus restoration. The role-filtered registry is shared
 * with Orbit and the rail, while router beforeLoad guards remain authoritative.
 */
interface Props {
  open: boolean;
  onClose: () => void;
}

const GRID_ITEM_SELECTOR = '[data-launcher-item="true"]';

function moveGridFocus(event: ReactKeyboardEvent<HTMLDivElement>) {
  const key = event.key;
  if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(key)) return;

  const grid = event.currentTarget;
  const items = Array.from(grid.querySelectorAll<HTMLButtonElement>(GRID_ITEM_SELECTOR))
    .filter((item) => !item.disabled && item.getClientRects().length > 0);
  const currentIndex = items.indexOf(event.target as HTMLButtonElement);
  if (currentIndex < 0 || items.length < 2) return;

  let nextIndex = currentIndex;
  if (key === 'Home') nextIndex = 0;
  else if (key === 'End') nextIndex = items.length - 1;
  else {
    const current = items[currentIndex]!.getBoundingClientRect();
    const cx = current.left + current.width / 2;
    const cy = current.top + current.height / 2;
    let bestScore = Number.POSITIVE_INFINITY;

    items.forEach((item, index) => {
      if (index === currentIndex) return;
      const rect = item.getBoundingClientRect();
      const dx = rect.left + rect.width / 2 - cx;
      const dy = rect.top + rect.height / 2 - cy;
      const primary = key === 'ArrowLeft' ? -dx
        : key === 'ArrowRight' ? dx
        : key === 'ArrowUp' ? -dy
        : dy;
      if (primary <= 1) return;
      const cross = key === 'ArrowLeft' || key === 'ArrowRight' ? Math.abs(dy) : Math.abs(dx);
      const score = primary + cross * 2.5;
      if (score < bestScore) {
        bestScore = score;
        nextIndex = index;
      }
    });
  }

  if (nextIndex !== currentIndex) {
    event.preventDefault();
    items[nextIndex]?.focus();
  }
}

export default function AppLauncherOverlay({ open, onClose }: Props) {
  const nav = useNavigate();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const launcherTitleRef = useRef<HTMLHeadingElement>(null);
  const folderTitleRef = useRef<HTMLHeadingElement>(null);
  const userRole = useAuthStore((state) => state.user?.role);
  const visibleGroups = useMemo(() => getVisibleNavGroups(userRole), [userRole]);
  const [selectedGroupLabel, setSelectedGroupLabel] = useState<string | null>(null);
  const selectedGroup = selectedGroupLabel == null
    ? null
    : visibleGroups.find((group) => group.label === selectedGroupLabel) ?? null;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    if (!open) {
      setSelectedGroupLabel(null);
      return;
    }

    const focusTarget = selectedGroup ? folderTitleRef.current : launcherTitleRef.current;
    focusTarget?.focus();
  }, [open, selectedGroup]);

  // Keep folder identity stable if a permission update removes another group.
  useEffect(() => {
    if (selectedGroupLabel != null && !selectedGroup) setSelectedGroupLabel(null);
  }, [selectedGroup, selectedGroupLabel]);

  const go = (path: string) => {
    onClose();
    void nav({ to: path });
  };

  const goHome = () => go('/home');

  const handleCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    // Escape returns from a folder first; a second Escape dismisses the modal.
    event.preventDefault();
    if (selectedGroup) setSelectedGroupLabel(null);
    else onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      id="sonalit-app-launcher"
      className="sonalit-app-launcher"
      aria-modal="true"
      aria-labelledby={selectedGroup ? 'sonalit-app-launcher-folder-title' : 'sonalit-app-launcher-title'}
      aria-describedby={selectedGroup ? undefined : 'sonalit-app-launcher-description'}
      onCancel={handleCancel}
      onClose={() => { if (open) onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className="sonalit-app-launcher__frame">
        <header className="sonalit-app-launcher__header">
          <div className="sonalit-app-launcher__brand" aria-hidden="true">S</div>
          <div className="sonalit-app-launcher__brand-copy">
            <span className="sonalit-app-launcher__eyebrow">SONALIT / WORKSPACE</span>
            <span className="sonalit-app-launcher__brand-name">Application launcher</span>
          </div>
          <div className="sonalit-app-launcher__header-actions">
            <button className="sonalit-app-launcher__home" type="button" onClick={goHome}>
              <Home size={17} aria-hidden="true" />
              <span>Home</span>
            </button>
            <button className="sonalit-app-launcher__close" type="button" onClick={onClose} aria-label="Close application launcher">
              <X size={20} aria-hidden="true" />
            </button>
          </div>
        </header>

        {selectedGroup ? (
          <section className="sonalit-app-launcher__content" aria-labelledby="sonalit-app-launcher-folder-title">
            <div className="sonalit-app-launcher__section-heading">
              <button className="sonalit-app-launcher__back" type="button" onClick={() => setSelectedGroupLabel(null)}>
                <ArrowLeft size={17} aria-hidden="true" />
                <span>All workspaces</span>
              </button>
              <div className="sonalit-app-launcher__heading-row">
                <div>
                  <p className="sonalit-app-launcher__eyebrow">WORKSPACE COLLECTION</p>
                  <h2 id="sonalit-app-launcher-folder-title" ref={folderTitleRef} tabIndex={-1}>{selectedGroup.label}</h2>
                  <p className="sonalit-app-launcher__description">
                    {selectedGroup.items.length} applications in this workspace.
                  </p>
                </div>
              </div>
            </div>
            <div className="sonalit-app-launcher__app-grid" onKeyDown={moveGridFocus}>
              {selectedGroup.items.map((item) => (
                <button
                  key={item.path}
                  type="button"
                  className="sonalit-app-launcher__app"
                  data-launcher-item="true"
                  onClick={() => go(item.path)}
                >
                  <span className="sonalit-app-launcher__app-art">
                    <NavArtwork name={item.art} className="sonalit-app-launcher__art" />
                  </span>
                  <span className="sonalit-app-launcher__app-copy">
                    <span className="sonalit-app-launcher__app-name">{item.label}</span>
                    <span className="sonalit-app-launcher__app-meta">Open application</span>
                  </span>
                  <span className="sonalit-app-launcher__app-arrow" aria-hidden="true">↗</span>
                </button>
              ))}
            </div>
          </section>
        ) : (
          <section className="sonalit-app-launcher__content" aria-labelledby="sonalit-app-launcher-title">
            <div className="sonalit-app-launcher__section-heading">
              <p className="sonalit-app-launcher__eyebrow">NAVIGATE SONALIT</p>
              <h1 id="sonalit-app-launcher-title" ref={launcherTitleRef} tabIndex={-1}>Choose a workspace</h1>
              <p id="sonalit-app-launcher-description" className="sonalit-app-launcher__description">
                Open a functional area. Application access is determined by your assigned role.
              </p>
            </div>
            <div className="sonalit-app-launcher__group-grid" onKeyDown={moveGridFocus}>
              {visibleGroups.map((group) => {
                const Cover = GROUP_COVER[group.label] ?? LayoutDashboard;
                return (
                  <button
                    key={group.label}
                    type="button"
                    className="sonalit-app-launcher__group"
                    data-launcher-item="true"
                    onClick={() => setSelectedGroupLabel(group.label)}
                    aria-label={`${group.label}, ${group.items.length} applications`}
                  >
                    <span className="sonalit-app-launcher__group-top">
                      <span className="sonalit-app-launcher__group-icon"><Cover size={25} strokeWidth={1.7} aria-hidden="true" /></span>
                      <span className="sonalit-app-launcher__group-count">{String(group.items.length).padStart(2, '0')} APPS</span>
                    </span>
                    <span className="sonalit-app-launcher__group-name">{group.label}</span>
                    <span className="sonalit-app-launcher__group-foot">
                      <span>Explore workspace</span>
                      <span aria-hidden="true">↗</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        <footer className="sonalit-app-launcher__footer">
          <span>Keyboard: Tab to move · Arrow keys to navigate grids · Enter to open · Esc to go back or close</span>
          <span className="sonalit-app-launcher__footer-mark">SONALIT</span>
        </footer>
      </div>
    </dialog>
  );
}

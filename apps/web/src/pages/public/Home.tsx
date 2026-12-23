import React, { useEffect, useRef, useState } from 'react';
import MarketingLayout from '../../components/marketing/MarketingLayout.js';
import { ContactBand } from '../../components/marketing/PublicPageParts.js';
import { getPageSeo } from '../../lib/seo/pages.js';

const PAGE = getPageSeo('/');

// Licensed illustrative stock footage (Pexels / Mixkit).
// Cinematic media only: never presented as a live Sonalit camera or customer feed.
const FILM = {
  heroTruck: 'https://videos.pexels.com/video-files/4320049/4320049-hd_1920_1080_30fps.mp4',
  heroPoster: 'https://images.pexels.com/photos/11087837/pexels-photo-11087837.jpeg?auto=compress&dpr=1&h=750&w=1260',
  fleet: 'https://assets.mixkit.co/videos/2741/2741-360.mp4',
  fleetPoster: 'https://assets.mixkit.co/videos/2741/2741-thumb-720-0.jpg',
  convoyRoad: 'https://assets.mixkit.co/videos/52013/52013-360.mp4',
  convoyPoster: 'https://assets.mixkit.co/videos/52013/52013-thumb-720-0.jpg',
  portCargo: 'https://assets.mixkit.co/videos/4450/4450-360.mp4',
  portPoster: 'https://assets.mixkit.co/videos/4450/4450-thumb-720-0.jpg',
};

const PRODUCTS = [
  {
    index: '01',
    title: 'Fleet Management',
    href: '/fleet-management',
    tag: 'ASSET / MOVEMENT',
    summary: 'Know the asset, the people assigned to it and the movement record behind every position.',
    detail: 'Vehicles · Drivers · Devices · GPS history',
    film: FILM.fleet,
    poster: FILM.fleetPoster,
    visual: 'fleet',
  },
  {
    index: '02',
    title: 'Convoy Management',
    href: '/convoy-management',
    tag: 'ROUTE / FIELD',
    summary: 'Plan the corridor, coordinate field teams and preserve the checks made along the way.',
    detail: 'Routes · Waypoints · Field evidence · Reports',
    film: FILM.convoyRoad,
    poster: FILM.convoyPoster,
    visual: 'convoy',
  },
  {
    index: '03',
    title: 'Container Delivery System',
    href: '/container-delivery',
    tag: 'CARGO / CUSTODY',
    summary: 'Follow the container from booking and allocation through custody and delivery.',
    detail: 'Bookings · Trips · Electronic locks · POD',
    film: FILM.portCargo,
    poster: FILM.portPoster,
    visual: 'container',
  },
  {
    index: '04',
    title: 'Security Operations',
    href: '/security-operations',
    tag: 'SIGNAL / RESPONSE',
    summary: 'Give alerts the source, movement and response context needed for a proper assessment.',
    detail: 'Guardian · Alerts · Incidents · Response history',
    film: null,
    poster: null,
    visual: 'security',
  },
] as const;

const MOVEMENT_EVENTS = [
  { domain: 'CDS / BOOKING', title: 'Booking received', detail: 'The booking and container record establish the movement.' },
  { domain: 'YARD / CUSTODY', title: 'Electronic lock clamped', detail: 'A lock event is attached to the container and trip chronology.' },
  { domain: 'CONVOY / MOVEMENT', title: 'Convoy departs on planned corridor', detail: 'Available position updates can be reviewed against the route and corridor.' },
  { domain: 'SECURITY / CONTROL ROOM', title: 'Alert reviewed by an operator', detail: 'The signal is assessed in context; it is not automatically a confirmed incident.' },
  { domain: 'CDS / DELIVERY', title: 'Proof of delivery recorded', detail: 'The completion record retains the evidence captured by the delivery workflow.' },
] as const;

const INFORMATION_STATES = [
  ['OBSERVED', 'Received from an operational source or recorded in a field workflow.'],
  ['MODELLED', 'A derived representation, with its assumptions and uncertainty kept visible.'],
  ['INFERRED', 'An analytical interpretation that remains open to operator review.'],
  ['PREDICTED', 'An estimate of a possible future state, never a confirmed event.'],
] as const;

function setHeroParallax(event: React.PointerEvent<HTMLDivElement>): void {
  if (event.pointerType !== 'mouse') return;
  const rect = event.currentTarget.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width - 0.5;
  const y = (event.clientY - rect.top) / rect.height - 0.5;
  event.currentTarget.style.setProperty('--pointer-x', x.toFixed(3));
  event.currentTarget.style.setProperty('--pointer-y', y.toFixed(3));
}

function resetHeroParallax(event: React.PointerEvent<HTMLDivElement>): void {
  event.currentTarget.style.setProperty('--pointer-x', '0');
  event.currentTarget.style.setProperty('--pointer-y', '0');
}

function setCardTilt(event: React.PointerEvent<HTMLAnchorElement>): void {
  if (event.pointerType !== 'mouse') return;
  const rect = event.currentTarget.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width - 0.5;
  const y = (event.clientY - rect.top) / rect.height - 0.5;
  event.currentTarget.style.setProperty('--card-rotate-x', `${(-y * 4).toFixed(2)}deg`);
  event.currentTarget.style.setProperty('--card-rotate-y', `${(x * 5).toFixed(2)}deg`);
}

function resetCardTilt(event: React.PointerEvent<HTMLAnchorElement>): void {
  event.currentTarget.style.setProperty('--card-rotate-x', '0deg');
  event.currentTarget.style.setProperty('--card-rotate-y', '0deg');
}

export default function Home(): React.ReactElement {
  const homeRef = useRef<HTMLDivElement>(null);
  const motionPausedRef = useRef(false);
  const animationsRef = useRef<Animation[]>([]);
  const [motionPaused, setMotionPaused] = useState(false);
  motionPausedRef.current = motionPaused;

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncPreference = () => setMotionPaused(preference.matches);
    syncPreference();
    preference.addEventListener('change', syncPreference);
    return () => preference.removeEventListener('change', syncPreference);
  }, []);

  useEffect(() => {
    const root = homeRef.current;
    if (!root) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const animate = (target: Element, keyframes: Keyframe[], options: KeyframeAnimationOptions) => {
      if (typeof target.animate !== 'function') {
        target.classList.add('is-revealed');
        return;
      }
      const animation = target.animate(keyframes, options);
      if (motionPausedRef.current) animation.pause();
      animationsRef.current.push(animation);
      animation.onfinish = () => target.classList.add('is-revealed');
    };

    const intro = (selector: string, frames: Keyframe[], duration: number, delay: number, stagger = 0) => {
      root.querySelectorAll(selector).forEach((target, index) => {
        animate(target, frames, {
          duration,
          delay: delay + index * stagger,
          easing: 'cubic-bezier(.2,.85,.24,1)',
          fill: 'both',
        });
      });
    };

    intro('.hero-eyebrow',
      [
        { opacity: 0, transform: 'translateX(-24px)', clipPath: 'inset(0 100% 0 0)' },
        { opacity: 1, transform: 'translateX(0)', clipPath: 'inset(0 0% 0 0)' },
      ], 820, 80);
    intro('.hero-title-line > span',
      [
        { opacity: 0, transform: 'translate3d(0,125%,0) rotateX(-18deg)' },
        { opacity: 1, transform: 'translate3d(0,0,0) rotateX(0deg)' },
      ], 1120, 180, 135);
    intro('.hero-lead',
      [
        { opacity: 0, transform: 'translateY(26px)', filter: 'blur(8px)' },
        { opacity: 1, transform: 'translateY(0)', filter: 'blur(0)' },
      ], 920, 590);
    intro('.hero-actions > *',
      [
        { opacity: 0, transform: 'translateY(18px) rotateX(-8deg)' },
        { opacity: 1, transform: 'translateY(0) rotateX(0)' },
      ], 760, 760, 120);
    intro('.hero-visual-shell',
      [
        { clipPath: 'inset(10% 0 90% 0 round 30px)', transform: 'translateY(26px) scale(1.075)' },
        { clipPath: 'inset(0% 0 0% 0 round 30px)', transform: 'translateY(0) scale(1)' },
      ], 1420, 160);
    intro('.hero-visual-index, .hero-visual-caption',
      [
        { opacity: 0, transform: 'translateY(16px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ], 700, 930, 100);
    intro('.hero-bottom-rail',
      [
        { opacity: 0, transform: 'translateY(16px)', clipPath: 'inset(0 0 100% 0)' },
        { opacity: 1, transform: 'translateY(0)', clipPath: 'inset(0 0 0% 0)' },
      ], 800, 1080);

    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const target = entry.target;
        if (motionPausedRef.current) {
          target.classList.add('is-revealed');
        } else {
          animate(target,
            [
              { clipPath: 'inset(0 0 100% 0 round 18px)', transform: 'perspective(1000px) translateY(34px) rotateX(5deg)' },
              { clipPath: 'inset(0 0 0% 0 round 18px)', transform: 'perspective(1000px) translateY(0) rotateX(0deg)' },
            ],
            { duration: 1050, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' },
          );
        }
        revealObserver.unobserve(target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.14 });

    root.querySelectorAll<HTMLElement>('[data-motion-reveal]').forEach((node) => revealObserver.observe(node));

    return () => {
      revealObserver.disconnect();
      animationsRef.current.forEach((animation) => animation.cancel());
      animationsRef.current = [];
    };
  }, []);

  useEffect(() => {
    const root = homeRef.current;
    if (!root) return;

    const videos = Array.from(root.querySelectorAll<HTMLVideoElement>('video[data-motion-video]'));
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      videos.forEach((video) => video.pause());
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const video = entry.target as HTMLVideoElement;
        if (entry.isIntersecting && !motionPausedRef.current) {
          void video.play().catch(() => undefined);
        } else {
          video.pause();
        }
      });
    }, { rootMargin: '140px 0px', threshold: 0.08 });

    videos.forEach((video) => observer.observe(video));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const root = homeRef.current;
    if (!root) return;

    root.classList.toggle('motion-paused', motionPaused);
    animationsRef.current.forEach((animation) => {
      if (motionPaused && animation.playState === 'running') animation.pause();
      if (!motionPaused && animation.playState === 'paused') animation.play();
    });
    const videos = root.querySelectorAll<HTMLVideoElement>('video[data-motion-video]');
    videos.forEach((video) => {
      if (motionPaused) {
        video.pause();
      } else {
        const rect = video.getBoundingClientRect();
        if (rect.bottom > 0 && rect.top < window.innerHeight) {
          void video.play().catch(() => undefined);
        }
      }
    });
  }, [motionPaused]);

  return (
    <MarketingLayout page={PAGE}>
      <div ref={homeRef} className={`redesign-home cinematic-home${motionPaused ? ' motion-paused' : ''}`}>
        <section className="cinematic-hero" aria-labelledby="home-heading">
          <div className="cinematic-hero-grid" aria-hidden="true" />
          <div className="hero-copy">
            <p className="hero-eyebrow"><span /> SONALIT / MOVEMENT INTELLIGENCE</p>
            <h1 id="home-heading" className="hero-title">
              <span className="hero-title-line"><span>Movement,</span></span>
              <span className="hero-title-line hero-title-accent"><span>made intelligible.</span></span>
            </h1>
            <p className="hero-lead">
              Connect fleet movements, convoy planning, container custody and security response—with the context teams need at every hand-off.
            </p>
            <div className="hero-actions">
              <a className="hero-action-primary" href="/contact">Discuss your operation <span aria-hidden="true">↗</span></a>
              <a className="hero-action-secondary" href="#products"><span className="hero-action-play" aria-hidden="true">↘</span> Explore the platform</a>
            </div>
            <div className="hero-proof-line" aria-label="Four connected operational areas">
              <span>FLEET</span><i aria-hidden="true" /><span>CONVOY</span><i aria-hidden="true" /><span>CONTAINER</span><i aria-hidden="true" /><span>SECURITY</span>
            </div>
          </div>

          <div className="hero-visual" onPointerMove={setHeroParallax} onPointerLeave={resetHeroParallax}>
            <div className="hero-visual-shell">
              <video className="hero-film" poster={FILM.heroPoster} muted loop playsInline preload="none" data-motion-video aria-hidden="true" tabIndex={-1}>
                <source src={FILM.heroTruck} type="video/mp4" />
              </video>
              <div className="hero-film-grade" aria-hidden="true" />
              <div className="hero-film-grain" aria-hidden="true" />
              <div className="hero-visual-index">
                <span>FIELD FILM / 01</span><span>ILLUSTRATIVE FOOTAGE</span>
              </div>
              <svg className="hero-route-art" viewBox="0 0 680 600" fill="none" aria-hidden="true">
                <g className="hero-orbit-system">
                  <ellipse cx="342" cy="290" rx="235" ry="116" transform="rotate(-19 342 290)" stroke="rgba(255,255,255,.25)" strokeWidth="1" strokeDasharray="5 12" />
                  <ellipse cx="342" cy="290" rx="286" ry="166" transform="rotate(18 342 290)" stroke="rgba(255,138,53,.45)" strokeWidth="1.2" />
                  <circle cx="342" cy="290" r="5" fill="#ff8a35" />
                  <circle cx="342" cy="290" r="17" stroke="#ff8a35" strokeOpacity=".8" />
                </g>
                <path className="hero-route-path" d="M78 432 C154 392 174 298 266 318 S396 388 448 290 S542 163 618 182" stroke="#ff943f" strokeWidth="2.4" strokeLinecap="round" strokeDasharray="980" strokeDashoffset="980" />
                <g fill="#fff" stroke="#ff943f" strokeWidth="2">
                  <circle cx="78" cy="432" r="5" /><circle cx="266" cy="318" r="5" /><circle cx="448" cy="290" r="5" /><circle cx="618" cy="182" r="5" />
                </g>
              </svg>
              <div className="hero-visual-caption">
                <span className="hero-caption-mark" aria-hidden="true" />
                <div><small>ONE CONNECTED OPERATION</small><strong>Movement, with context.</strong></div>
              </div>
              <span className="hero-visual-coordinate" aria-hidden="true">FLEET / ROUTE / CUSTODY / RESPONSE</span>
            </div>
            <div className="hero-visual-orbit hero-visual-orbit-a" aria-hidden="true" />
            <div className="hero-visual-orbit hero-visual-orbit-b" aria-hidden="true" />
          </div>

          <div className="hero-bottom-rail">
            <span>ONE CONNECTED OPERATING PICTURE</span>
            <div className="hero-bottom-track" aria-hidden="true"><span /></div>
            <span>FLEET → CONVOY → CUSTODY → RESPONSE</span>
          </div>

          <button
            className="hero-motion-toggle"
            type="button"
            aria-pressed={motionPaused}
            onClick={() => setMotionPaused((current) => !current)}
          >
            <span className={motionPaused ? 'motion-toggle-icon is-paused' : 'motion-toggle-icon'} aria-hidden="true" />
            {motionPaused ? 'Play motion' : 'Pause motion'}
          </button>
          <a className="hero-scroll-cue" href="#products"><span>SCROLL TO EXPLORE</span><i aria-hidden="true" /></a>
        </section>

        <section className="cinematic-domains" id="products" aria-labelledby="products-heading">
          <div className="cinematic-section-heading">
            <div>
              <p className="cinematic-kicker">THE SONALIT PLATFORM / 01—04</p>
              <h2 id="products-heading">Four disciplines.<br /><span>One connected operation.</span></h2>
            </div>
            <p>Explore the work through the systems that keep assets, routes, custody and response connected.</p>
          </div>

          <div className="domain-film-grid">
            {PRODUCTS.map((product) => (
              <a
                className={`domain-film-card domain-film-${product.visual}`}
                href={product.href}
                key={product.href}
                data-motion-reveal
                onPointerMove={setCardTilt}
                onPointerLeave={resetCardTilt}
              >
                <div className="domain-film-media" aria-hidden="true">
                  {product.film ? (
                    <video poster={product.poster ?? undefined} muted loop playsInline preload="none" data-motion-video tabIndex={-1}>
                      <source src={product.film} type="video/mp4" />
                    </video>
                  ) : (
                    <div className="security-film-art">
                      <svg viewBox="0 0 520 340" fill="none">
                        <defs>
                          <radialGradient id="security-radar-gradient" cx="50%" cy="50%" r="50%">
                            <stop offset="0%" stopColor="#ff8a35" stopOpacity=".18" />
                            <stop offset="100%" stopColor="#ff8a35" stopOpacity="0" />
                          </radialGradient>
                        </defs>
                        <rect width="520" height="340" fill="#07111d" />
                        <g stroke="rgba(180,210,235,.13)" strokeWidth="1">
                          {Array.from({length: 11}, (_, index) => <path key={`v${index}`} d={`M${36 + index * 45} 0 V340`} />)}
                          {Array.from({length: 8}, (_, index) => <path key={`h${index}`} d={`M0 ${34 + index * 42} H520`} />)}
                        </g>
                        <circle cx="264" cy="174" r="132" stroke="rgba(255,255,255,.17)" />
                        <circle cx="264" cy="174" r="92" stroke="rgba(255,255,255,.14)" />
                        <circle cx="264" cy="174" r="51" stroke="rgba(255,255,255,.12)" />
                        <path d="M264 174 L394 86 A158 158 0 0 1 408 222 Z" fill="url(#security-radar-gradient)" />
                        <path d="M264 174 L394 86" stroke="#ff8a35" strokeWidth="2" />
                        <path d="M54 256 C118 226 145 228 186 180 S286 120 334 149 S407 226 470 184" stroke="#6ba7c8" strokeOpacity=".6" strokeWidth="1.5" strokeDasharray="5 8" />
                        <g fill="#ff8a35"><circle cx="264" cy="174" r="4" /><circle cx="394" cy="86" r="4" /><circle cx="334" cy="149" r="3" /></g>
                        <g stroke="#ff8a35" strokeOpacity=".65"><circle cx="394" cy="86" r="15" /><circle cx="334" cy="149" r="11" /></g>
                      </svg>
                    </div>
                  )}
                  <div className="domain-film-shade" />
                  <span className="domain-film-index">{product.index} / 04</span>
                  <span className="domain-film-tag">{product.tag}</span>
                </div>
                <div className="domain-film-copy">
                  <div><h3>{product.title}</h3><p>{product.summary}</p></div>
                  <span className="domain-film-arrow" aria-hidden="true">↗</span>
                  <small>{product.detail}</small>
                </div>
              </a>
            ))}
          </div>
          <p className="cinematic-media-note">Cinematic footage is illustrative and does not show a live Sonalit screen or operational feed.</p>
        </section>

        <section className="home-movement-story" aria-labelledby="movement-story-heading">
          <div className="movement-story-intro">
            <p className="cinematic-kicker">A MOVEMENT, CONNECTED</p>
            <h2 id="movement-story-heading">Keep the context<br /><span>through every hand-off.</span></h2>
            <p>A single container movement can cross teams, locations and responsibilities. The record should carry the relevant context with it.</p>
            <a className="home-text-link" href="/container-delivery">Explore the custody lifecycle <span aria-hidden="true">↗</span></a>
          </div>
          <ol className="movement-story-timeline">
            {MOVEMENT_EVENTS.map((event, index) => (
              <li key={event.title} data-motion-reveal>
                <span className="movement-story-index">{String(index + 1).padStart(2, '0')}</span>
                <div><small>{event.domain}</small><strong>{event.title}</strong><p>{event.detail}</p></div>
              </li>
            ))}
          </ol>
          <p className="cinematic-media-note">Illustrative sequence only—not a live shipment, device feed or customer record.</p>
        </section>

        <section className="home-certainty home-certainty-cinematic" aria-labelledby="continuity-heading">
          <div className="home-certainty-intro">
            <p className="cinematic-kicker">INFORMATION INTEGRITY</p>
            <h2 id="continuity-heading">Facts and estimates<br /><span>must never look the same.</span></h2>
            <p>Operational decisions depend on knowing how information was obtained. Sonalit keeps recorded evidence distinct from derived models, analytical interpretation and forecasts.</p>
            <a className="home-text-link" href="/technology">Explore the 8D model <span aria-hidden="true">↗</span></a>
          </div>
          <div className="home-certainty-grid">
            {INFORMATION_STATES.map(([label, detail], index) => (
              <article className={`home-certainty-item home-certainty-${label.toLowerCase()}`} key={label} data-motion-reveal>
                <span>{String(index + 1).padStart(2, '0')} / {label}</span>
                <p>{detail}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="home-intelligence-cinematic" aria-labelledby="intelligence-heading">
          <div className="home-intelligence-mark" aria-hidden="true"><span>8D</span><i /></div>
          <div>
            <p className="cinematic-kicker">SHARED PLATFORM CAPABILITY</p>
            <h2 id="intelligence-heading">A route is one dimension.<br /><span>Context is the system.</span></h2>
            <p>Location, time, identity, motion, source integrity, security, evidence and future state let operators examine more than a point on a map.</p>
            <a className="home-text-link" href="/technology">Explore the platform architecture <span aria-hidden="true">↗</span></a>
          </div>
        </section>

        <ContactBand title="Bring your operations into focus." description="Talk with Sonalit about the movements, custody workflows and response responsibilities your teams manage." />
      </div>
    </MarketingLayout>
  );
}

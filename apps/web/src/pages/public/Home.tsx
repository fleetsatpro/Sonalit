import React from 'react';
import MarketingLayout from '../../components/marketing/MarketingLayout.js';
import { ContactBand } from '../../components/marketing/PublicPageParts.js';
import { getPageSeo } from '../../lib/seo/pages.js';

const PAGE = getPageSeo('/');

const PRODUCTS = [
  { index: '01', title: 'Fleet Management', href: '/fleet-management', tag: 'ASSET & MOVEMENT',
    summary: 'Keep vehicles, drivers, devices and movement history in one fleet view.',
    detail: 'GPS position records, journey history, geofence activity, shifts, maintenance, fuel and claims.' },
  { index: '02', title: 'Convoy Management', href: '/convoy-management', tag: 'ROUTE & FIELD',
    summary: 'Plan and coordinate multi-vehicle movements with the route and field teams in view.',
    detail: 'Routes, corridors, waypoints, Convoy Field Officer workflows, field updates and evidence.' },
  { index: '03', title: 'Container Delivery System', href: '/container-delivery', tag: 'CARGO & CUSTODY',
    summary: 'Follow container work from booking and dispatch through custody and delivery.',
    detail: 'Container and trip records, yard and port activity, electronic-lock events and delivery records.' },
  { index: '04', title: 'Security Operations', href: '/security-operations', tag: 'ALERT & RESPONSE',
    summary: 'Give alerts and incidents the movement, device and response context around them.',
    detail: 'Alert handling, incident chronology, field response, geofences and signal-condition review.' },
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

export default function Home(): React.ReactElement {
  return (
    <MarketingLayout page={PAGE}>
      <div className="redesign-home">
        <section className="home-hero" aria-labelledby="home-heading">
          <div className="home-hero-copy">
            <p className="public-eyebrow">SONALIT / OPERATIONAL INTELLIGENCE PLATFORM</p>
            <h1 id="home-heading">One operational picture.<br /><span>Complete control.</span></h1>
            <p className="home-hero-lead">Manage fleet movements, coordinate convoys, maintain container custody and connect security response through one operational platform.</p>
            <div className="home-hero-actions">
              <a className="btn btn-primary" href="/contact">Discuss your operation <span aria-hidden="true">↗</span></a>
              <a className="btn btn-secondary" href="/login">Access Platform <span aria-hidden="true">↗</span></a>
            </div>
            <div className="home-hero-proof" aria-label="Four connected operational areas">
              <span>FLEET</span><span>CONVOY</span><span>CONTAINER</span><span>SECURITY</span>
            </div>
          </div>

          <figure className="movement-record" aria-labelledby="movement-record-caption">
            <div className="movement-record-heading">
              <div><span className="movement-record-kicker">ILLUSTRATIVE EXAMPLE</span><strong>One container move</strong></div>
              <span className="movement-record-reference">MOVEMENT RECORD / 01</span>
            </div>
            <ol className="movement-record-list">
              {MOVEMENT_EVENTS.map((event, index) => (
                <li key={event.title}>
                  <span className="movement-record-number">{String(index + 1).padStart(2, '0')}</span>
                  <div>
                    <small>{event.domain}</small>
                    <strong>{event.title}</strong>
                    <p>{event.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
            <figcaption id="movement-record-caption">Illustrative sequence only—not a live shipment, device feed or customer record. Actual events depend on configured workflows and submitted source data.</figcaption>
          </figure>
        </section>

        <section className="home-products" id="products" aria-labelledby="products-heading">
          <div className="section-heading-row">
            <div><p className="public-eyebrow">FOUR OPERATIONAL DOMAINS</p><h2 id="products-heading">The work, organised around the operation.</h2></div>
            <p>Four connected product areas. One consistent operational context.</p>
          </div>
          <div className="domain-list">
            {PRODUCTS.map((product) => (
              <article className="domain-row" key={product.href}>
                <div className="domain-row-index">{product.index}</div>
                <div className="domain-row-main">
                  <p className="domain-row-tag">{product.tag}</p>
                  <h3><a href={product.href}>{product.title}</a></h3>
                  <p>{product.summary}</p>
                </div>
                <div className="domain-row-detail">
                  <p>{product.detail}</p>
                  <a className="text-link" href={product.href}>Explore {product.title} <span aria-hidden="true">↗</span></a>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="home-continuity home-certainty" aria-labelledby="continuity-heading">
          <div className="home-continuity-intro">
            <p className="public-eyebrow">INFORMATION INTEGRITY</p>
            <h2 id="continuity-heading">Facts and estimates must never look the same.</h2>
            <p>Operational decisions depend on knowing how a piece of information was obtained. Sonalit keeps recorded evidence distinct from derived models, analytical interpretation and forecasts.</p>
            <a className="text-link" href="/technology">How Sonalit handles information <span aria-hidden="true">↗</span></a>
          </div>
          <div className="home-certainty-grid">
            {INFORMATION_STATES.map(([label, detail], index) => (
              <article className={`home-certainty-item home-certainty-${label.toLowerCase()}`} key={label}>
                <span>{String(index + 1).padStart(2, '0')} / {label}</span>
                <p>{detail}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="home-intelligence" aria-labelledby="intelligence-heading">
          <div className="home-intelligence-number">02</div>
          <div>
            <p className="public-eyebrow">SHARED PLATFORM CAPABILITY</p>
            <h2 id="intelligence-heading">Context that stays attached to the record.</h2>
            <p>Location, time, identity, motion, source integrity, security, evidence and future state give operators a way to examine more than a point on a map. Analytical and predicted information remains distinct from observed information.</p>
            <a className="text-link" href="/technology">Explore the platform architecture <span aria-hidden="true">↗</span></a>
          </div>
        </section>

        <ContactBand title="Bring your operations into focus." description="Talk with Sonalit about the movements, custody workflows and response responsibilities your teams manage." />
      </div>
    </MarketingLayout>
  );
}

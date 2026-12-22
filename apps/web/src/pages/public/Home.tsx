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

const WORKFLOW = [
  ['Asset', 'A vehicle and its assigned people and devices.'],
  ['Movement', 'A journey or planned convoy with route context.'],
  ['Custody', 'A container, trip and recorded handover.'],
  ['Response', 'An alert or incident with a reviewable chronology.'],
  ['Record', 'The supporting operational history and evidence.'],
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
              <a className="btn btn-secondary" href="#products">Explore the platform <span aria-hidden="true">↓</span></a>
            </div>
            <div className="home-hero-proof" aria-label="Four connected operational areas">
              <span>FLEET</span><span>CONVOY</span><span>CONTAINER</span><span>SECURITY</span>
            </div>
          </div>

          <figure className="platform-model" aria-labelledby="platform-model-caption">
            <div className="platform-model-heading"><span>PLATFORM MODEL</span><span>01 / 04</span></div>
            <div className="platform-model-core">
              <span className="platform-model-kicker">SHARED OPERATIONAL CONTEXT</span>
              <strong>SONALIT</strong>
              <span>Identity · movement · events · evidence</span>
            </div>
            <div className="platform-model-connectors" aria-hidden="true"><span /><span /><span /><span /></div>
            <div className="platform-model-domains">
              <a href="/fleet-management"><span>01</span><strong>Fleet</strong><small>Assets & movement</small></a>
              <a href="/convoy-management"><span>02</span><strong>Convoy</strong><small>Routes & field work</small></a>
              <a href="/container-delivery"><span>03</span><strong>Container</strong><small>Trips & custody</small></a>
              <a href="/security-operations"><span>04</span><strong>Security</strong><small>Alerts & response</small></a>
            </div>
            <figcaption id="platform-model-caption">An illustrative map of the product domains. It is not a live system view or operational telemetry.</figcaption>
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

        <section className="home-continuity" aria-labelledby="continuity-heading">
          <div className="home-continuity-intro">
            <p className="public-eyebrow">CONNECTED OPERATIONAL RECORD</p>
            <h2 id="continuity-heading">Keep the context through every hand-off.</h2>
            <p>A movement can involve an asset, a route, a container, people in the field and a response team. Sonalit is designed to keep the relevant records connected as that work progresses.</p>
          </div>
          <ol className="continuity-flow">
            {WORKFLOW.map(([title, detail], index) => (
              <li key={title}><span>{String(index + 1).padStart(2, '0')}</span><div><strong>{title}</strong><p>{detail}</p></div></li>
            ))}
          </ol>
          <p className="illustration-note">Illustrative workflow. Actual records and available information depend on the configured operation and source data.</p>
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

import React from 'react';
import MarketingLayout from '../../components/marketing/MarketingLayout.js';
import { ContentSection, ContactBand, DetailList, InlineProductLinks, PageIntro, ProcessFlow } from '../../components/marketing/PublicPageParts.js';
import { getPageSeo } from '../../lib/seo/pages.js';

const PAGE = getPageSeo('/security-operations');

export default function SecurityOperations(): React.ReactElement {
  return (
    <MarketingLayout page={PAGE}>
      <div className="redesign-detail-page">
        <PageIntro eyebrow="PRODUCT / 04 — SECURITY OPERATIONS" title="Turn operational alerts into coordinated response."
          description="Review alerts with their source, movement, device and field context, then follow the response through acknowledgement, action and resolution."
          marker="ALERT & RESPONSE" />
        <ContentSection id="security-alerts" index="01" eyebrow="ALERT MANAGEMENT" title="Start with the signal and its context."
          description="An alert is a prompt for review. It is not automatically a confirmed incident.">
          <div className="detail-columns">
            <div><h3>Alert handling</h3><p>Give operators a structured queue for reviewing events, including field-safety escalations, and deciding what needs attention.</p></div>
            <DetailList items={['Alert queues and prioritisation', 'Source, time and location context where available', 'Acknowledgement and escalation workflows', 'Incident records maintained separately from unconfirmed signals']} />
          </div>
        </ContentSection>
        <ContentSection id="security-response" index="02" eyebrow="INCIDENT CHRONOLOGY" title="Keep the response sequence reviewable."
          description="Connect detection, acknowledgement, response updates and resolution without collapsing them into one status.">
          <div className="detail-columns">
            <div><h3>Response coordination</h3><p>Field reports and response activity can be reviewed alongside the originating alert or incident. Guardian Android includes panic escalation and a Dead Man’s Switch check-in workflow for field safety.</p></div>
            <DetailList items={['Panic escalation through Guardian Android', 'Dead Man’s Switch missed-check-in alerts for operator assessment', 'Response-team and field-report context', 'Incident chronology and supporting evidence for review']} />
          </div>
        </ContentSection>
        <ContentSection id="security-signals" index="03" eyebrow="GEOGRAPHY & DEVICE STATE" title="Distinguish a missing signal from a confirmed event."
          description="Device and location conditions need interpretation. A stale position, no GPS fix or communications loss may require review, but none alone proves hostile activity.">
          <div className="detail-columns">
            <div><h3>Signal and geographic context</h3><p>Review signal conditions alongside geofence, corridor and route-risk information. Signal-integrity analysis distinguishes communications blackout from GPS freeze; neither condition alone proves hostile activity.</p></div>
            <DetailList items={['Geofence and corridor event review', 'Device health and communications state', 'Communications-blackout and GPS-freeze signal analysis', 'Stale or unavailable positions treated as observations for assessment—not proof of threat']} />
          </div>
        </ContentSection>
        <section className="connected-note">
          <p className="public-eyebrow">EVIDENCE & RECONSTRUCTION</p>
          <h2>Preserve what was observed, what was reported and what was decided.</h2>
          <p>Operational records support later review when source, timing and the distinction between alert and confirmed incident remain clear.</p>
          <InlineProductLinks links={[
            { href: '/fleet-management', label: 'Fleet Management' },
            { href: '/convoy-management', label: 'Convoy Management' },
            { href: '/container-delivery', label: 'Container Delivery' },
          ]} />
        </section>
        <ProcessFlow items={[
          { title: 'Detect', detail: 'A source, rule or field-safety workflow raises a signal.' },
          { title: 'Assess', detail: 'An operator checks source, time, movement and device context.' },
          { title: 'Coordinate', detail: 'Authorised teams record response actions and field updates.' },
          { title: 'Reconstruct', detail: 'The chronology preserves what was observed, reported and decided.' },
        ]} caption="Illustrative response sequence. A missed check-in or signal anomaly prompts assessment; it is not by itself proof of hostile activity." />
        <ContactBand title="Discuss your security operations workflow." />
      </div>
    </MarketingLayout>
  );
}

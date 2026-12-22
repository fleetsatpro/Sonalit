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
            <div><h3>Alert handling</h3><p>Give operators a structured queue for reviewing events and deciding what needs attention.</p></div>
            <DetailList items={['Alert queues and prioritisation', 'Source, time and location context where available', 'Acknowledgement and escalation workflows', 'Incident records maintained separately from unconfirmed signals']} />
          </div>
        </ContentSection>
        <ContentSection id="security-response" index="02" eyebrow="INCIDENT CHRONOLOGY" title="Keep the response sequence reviewable."
          description="Connect detection, acknowledgement, response updates and resolution without collapsing them into one status.">
          <div className="detail-columns">
            <div><h3>Response coordination</h3><p>Field reports and response activity can be reviewed alongside the originating alert or incident.</p></div>
            <DetailList items={['Panic escalation workflows', 'Response-team and field-report context', 'Incident chronology and status changes', 'Supporting evidence for operational review']} />
          </div>
        </ContentSection>
        <ContentSection id="security-signals" index="03" eyebrow="GEOGRAPHY & DEVICE STATE" title="Distinguish a missing signal from a confirmed event."
          description="Device and location conditions need interpretation. A stale position, no GPS fix or communications loss may require review, but none alone proves hostile activity.">
          <div className="detail-columns">
            <div><h3>Signal and geographic context</h3><p>Review signal conditions alongside geofence, corridor and route-risk information.</p></div>
            <DetailList items={['Geofence and corridor event review', 'Device health and communications state', 'Stale, frozen or unavailable position information', 'External context kept distinct from Sonalit operational records']} />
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
          { title: 'Detect', detail: 'A source or rule raises a signal.' },
          { title: 'Assess', detail: 'An operator reviews context.' },
          { title: 'Respond', detail: 'Activity and updates are recorded.' },
          { title: 'Resolve', detail: 'The incident record is closed or continued.' },
        ]} caption="Illustrative response sequence. A signal is not represented as a confirmed incident until reviewed." />
        <ContactBand title="Discuss your security operations workflow." />
      </div>
    </MarketingLayout>
  );
}

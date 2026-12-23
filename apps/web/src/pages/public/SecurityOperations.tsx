import React from 'react';
import MarketingLayout from '../../components/marketing/MarketingLayout.js';
import { ContentSection, ContactBand, DetailList, InlineProductLinks, PageIntro, ProcessFlow } from '../../components/marketing/PublicPageParts.js';
import { getPageSeo } from '../../lib/seo/pages.js';

const PAGE = getPageSeo('/security-operations');

export default function SecurityOperations(): React.ReactElement {
  return (
    <MarketingLayout page={PAGE}>
      <div className="redesign-detail-page">
        <PageIntro eyebrow="PRODUCT / 04 — SECURITY OPERATIONS" title="Treat every signal as a question to resolve."
          description="Review alerts with their source, movement, device and field context, then follow the response through acknowledgement, action and resolution."
          marker="ALERT & RESPONSE" />
        <ContentSection id="security-alerts" index="01" eyebrow="ALERT MANAGEMENT" title="An alert starts a review. It does not end one."
          description="A queue can surface a location change, device condition or field report. Operators need the source, time and available context before deciding whether it warrants escalation.">
          <div className="detail-columns">
            <div><h3>Alert handling</h3><p>Review the originating signal, acknowledge it and decide whether an incident record or escalation is justified. Keep the unconfirmed alert separate from a confirmed event.</p></div>
            <DetailList items={['Alert queues and prioritisation', 'Source, time and location context where available', 'Acknowledgement and escalation workflows', 'Incident records maintained separately from unconfirmed signals']} />
          </div>
        </ContentSection>
        <ContentSection id="security-response" index="02" eyebrow="INCIDENT CHRONOLOGY" title="Keep every response step in sequence."
          description="Preserve the distinction between detection, acknowledgement, field action and resolution. A clear chronology lets the team see what was known at each point.">
          <div className="detail-columns">
            <div><h3>Response coordination</h3><p>Bring field reports and response updates beside the originating alert. Guardian Android includes panic escalation and a Dead Man’s Switch check-in workflow for field safety; an escalation still requires operator assessment.</p></div>
            <DetailList items={['Panic escalation through Guardian Android', 'Dead Man’s Switch missed-check-in alerts for operator assessment', 'Response-team and field-report context', 'Incident chronology and supporting evidence for review']} />
          </div>
        </ContentSection>
        <ContentSection id="security-signals" index="03" eyebrow="GEOGRAPHY & DEVICE STATE" title="A lost signal is not proof of an incident."
          description="A stale position, missing GPS fix or communications loss may interrupt the picture. None, on its own, proves tampering, theft or hostile activity. Review device health and geographic context before drawing a conclusion.">
          <div className="detail-columns">
            <div><h3>Signal and geographic context</h3><p>Compare device health with geofence, corridor and route-risk context. Where signal-integrity analysis is available, distinguish a communications blackout from a frozen GPS reading—then keep the finding open to review.</p></div>
            <DetailList items={['Geofence and corridor event review', 'Device health and communications state', 'Communications-blackout and GPS-freeze signal analysis', 'Stale or unavailable positions treated as observations for assessment—not proof of threat']} />
          </div>
        </ContentSection>
        <section className="connected-note">
          <p className="public-eyebrow">EVIDENCE & RECONSTRUCTION</p>
          <h2>Keep the evidence separate from the conclusion.</h2>
          <p>A defensible incident record shows the original signal, subsequent reports, response actions and the decision that closed the review. It should never turn an unverified anomaly into a fact.</p>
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
        ]} heading="From first signal to a documented decision." caption="Illustrative response sequence. A missed check-in or signal anomaly prompts assessment; it is not by itself proof of hostile activity." />
        <ContactBand title="Discuss alert review, field safety and incident coordination." />
      </div>
    </MarketingLayout>
  );
}

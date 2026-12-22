import React from 'react';
import MarketingLayout from '../../components/marketing/MarketingLayout.js';
import { ContentSection, ContactBand, DetailList, InlineProductLinks, PageIntro, ProcessFlow } from '../../components/marketing/PublicPageParts.js';
import { getPageSeo } from '../../lib/seo/pages.js';

const PAGE = getPageSeo('/container-delivery');

export default function ContainerDelivery(): React.ReactElement {
  return (
    <MarketingLayout page={PAGE}>
      <div className="redesign-detail-page">
        <PageIntro eyebrow="PRODUCT / 03 — CONTAINER DELIVERY SYSTEM" title="Follow container movement from booking to delivery."
          description="Connect container and trip records with transport assignments, yard and port activity, electronic-lock events and delivery documentation."
          marker="CARGO & CUSTODY" />
        <ContentSection id="cds-booking" index="01" eyebrow="BOOKING & ALLOCATION" title="Keep the parties and the container connected."
          description="Container Delivery System (CDS) workflows bring the booking, container, transporter and movement assignment into a related record.">
          <div className="detail-columns">
            <div><h3>Movement setup</h3><p>Capture the entities needed to plan and execute a container trip.</p></div>
            <DetailList items={['Booking intake and container records', 'Transporter and haulier information', 'Driver and vehicle assignment', 'Trip creation and lifecycle status']} />
          </div>
        </ContentSection>
        <ContentSection id="cds-field" index="02" eyebrow="YARD & PORT" title="Record the physical hand-off where the work happens."
          description="Dedicated field surfaces support yard and port workflows, including device pairing and worker sign-in.">
          <div className="detail-columns">
            <div><h3>Field operations</h3><p>Record operational actions in the field rather than relying only on later reconstruction.</p></div>
            <DetailList items={['Yard and port field applications', 'Clamp and unclamp actions', 'Departure and handover events', 'Worker and device context associated with field activity']} />
          </div>
        </ContentSection>
        <ContentSection id="cds-locks" index="03" eyebrow="ELECTRONIC LOCKS & CUSTODY" title="Make lock events part of the trip chronology."
          description="Electronic-lock records can include clamp, unclamp and reported tamper events. The record describes what the system received; it is not a blanket guarantee of device security.">
          <div className="detail-columns">
            <div><h3>Lock and custody records</h3><p>Review lock state and associated events with the container and trip they belong to.</p></div>
            <DetailList items={['Electronic-lock register and device state', 'Clamp, unclamp and tamper-event records', 'Custody handovers and event chronology', 'Trip exceptions and status review']} />
          </div>
        </ContentSection>
        <ContentSection id="cds-delivery" index="04" eyebrow="DELIVERY & DOCUMENTATION" title="Keep delivery evidence with the completed movement."
          description="Proof of Delivery (POD) records can include the information captured by the workflow, such as recipient details, signatures, photographs, location and documents.">
          <div className="detail-columns">
            <div><h3>Delivery record</h3><p>Bring the completion record together for operational review and follow-up.</p></div>
            <DetailList items={['Delivery confirmation and recipient details', 'Signatures and photographs where collected', 'Location and document records where available', 'Exception, overdue-trip and operational reporting']} />
          </div>
        </ContentSection>
        <section className="connected-note">
          <p className="public-eyebrow">CONNECTED MOVEMENT</p>
          <h2>Container trips can carry the vehicle and convoy context around the cargo.</h2>
          <InlineProductLinks links={[{ href: '/fleet-management', label: 'Fleet Management' }, { href: '/convoy-management', label: 'Convoy Management' }]} />
        </section>
        <ProcessFlow items={[
          { title: 'Book', detail: 'Booking and container allocation.' },
          { title: 'Move', detail: 'Trip, vehicle and field activity.' },
          { title: 'Transfer', detail: 'Lock events and custody records.' },
          { title: 'Deliver', detail: 'POD and completion documentation.' },
        ]} caption="Illustrative container workflow. Evidence depends on what is captured and submitted during the operation." />
        <ContactBand title="Explore CDS against your container workflow." />
      </div>
    </MarketingLayout>
  );
}

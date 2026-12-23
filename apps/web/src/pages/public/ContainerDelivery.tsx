import React from 'react';
import MarketingLayout from '../../components/marketing/MarketingLayout.js';
import { ContentSection, ContactBand, DetailList, InlineProductLinks, PageIntro, ProcessFlow } from '../../components/marketing/PublicPageParts.js';
import { getPageSeo } from '../../lib/seo/pages.js';

const PAGE = getPageSeo('/container-delivery');

export default function ContainerDelivery(): React.ReactElement {
  return (
    <MarketingLayout page={PAGE}>
      <div className="redesign-detail-page">
        <PageIntro eyebrow="PRODUCT / 03 — CONTAINER DELIVERY SYSTEM" title="Follow the container beyond the gate."
          description="Carry one container record from booking and allocation through yard activity, custody changes and proof of delivery. Each hand-off belongs to the trip chronology."
          marker="CARGO & CUSTODY" />
        <ContentSection id="cds-booking" index="01" eyebrow="BOOKING & ALLOCATION" title="Keep the parties and the container connected."
          description="Container Delivery System (CDS) workflows bring the booking, container, transporter and movement assignment into a related record.">
          <div className="detail-columns">
            <div><h3>Movement setup</h3><p>Start with the booking and container identity, then attach the transporter, driver and vehicle. The trip has a defined record before the physical movement begins.</p></div>
            <DetailList items={['Booking intake and container register', 'Transporter and haulier information', 'Driver and vehicle assignment', 'Trip creation, lifecycle status and exception context']} />
          </div>
        </ContentSection>
        <ContentSection id="cds-field" index="02" eyebrow="YARD & PORT" title="Record the hand-off at the point of work."
          description="Yard and port workflows associate field actions with a signed-in worker and paired device. This gives later reviewers a record of who submitted the update and where the workflow placed it.">
          <div className="detail-columns">
            <div><h3>Field operations</h3><p>Capture departure, clamp, unclamp and hand-over actions as they happen. The field record adds a timestamped account alongside the wider trip history.</p></div>
            <DetailList items={['Yard and port field applications with device pairing', 'Worker sign-in and field-action records', 'Clamp, unclamp, departure and handover events', 'Worker and device context associated with field activity']} />
          </div>
        </ContentSection>
        <ContentSection id="cds-locks" index="03" eyebrow="ELECTRONIC LOCKS & CUSTODY" title="Put lock events in the custody timeline."
          description="An electronic-lock event is one part of the custody record. Preserve the reported device state and event time, then review it with the container, trip and hand-over history. A device event is not a blanket guarantee of cargo security.">
          <div className="detail-columns">
            <div><h3>Lock and custody records</h3><p>Keep clamp, unclamp and reported tamper events attached to the correct container and trip. An overdue or stalled movement can then be reviewed against the last recorded custody change.</p></div>
            <DetailList items={['Electronic-lock register and reported device state', 'Clamp, unclamp and reported tamper-event records', 'Custody handovers tied to the container and trip chronology', 'Stalled or overdue trip exceptions for operational review']} />
          </div>
        </ContentSection>
        <ContentSection id="cds-delivery" index="04" eyebrow="DELIVERY & DOCUMENTATION" title="Close the trip with the evidence that was actually received."
          description="The Proof of Delivery record brings together the details captured at completion: recipient, signature, photographs, location and supporting documents where collected.">
          <div className="detail-columns">
            <div><h3>Delivery record</h3><p>Review the submitted delivery record with any unresolved exceptions. Missing evidence should remain visible rather than being implied as complete.</p></div>
            <DetailList items={['Delivery confirmation and recipient details', 'Signatures and photographs where collected', 'Location and document records where available', 'Trip exceptions, overdue movement review and operational reporting']} />
          </div>
        </ContentSection>
        <section className="connected-note">
          <p className="public-eyebrow">CONNECTED MOVEMENT</p>
          <h2>The container is the thread. The trip supplies the context.</h2>
          <InlineProductLinks links={[{ href: '/fleet-management', label: 'Fleet Management' }, { href: '/convoy-management', label: 'Convoy Management' }]} />
        </section>
        <ProcessFlow items={[
          { title: 'Book', detail: 'Capture the booking and container record.' },
          { title: 'Allocate', detail: 'Assign transporter, driver, vehicle and trip.' },
          { title: 'Execute', detail: 'Record yard, port and departure activity.' },
          { title: 'Transfer custody', detail: 'Review lock events and handovers in sequence.' },
          { title: 'Deliver', detail: 'Record proof of delivery and available evidence.' },
        ]} heading="From booking to proof of delivery." caption="Illustrative CDS lifecycle. A lock event or delivery record reflects the information actually received and submitted." />
        <ContactBand title="Walk through your booking-to-delivery workflow with Sonalit." />
      </div>
    </MarketingLayout>
  );
}

import React from 'react';

export function PageIntro({ eyebrow, title, description, marker }: {
  eyebrow: string; title: string; description: string; marker?: string;
}): React.ReactElement {
  return (
    <header className="public-page-intro">
      <div className="public-page-intro-copy">
        <p className="public-eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="public-lead">{description}</p>
        <div className="public-intro-actions">
          <a className="btn btn-primary" href="/contact">Discuss your operation</a>
          <a className="text-link" href="/login">Access Platform <span aria-hidden="true">↗</span></a>
        </div>
      </div>
      {marker ? <p className="public-page-marker">{marker}</p> : null}
    </header>
  );
}

export function ContentSection({ id, index, eyebrow, title, description, children }: {
  id: string; index: string; eyebrow: string; title: string;
  description?: string; children: React.ReactNode;
}): React.ReactElement {
  return (
    <section className="content-section" id={id} aria-labelledby={id + '-heading'}>
      <div className="content-section-index"><span>{index}</span><span>{eyebrow}</span></div>
      <div className="content-section-body">
        <div className="content-section-heading">
          <h2 id={id + '-heading'}>{title}</h2>
          {description ? <p>{description}</p> : null}
        </div>
        {children}
      </div>
    </section>
  );
}

export function DetailList({ items }: { items: string[] }): React.ReactElement {
  return <ul className="detail-list">{items.map((item) => <li key={item}>{item}</li>)}</ul>;
}

export function ProcessFlow({ items, caption }: {
  items: Array<{ title: string; detail: string }>; caption?: string;
}): React.ReactElement {
  return (
    <figure className="process-figure">
      <ol className="process-flow">
        {items.map((item, index) => (
          <li className="process-step" key={item.title}>
            <span className="process-step-number">{String(index + 1).padStart(2, '0')}</span>
            <div><h3>{item.title}</h3><p>{item.detail}</p></div>
          </li>
        ))}
      </ol>
      {caption ? <figcaption>{caption}</figcaption> : null}
    </figure>
  );
}

export function ContactBand({ title = 'Put the right operational detail in view.', description = 'Tell us how your fleet, convoys, containers or response teams work today.' }: {
  title?: string; description?: string;
}): React.ReactElement {
  return (
    <section className="contact-band" aria-labelledby="contact-band-heading">
      <div>
        <p className="public-eyebrow">START A CONVERSATION</p>
        <h2 id="contact-band-heading">{title}</h2>
        <p>{description}</p>
      </div>
      <div className="contact-band-actions">
        <a className="btn btn-primary" href="/contact">Contact Sonalit <span aria-hidden="true">↗</span></a>
        <a className="text-link" href="/login">Access Platform</a>
      </div>
    </section>
  );
}

export function InlineProductLinks({ links }: {
  links: Array<{ href: string; label: string }>;
}): React.ReactElement {
  return (
    <nav className="inline-product-links" aria-label="Related product areas">
      {links.map((link) => <a key={link.href} href={link.href}>{link.label} <span aria-hidden="true">↗</span></a>)}
    </nav>
  );
}

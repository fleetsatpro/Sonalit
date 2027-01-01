import React from 'react';

/** Opening of every public page: one heading, one plain sentence, the next step. */
export function Hero({
  title,
  lead,
  secondary,
  action = true,
  children,
}: {
  title: string;
  lead: string;
  secondary?: { href: string; label: string };
  action?: boolean;
  children?: React.ReactNode;
}): React.ReactElement {
  return (
    <section className="s-hero" aria-labelledby="page-title">
      <div className="s-wrap">
        <h1 id="page-title">{title}</h1>
        <p className="s-lead">{lead}</p>
        {action ? (
          <div className="s-actions">
            <a className="s-btn s-btn-gold" href="/contact">
              Discuss your operation
            </a>
            {secondary ? (
              <a className="s-link" href={secondary.href}>
                {secondary.label}
              </a>
            ) : null}
          </div>
        ) : null}
        {children}
      </div>
    </section>
  );
}

export function Section({
  id,
  title,
  intro,
  mist = false,
  children,
}: {
  id: string;
  title: string;
  intro?: string;
  mist?: boolean;
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <section
      className={mist ? 's-section s-mist' : 's-section'}
      id={id}
      aria-labelledby={`${id}-title`}
    >
      <div className="s-wrap">
        <div className="s-section-head">
          <h2 id={`${id}-title`}>{title}</h2>
          {intro ? <p>{intro}</p> : null}
        </div>
        {children}
      </div>
    </section>
  );
}

/** A heading and short facts beside a screenshot or other evidence. */
export function FeatureRow({
  title,
  text,
  facts,
  link,
  children,
}: {
  title: string;
  text: string;
  facts?: string[];
  link?: { href: string; label: string };
  children?: React.ReactNode;
}): React.ReactElement {
  return (
    <article className="s-row">
      <div className="s-row-text">
        <h3>{title}</h3>
        <p>{text}</p>
        {facts ? (
          <ul className="s-facts">
            {facts.map((fact) => (
              <li key={fact}>{fact}</li>
            ))}
          </ul>
        ) : null}
        {link ? (
          <a className="s-link" href={link.href}>
            {link.label}
          </a>
        ) : null}
      </div>
      {children}
    </article>
  );
}

/** A real sequence of records, drawn left to right (top to bottom on phones). */
export function Steps({
  title,
  items,
}: {
  title: string;
  items: Array<{ name: string; detail: string }>;
}): React.ReactElement {
  return (
    <div className="s-flow">
      <h3>{title}</h3>
      <ol className="s-steps">
        {items.map((item) => (
          <li key={item.name}>
            <strong>{item.name}</strong>
            <span>{item.detail}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Short parallel points: a heading and a sentence each, optionally a link. */
export function Columns({
  items,
  two = false,
}: {
  items: Array<{ title: string; text: string; link?: { href: string; label: string } }>;
  two?: boolean;
}): React.ReactElement {
  return (
    <div className={two ? 's-cols s-cols-2' : 's-cols'}>
      {items.map((item) => (
        <div key={item.title}>
          <h3>{item.title}</h3>
          <p>{item.text}</p>
          {item.link ? (
            <a className="s-link" href={item.link.href}>
              {item.link.label}
            </a>
          ) : null}
        </div>
      ))}
    </div>
  );
}

export function CtaBand({
  title = 'Bring your operations into focus.',
  text = 'Tell us what you move and how you run it today.',
}: {
  title?: string;
  text?: string;
}): React.ReactElement {
  return (
    <section className="s-cta" aria-labelledby="cta-title">
      <div className="s-wrap s-cta-row">
        <div>
          <h2 id="cta-title">{title}</h2>
          <p>{text}</p>
        </div>
        <div className="s-actions">
          <a className="s-btn s-btn-gold" href="/contact">
            Contact Sonalit
          </a>
          <a className="s-btn s-btn-night" href="/login">
            Access platform
          </a>
        </div>
      </div>
    </section>
  );
}

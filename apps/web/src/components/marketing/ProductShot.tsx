import type { Shot } from './shots.js';

/** A numbered marker on a screenshot, positioned in percent of the desktop image. */
export interface Pin {
  left: number;
  top: number;
  text: string;
}

/**
 * A framed product screenshot. Phones get the phone capture; pins and their
 * legend are shown only where the desktop capture is shown.
 */
export default function ProductShot({
  shot,
  caption,
  pins,
  priority = false,
  sizes = '(max-width: 900px) 100vw, 800px',
}: {
  shot: Shot;
  caption?: string;
  pins?: Pin[];
  priority?: boolean;
  sizes?: string;
}): React.ReactElement {
  return (
    <figure className={priority ? 's-shot s-shot-lift' : 's-shot'}>
      <div className="s-shot-frame">
        <picture>
          <source
            media="(max-width: 700px)"
            srcSet={shot.mobile.src}
            width={shot.mobile.width}
            height={shot.mobile.height}
          />
          <img
            src={shot.src}
            srcSet={`${shot.small} 960w, ${shot.src} ${shot.width}w`}
            sizes={sizes}
            width={shot.width}
            height={shot.height}
            alt={shot.alt}
            decoding="async"
            {...(priority ? { fetchpriority: 'high' } : { loading: 'lazy' as const })}
          />
        </picture>
        {pins?.map((pin, index) => (
          <span
            key={pin.text}
            className="s-pin"
            style={{ left: `${pin.left}%`, top: `${pin.top}%` }}
            aria-hidden="true"
          >
            {index + 1}
          </span>
        ))}
      </div>
      {caption ? <figcaption>{caption}</figcaption> : null}
      {pins ? (
        <ol className="s-legend">
          {pins.map((pin, index) => (
            <li key={pin.text}>
              <span className="s-pin" aria-hidden="true">
                {index + 1}
              </span>
              {pin.text}
            </li>
          ))}
        </ol>
      ) : null}
    </figure>
  );
}

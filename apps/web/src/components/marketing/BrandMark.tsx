/**
 * The Sonalit emblem and name.
 *
 * The emblem is the approved app icon with its square backdrop removed
 * (public/site/sonalit-mark.webp), so it sits directly on the header and footer
 * without a box around it.
 */
export default function BrandMark(): React.ReactElement {
  return (
    <>
      <img src="/site/sonalit-mark.webp" alt="" width={36} height={36} />
      <span>Sonalit</span>
    </>
  );
}

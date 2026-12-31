# Sonalit public-site redesign report

Date: 31 December 2026. Branch: `feat/public-site-product-led-20261223`, on top of `main` at `b6459a0`.
The owner approved release to sonalit.com on 31 December 2026.

## 1. What was wrong with the live site

- Headlines described an idea, not the product ("Movement, made intelligible.").
- No picture of the product anywhere. Heroes and cards used orbit graphics, gradient panels and footage.
- About 4,100 words across eight pages at phone width, in small, faint text with numbered labels.
- Large empty cards on phones.
- Home on a phone: Lighthouse performance 70, largest paint 4.6 s. Container page accessibility 95.
- Enquiries used an address on a different domain from the website.
- The sign-in page showed certifications, uptime and a "live" feed with no supporting evidence in the repository.

## 2. Design decisions

- Show the product: real screens captured from the app with invented demonstration data.
- White and light grey pages, navy header and footer, one amber action colour, one typeface (Archivo).
- Lines and space instead of boxed cards. No decorative graphics, eyebrow labels or scroll animation.
- One primary action per page ("Discuss your operation"); sign-in is secondary.
- Public pages are static HTML with no app JavaScript, stylesheet bundle or service worker.

## 3. Information architecture

- Header: Fleet, Convoys, Containers, Security, Technology, About, then "Access platform" and "Contact us".
- The Platform and Company dropdowns are gone. Every page is one click away.
- Each product page runs: what it is, the screen, what it does, the workflow, how it connects, contact.
- Contact separates operations enquiries from product support.

## 4. Messaging

- Headlines now say what the visitor gets, for example "Plan each convoy and follow every truck."
- Terms are spelled out: Container Delivery System, Convoy Field Officer, Dead Man's Switch.
- Words at phone width: 4,123 before, 2,187 after (47% fewer). Home: 520 before, 402 after.

## 5. Components

- New: `components/marketing/ProductShot.tsx`, `shots.ts`; `styles/site/{base,chrome,pages}.css`; `public/site.js`.
- Rewritten: `SiteHeader`, `SiteFooter`, `MarketingLayout`, `PublicPageParts`, `BrandMark`, `nav.ts`,
  the eight `pages/public/*` pages and the sign-in `Theater`.

## 6. Files changed

`git diff --stat b6459a0` lists every file. Removed: `marketing-redesign.css` and `marketing-inner-pages.css`;
their rules only applied to the old public pages. Also changed: `scripts/prerender.tsx`, `vite.config.ts`,
`vercel.json` (a `/technology` rewrite, a cache header for `/site/`, a narrower `media-src`), `index.html`,
`app-shell.html`.

Separate commits, each removable on its own:

1. Website redesign.
2. `Convoys.tsx`: every table row sat one column right of its header. Fixed.
3. Sign-in page: unverified claims and the simulated feed removed. Form and auth logic untouched.

## 7. Routes

`/`, `/fleet-management`, `/convoy-management`, `/container-delivery`, `/security-operations`,
`/technology`, `/about`, `/contact` are prerendered. `/login` and app routes keep their addresses.

## 8. Functionality preserved

Authentication, permissions, tenant separation, APIs, database and device integrations were not edited.
No backend file changed. No contact form was added, so nothing new collects or stores visitor data.

## 9. Features verified

Verified in source code only. See `public-site-claim-register.md` for each claim and its evidence.

## 10. Unverified claims

Every product claim still needs the owner to confirm it is live in production. Seven sign-in claims
were removed as unsupported (listed in the register).

## 11. Build status

- Website build (`pnpm --filter '@sonalit/web...' build`): passes.
- Web type check: passes.
- Whole-monorepo `pnpm build`: fails in `services/ai-copilot-svc` with type errors. That service is
  identical on `main`.
- ESLint: public-site files are clean. App files keep earlier errors; none were added.

## 12 and 13. Tests

- Web unit tests: 541 of 541 pass.
- Browser tests (marketing, sign-in, accessibility, convoy; desktop and Pixel 5 emulation): 48 of 48 pass.
- 64 page views (8 pages at 360, 390, 430, 768, 1024, 1280, 1440 and 1920 px): no overflow, console errors,
  failed requests, bad links or broken images.
- Phone screenshots render uncut at 360, 390, 430 and 700 px.
- Skip link, tab order, focus rings, back and forward, and the phone menu (including Escape) work.
- Returning visitors, simulated with the old offline cache installed: the previous homepage can show once
  before the new one takes over. A release between two old builds behaves the same way.
- Signed-in users who open the site root, as the Android app does, are still sent into the app.
- Not run locally: the other browser specs (CI runs them). Not run at all: service integration tests,
  a real sign-in, a screen reader, Safari or physical phones.

## 14. Lighthouse

Lab runs with Lighthouse 12.1.0 on local production builds, not field data.

| Page | Before: perf / a11y / LCP | After: perf / a11y / best practices / SEO / LCP |
|---|---|---|
| Home, phone (median of 4 runs) | 70 / 100 / 4.6 s | 99 / 100 / 100 / 100 / 2.0 s |
| Home, desktop | 98 / 100 / 0.8 s | 100 / 100 / 100 / 100 / 0.5 s |
| Container, phone | 69 / 95 / 4.8 s | 99 / 100 / 100 / 100 / 2.0 s |
| Container, desktop | 98 / 95 / 1.0 s | 100 / 100 / 100 / 100 / 0.5 s |
| Other six pages | not recorded | performance 99 or 100, the rest 100; LCP 2.0 s or less |

Layout shift was 0 on every run. Interaction delay (INP) needs real visitors and was not measured.

## 15. Outstanding issues

| Issue | Where |
|---|---|
| New GPS Live: the alerts panel covers the map-action controls; on phones "Visible area" is cut off (seen with demonstration data) | `pages/GPS.tsx` |
| Unknown addresses show a bare "Not Found" | router |
| Sign-in page still uses a decorative globe and a shield icon instead of the Sonalit mark | `features/auth/login/` |
| Hard-coded "Guardian App Uptime 100%" | `public/convoy.html` |
| Old unrouted sign-in file still says 99.99% | `pages/Login.legacy.tsx` |
| No privacy policy or terms page | public site |
| Map screenshots use a simplified base map, so they look sparse | `public/site/` |

Findings that should not be public were given to the owner directly.

## 16. Decisions for the company

1. Send a test email to `ops@sonalit.com` and confirm it reaches a person.
2. Confirm the registered claims are live for customers.
3. If any removed sign-in claim is true, supply the evidence.
4. Supply the legal company name, location, phone number and a privacy policy.

## 17. Screenshots

Sent with this report: a before-and-after home page, one sheet of all pages on a phone, one on desktop,
and an archive of all 64 views plus the open phone menu. Site images are in `apps/web/public/site/`.

## Scorecard

My own assessment, not an independent review or user test.

| Area | Target | Score | Why it is below target |
|---|---|---|---|
| Product clarity | 10 | 9 | Not yet tested with first-time visitors |
| Visual identity | 9 | 8 | Clean and consistent, but restrained and close to common software sites |
| Professionalism | 9 | 9 | |
| Navigation | 9 | 9 | |
| Product demonstration | 9 | 8 | Demonstration data, sparse maps, small text in wide screens |
| Content quality | 9 | 9 | |
| Mobile usability | 9 | 9 | |
| Trust | 9 | 7 | No company details, privacy policy or customer evidence |
| Accessibility | 9 | 9 | |
| Performance | 9 | 9 | |
| Consistency | 9 | 9 | |
| Brand coherence | 9 | 8 | Sign-in page and app still look different from the site |

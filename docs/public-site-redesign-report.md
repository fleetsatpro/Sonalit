# Sonalit public-site redesign — implementation and QA handover

## Scope and safety boundary

This implementation changes the public Sonalit marketing experience and its public-page metadata. It does not change application APIs, database schemas, customer records, tenant boundaries, device integrations, production configuration or deployment settings.

The established \`/login\` route and authentication logic remain in place. The login page retains its own co-located stylesheet. Its password-visibility control received a narrowly scoped target-size improvement; its authentication behavior was not changed.

No production promotion was performed. All changes remain on \`feat/public-site-brand-redesign-20261222\`.

## Baseline findings

- The previous homepage led with abstract language and repeated architecture concepts before identifying the four customer-facing products.
- The seven operating planes, eight application surfaces and 8D model lacked a clear relationship in the public narrative.
- Several pages reused archival or unrelated imagery instead of showing authentic Sonalit product interfaces.
- Repeated product-discovery sections and lengthy copy obscured the customer journeys.
- The convoy content used “CFO” without spelling out Convoy Field Officer.
- The homepage contained the joined phrase “deliveredand”.
- No approved, authentic product screenshot set was found for the public marketing experience.

## Design and content implementation

- Repositioned the homepage around the plain-language proposition: “One operational picture. Complete control.”
- Established four primary customer-facing product domains: Fleet Management, Convoy Management, Container Delivery System and Security Operations.
- Rewrote all four product pages around real operational workflows and records.
- Rewrote About and Contact, preserving the distinct operations and product-support email addresses.
- Added a substantive Technology page for the platform/product/shared-capability/application-surface hierarchy, the 8D model and information certainty states.
- Kept Observed, Modelled, Inferred and Predicted separate; predictions and analytical interpretations are not represented as observations.
- Replaced the legacy satellite hero treatment with a restrained, explicitly illustrative product-domain diagram. It is not labelled as live telemetry or a real dashboard.
- Rebuilt navigation and footer with separate Contact and Access Platform actions.
- Implemented a warm-neutral/graphite visual system with restrained orange, clearer typography and responsive layouts.
- Added explicit reduced-motion handling, visible keyboard focus and a skip link.
- Improved the desktop hero heading measure after browser inspection found an inherited narrow width constraint.
- Corrected the Technology diagram’s contrast and increased the login password visibility button target to 32×32px in the latest source commit.

## Performance engineering

- Removed the obsolete, globally loaded legacy marketing and V6 stylesheets from the public app entrypoint.
- Kept the redesigned marketing stylesheet statically linked for prerendered public HTML.
- Split the original dashboard, theme, intelligence and SJM styles into \`styles/application.css\`, loaded before React mounts on non-marketing routes. This keeps those application styles off public marketing visits while preserving the original stylesheet order for operational routes.
- Kept the existing application fonts and public typography dependencies explicit.
- The new application stylesheet path was verified on the ready Vercel preview: \`/login\` loaded \`application-*.css\` and its own \`Login-*.css\`.

## Public routes and functionality

Original public routes preserved:
- \`/\`
- \`/fleet-management\`
- \`/convoy-management\`
- \`/container-delivery\`
- \`/security-operations\`
- \`/about\`
- \`/contact\`
- \`/login\`

New route:
- \`/technology\`

The Technology route is registered in the router, SEO page registry, static prerender map, sitemap generation and crawl allow-list.

Contact destinations remain:
- Operations enquiries: \`ops@sonalit.com\`
- Product support: \`support@sonalit.com\`
- Existing-customer access: \`/login\`

No enquiry form was fabricated without a verified submission backend.

## Product truth register

See [public-site-claim-register.md](public-site-claim-register.md).

Repository components, API routes and migrations establish implementation evidence, not live production availability. Code-backed features remain “Existing but requires confirmation” unless an operational owner confirms production enablement, tenant eligibility and dependencies. XD/8D is described cautiously as a limited/experimental architectural capability. No customers, testimonials, deployment statistics, certifications or security guarantees were invented.

## Build and deployment verification

Latest source revision at the time of this handover:
- Branch: \`feat/public-site-brand-redesign-20261222\`
- Latest code commit: \`f9340c2d6dd057ddc9b4b6269c2f052603044a7c\`
- Main comparison before this report update: 10 commits ahead, 0 behind; 25 changed files.
- Cloudflare Pages integration: successful branch deployment/build check for the latest code commit.
- Vercel public-site preview: the preceding code commit \`58fdf8767c432ce9a2478bd46bbbaf1081cd14fc\` reached READY and was used for the browser QA below. The Vercel preview for \`f9340c2\` was still queued behind the companion \`sonalit-api-recovery\` build at the time of the final check.
- The successful Vercel build for \`58fdf87\` completed TypeScript, Vite, PWA precache verification (392 entries) and prerendering of eight public URLs.
- The latest \`f9340c2\` Cloudflare build check completed successfully. The Cloudflare Pages host returned an empty 404 when tested from the browser sandbox, so visual/browser QA was performed on the accessible Vercel preview rather than claiming Cloudflare-host visual verification.
- Vercel preview feedback check reported zero unresolved feedback.
- Supabase preview was skipped because the branch was not associated with a Supabase preview database.

## Browser QA results

A custom Playwright run against the ready Vercel preview for commit \`58fdf87\` covered eight public routes at eight widths: 360, 390, 430, 768, 1024, 1280, 1440 and 1920 pixels.

Results: 64/64 route-and-viewport combinations returned HTTP 200 with the expected H1; no horizontal overflow; no empty or \`href="#" \` links. The 390px mobile menu opened and exposed eight links while Access Platform remained visible.

The Contact page exposed the two original mailto destinations and the login route. \`/login\` returned HTTP 200, rendered the existing Sonalit login interface, and loaded its own login stylesheet plus the application stylesheet split. No credentials were submitted and no authenticated session was created.

These were browser-level preview checks. The repository's committed Playwright spec files were added/updated, but the repository's full Playwright test suite, lint suite and six formal design-review cycles were not run as CI jobs.

## Accessibility validation

Lighthouse Accessibility scored 100/100 on the ready preview (both desktop and mobile runs).

An axe-core scan on that preview found:
1. One contrast issue on \`.architecture-users > span\` in the Technology architecture diagram.
2. One target-size issue on the existing login password-visibility icon button.

Both source-level corrections are in latest commit \`f9340c2\`: the Technology label uses a darker colour (calculated contrast 6.06:1 against the panel), and the login icon button has a 32×32px target while retaining its existing toggle behavior. A fresh browser/axe rerun against the \`f9340c2\` Vercel preview remains outstanding because that deployment was still queued. Do not treat the two fixes as browser-verified until that rerun completes.

## Lighthouse measurements

Lighthouse measurements below were collected on the ready Vercel preview for commit \`58fdf87\`, before the final colour/target-size-only corrections in \`f9340c2\`. The preview is protected by Vercel and adds a \`noindex\` response directive and injected feedback/SSO requests, so SEO and some Best Practices findings are not production measurements.

| Category | Mobile | Desktop |
|---|---:|---:|
| Performance | 88 | 98 |
| Accessibility | 100 | 100 |
| Best Practices | 92 | 92 |
| SEO | 69 | 69 |

Key lab metrics:
- Mobile: FCP 1.4s, LCP 1.4s, Speed Index 2.1s, TBT 480ms, CLS 0.
- Desktop: FCP 0.4s, LCP 1.1s, Speed Index 0.7s, TBT 20ms, CLS 0.002.

The mobile Performance score is below the requested 90+ target. The desktop score exceeds it. Remaining Lighthouse opportunities on the preview included unused JavaScript (about 380KiB estimated), unused CSS (about 34–35KiB estimated after splitting), and the oversized source icon being rendered at 32px. The preview SEO score is depressed by Vercel's noindex header; production SEO must be measured on the publicly indexable host. Best Practices findings included preview-injected CSP/console requests and missing source maps.

## Outstanding issues and company decisions

1. Supply approved, sanitized screenshots from a real Sonalit environment. The current homepage diagram is explicitly illustrative.
2. Confirm current production activation and operational limitations for each capability in the claim register.
3. Re-run axe and the browser route/login checks against the latest \`f9340c2\` Vercel deployment once that deployment becomes READY.
4. Re-run Lighthouse on the publicly indexable production host after separately authorized deployment; do not use protected-preview SEO scores as production SEO.
5. Continue mobile performance work to reach 90+; current measured mobile score is 88, despite strong desktop performance.
6. Investigate the dependency audit warning surfaced during the Guardian Convoy build step: 6 findings (5 high, 1 critical). This was not changed as part of the marketing redesign to avoid unscoped dependency upgrades.
7. Refresh the Browserslist/caniuse-lite dataset in a separate dependency-maintenance change; the build reported it was 7 months old.
8. Authenticated customer workflows and real production login sessions were not exercised; no credentials were used.

## Production and merge status

No PR was opened, no merge occurred, and no production deployment was initiated. \`main\` remains untouched. The feature branch and preview deployments are for review only.

# Sonalit public-site redesign — implementation handover

## Scope and safety boundary

This redesign is limited to Sonalit's public marketing experience and its public-page metadata. It does not change application APIs, database schemas, authentication, tenant boundaries, operational pages, device integrations, production configuration or deployment settings.

The public \`/login\` route is preserved. Access to protected application routes continues to use the existing router guards. The contact page retains the existing operations and support email destinations and does not add a form without a verified public submission backend.

## Baseline findings

- The previous homepage led with abstract language and expanded into multiple overlapping architecture explanations before stating the four products clearly.
- Seven operating planes, eight application surfaces and the 8D model were introduced as adjacent lists without enough explanation of how those levels differ.
- Public pages repeatedly reused archival or unrelated photography instead of authentic product screenshots.
- Several feature sections and “explore” blocks repeated similar material.
- The convoy page used the abbreviation “CFO” without first explaining Convoy Field Officer.
- The homepage contained the joined phrase “deliveredand”.
- The source contained no verified authentic screenshot set suitable for a public product demonstration.

## Changes in this implementation

- Introduced a product-led homepage headline and first-screen proposition.
- Reorganised the four customer-facing products as Fleet Management, Convoy Management, Container Delivery System and Security Operations.
- Replaced the archival satellite hero and fake-live route composition with a clearly labelled, static product-domain diagram.
- Rewrote the four product pages around customer workflows rather than repeated abstract language.
- Added a Technology page to explain the hierarchy of platform, product domains, shared capabilities and role-specific application surfaces.
- Explained the 8D World Model as shared architecture, not a fifth product.
- Added explicit Observed, Modelled, Inferred and Predicted distinctions.
- Reworked the header into Platform, Technology and Company navigation groups, with separate Contact and Access Platform actions.
- Reworked the footer to show product links and the distinct operations and support channels.
- Kept the contact page email-led; no form is presented as working because no verified public enquiry endpoint was found.
- Added a scoped public-site stylesheet using warm neutral surfaces, graphite typography and a restrained orange accent. It is scoped under \`.sonalit-public.site-redesign\` and does not target authenticated application routes.
- Updated page metadata, prerender registration and robots allow-list for \`/technology\`.
- Added a public-site Playwright test and updated the homepage assertion in the existing login regression test.
- Added \`public-site-claim-register.md\` to record source evidence, uncertainty and public wording restrictions.

## Public routes

The following original public routes remain:
- \`/\`
- \`/fleet-management\`
- \`/convoy-management\`
- \`/container-delivery\`
- \`/security-operations\`
- \`/about\`
- \`/contact\`
- \`/login\`

The new technical explainer route is \`/technology\`. It is registered in the router, SEO page registry, prerender script, sitemap generation and robots allow-list.

## Functionality preserved

- \`/login\` route and login component were not modified.
- Existing protected application routes and their authentication checks were not modified.
- Existing contact destinations were preserved: \`ops@sonalit.io\`, \`support@sonalit.com\` and \`/login\`.
- Static HTML prerendering remains in place; new public content is added to its route/component registry.
- The shared site header uses ordinary anchors and native disclosure elements, preserving useful navigation without requiring custom menu JavaScript.

## Verification limits

This work was authored on an isolated feature branch. The current execution environment did not provide a local repository checkout or a browser runtime, and outbound GitHub access from the local container was unavailable. Consequently, no local install, TypeScript build, lint run, Playwright run, browser screenshot, Lighthouse report, real-device responsive inspection or production session test is claimed here.

Those checks must be run against the committed branch in the repository's supported CI or authorised preview environment before merge. No production deployment is part of this change.

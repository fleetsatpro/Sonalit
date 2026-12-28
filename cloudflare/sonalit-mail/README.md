# Sonalit Mail (staging)

## Visual direction — Signal Room

Sonalit Mail is presented as a private communications instrument rather than a
generic webmail dashboard. The command rail, transmission stream and message
record share a restrained graphite / machined-silver / ember-orange system.
The navigation, central reader and Android splash use the original Sonalit
chrome S artwork, embedded from the optimized source asset
`apps/sonalit-mail-app/assets/sonalit-emblem.webp.b64`.

Motion is tied to the visual identity: orbital tracking around the emblem,
a travelling signal line, unread signal pulses, deliberate message arrival
and a scanning light pass. The app honours `prefers-reduced-motion` and
avoids continuous layout movement.


A small, private webmail interface for Sonalit's existing Resend Inboxes.

## Staging architecture

- Cloudflare Worker: `sonalit-mail-staging`
- Staging origin: `https://sonalit-mail-staging.griffinonyari.workers.dev`
- Cloudflare Access: OTP sign-in restricted to the account's approved email.
- Resend Inbox API: operations and support mailboxes.
- No MX, SPF, DKIM, DMARC, Email Routing, or application sender DNS changes.
- No messages are copied to D1/R2; the UI fetches thread data live from Resend.

## Android companion

The separate Capacitor shell lives in `apps/sonalit-mail-app` with package ID
`io.sonalit.mail`. It opens the same Access-protected Worker origin in a native
Android WebView. The shell contains no Resend credential; mailbox authorization
remains enforced by Cloudflare Access and by the Worker.

The CI workflow `.github/workflows/build-sonalit-mail-apk.yml` builds the APK,
validates its package ID and extracts version, minimum SDK and SHA-256 metadata.
A release tagged `sonalit-mail-vN` is then discovered by the app-specific
catalogue on the Sonalit download hub. The hub must remain on its guarded
production release path; do not deploy this feature branch directly to the
Worker serving `get.sonalit.com`.

## License

This module is licensed under the MIT License in this directory.

## Configure the Resend API key

The Worker needs a **Full access** Resend API key because Resend's Inbox thread-list and message-detail APIs require Full access. This credential grants broad access to the Resend team, not just these two inboxes. Create a dedicated key for this Worker, keep it server-side, and never send it through chat, source control, Vite variables, browser storage or the UI.

In Cloudflare Dashboard:
1. Workers & Pages → `sonalit-mail-staging` → Settings → Variables and Secrets.
2. Add a secret named `RESEND_API_KEY`.
3. Paste the Full access key created specifically for this integration.
4. Save and redeploy if the dashboard prompts you.

Do not put the API key in source code, Vite variables, browser storage, GitHub, or the user interface.

## Deployment

From the repository root, deploy the staging Worker with `npx wrangler deploy --config cloudflare/sonalit-mail/wrangler.jsonc`. Before deploying to a new account, set `RESEND_API_KEY` with `npx wrangler secret put RESEND_API_KEY --config cloudflare/sonalit-mail/wrangler.jsonc` or add it in the Cloudflare dashboard.

## Visual identity

Sonalit Mail uses the chrome S/orbital route identity with an integrated envelope terminal.
The web header and empty reader state use a dedicated animated SVG mark: metal-light sweep,
dashed orbital travel, orange route pulse, signal-node breathing and envelope-line reveal.
The Android fallback splash and generated launcher icon share the same emblem. All page
animations have a reduced-motion override and avoid continuous layout-heavy transitions.

## Capabilities in this staging build

- Switch between Operations and Support mailboxes from the desktop workspace or compact mobile mailbox rail.
- A mobile-first aurora/glass interface with restrained motion, animated signal accents and reduced-motion support.
- Inbox, Sent, Archive, Spam and Trash folders.
- Unread filtering and local search over the currently loaded page.
- Read full thread messages.
- Reply to a selected message in-thread.
- Compose a new message through a draft then send flow.
- Mark read, archive or move a thread to spam.

Email HTML is rendered in a sandboxed iframe with a restrictive CSP. The app does not download remote images or run scripts inside message HTML.

## Security notes

The Worker verifies the Cloudflare Access JWT signature, audience, issuer, expiry and approved email before returning the app or any API response. API routes accept only fixed inbox aliases (not arbitrary Resend inbox IDs), and browser requests are same-origin only.

## Limits / follow-ups

- This is a staging application, not a conventional IMAP/POP mailbox.
- The Android package opens the staging Worker hostname; access still requires an approved Cloudflare Access identity. The APK release is not considered published until the CI workflow creates its tagged release asset.
- Resend's free plan has shared monthly and daily email quotas and retention limits; verify the account plan before depending on it for business-critical correspondence.
- Attachment download/compose upload and advanced inbox labels are not included in this first staging pass.
- The root domain MX records and existing Cloudflare Email Routing destinations remain as-is.
- Do not attach `mail.sonalit.com` or merge to main until end-to-end QA and a separate promotion approval.

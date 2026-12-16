/**
 * Keep the authenticated preview SPA able to reach its branch-scoped API.
 *
 * Production deliberately remains restricted to api.sonalit.com. A preview
 * may use a Vercel branch alias for its isolated API, so allow that exact
 * HTTPS origin in the built HTML CSP for this deployment only.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export function allowPreviewApiOrigin(outputDir = join(process.cwd(), 'apps/web/dist')) {
  if (
    process.env.VERCEL_ENV !== 'preview' ||
    process.env.SONALIT_PREVIEW_CSP_ENABLE !== 'true'
  ) {
    console.log('[preview-csp] skipped: preview CSP injection is not enabled for this build');
    return;
  }

  const configuredApi = process.env.VITE_API_BASE_URL;
  if (!configuredApi) {
    throw new Error('[preview-csp] VITE_API_BASE_URL is required for preview builds; refusing production API fallback');
  }

  let apiUrl;
  try {
    apiUrl = new URL(configuredApi);
  } catch {
    throw new Error('[preview-csp] VITE_API_BASE_URL must be an absolute HTTPS URL');
  }

  if (
    apiUrl.protocol !== 'https:' ||
    !apiUrl.hostname.endsWith('-onyari-s-projects.vercel.app') ||
    !apiUrl.hostname.startsWith('sonalit-api-recovery-') ||
    apiUrl.username ||
    apiUrl.password ||
    apiUrl.search ||
    apiUrl.hash ||
    !['/api/v1', '/api/v1/'].includes(apiUrl.pathname)
  ) {
    throw new Error(
      '[preview-csp] refusing to widen CSP: expected the HTTPS Sonalit API preview alias at /api/v1',
    );
  }

  const apiOrigin = apiUrl.origin;
  for (const filename of ['index.html', 'app-shell.html']) {
    const filePath = join(outputDir, filename);
    const html = readFileSync(filePath, 'utf8');
    const tag = html.match(
      /<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]*)"[^>]*>/i,
    );

    if (!tag) {
      throw new Error('[preview-csp] CSP meta tag missing from ' + filename);
    }

    let foundConnectSrc = false;
    const updatedPolicy = tag[1].replace(
      /(^|;\s*)connect-src\s+([^;]*)/i,
      (_match, separator, sources) => {
        foundConnectSrc = true;
        const allowedSources = sources.trim().split(/\s+/);
        if (!allowedSources.includes(apiOrigin)) allowedSources.push(apiOrigin);
        return separator + 'connect-src ' + allowedSources.join(' ');
      },
    );

    if (!foundConnectSrc) {
      throw new Error('[preview-csp] connect-src directive missing from ' + filename);
    }

    if (updatedPolicy !== tag[1]) {
      const updatedTag = tag[0].replace(tag[1], updatedPolicy);
      writeFileSync(filePath, html.replace(tag[0], updatedTag), 'utf8');
      console.log('[preview-csp] allowed ' + apiOrigin + ' in ' + filename);
    } else {
      console.log('[preview-csp] ' + apiOrigin + ' already allowed in ' + filename);
    }
  }
}

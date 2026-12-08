"use strict";

const { parseApkReleaseMetadata } = require("./apkReleaseMetadata");

const RELEASE_CACHE_MS = 600_000;
const MIN_REFRESH_INTERVAL_MS = 900_000;
const FAILURE_COOLDOWN_MS = 60_000;
const APPS = [
  {
    id: "sonalit",
    filterKey: "operations",
    name: "Sonalit",
    shortName: "Sonalit",
    category: "OPERATIONS",
    audience: "Operations & management",
    description: "Your main Sonalit workspace for fleet coordination, dispatch, monitoring and operational decisions.",
    capabilities: ["Fleet operations", "Dispatch & oversight", "Live operational workspace"],
    packageName: "io.sonalit.app",
    tagPrefix: "sonalit-v",
    assetNames: ["sonalit.apk"],
    downloadPath: null,
    icon: "command",
    accent: "blue",
    minimumSdkFallback: 24,
    minimumAndroidFallback: "Android 7.0+",
    order: 1
  },
  {
    id: "field",
    filterKey: "field",
    name: "Sonalit Field",
    shortName: "Field",
    category: "YARD & PORT",
    audience: "Yard & port teams",
    description: "A focused mobile workflow for container e-lock clamping, arrivals, unclamping and delivery updates.",
    capabilities: ["Clamp e-locks", "Live transit view", "Record delivery"],
    packageName: "io.sonalit.field",
    tagPrefix: "sonalit-field-v",
    assetNames: ["sonalit-field.apk"],
    downloadPath: null,
    icon: "container",
    accent: "mint",
    minimumSdkFallback: 24,
    minimumAndroidFallback: "Android 7.0+",
    order: 2
  },
  {
    id: "handover",
    filterKey: "handover",
    name: "Sonalit Handover",
    shortName: "Handover",
    category: "SECURE HANDOVER",
    audience: "Handover officers",
    description: "Review convoys awaiting handover, complete signed truck or convoy handovers, and submit the required form.",
    capabilities: ["Review pending handovers", "Truck-by-truck or convoy sign-off", "Submit signed forms"],
    packageName: "io.sonalit.handover",
    tagPrefix: "sonalit-handover-v",
    assetNames: ["sonalit-handover.apk"],
    downloadPath: null,
    icon: "file-check",
    accent: "amber",
    minimumSdkFallback: 24,
    minimumAndroidFallback: "Android 7.0+",
    order: 3
  },
  {
    id: "guardian",
    filterKey: "safety",
    name: "Sonalit Guardian",
    shortName: "Guardian",
    category: "FIELD SAFETY",
    audience: "Field officers",
    description: "The native Guardian companion for device enrolment, location and field-safety operations.",
    capabilities: ["Device enrolment", "Field location", "Guardian safety workflows"],
    packageName: "io.sonalit.guardian",
    tagPrefix: "guardian-v",
    assetNames: ["app-release.apk", "app-debug.apk"],
    // The hub uses the exact Guardian release asset selected with its metadata,
    // avoiding a stable redirect/R2 object that may lag the published release.
    downloadPath: null,
    icon: "shield-check",
    accent: "violet",
    minimumSdkFallback: 29,
    minimumAndroidFallback: "Android 10+",
    order: 4
  }
];

// Verified snapshot from the public GitHub release API. Used only when the API
// is temporarily unavailable or rate-limited. Catalog responses identify this
// snapshot as stale, but the exact published release URLs and APK checksums are
// preserved so existing downloads remain usable without inventing new builds.
const VERIFIED_RELEASE_FALLBACK_AS_OF = "2026-10-24T23:55:42Z";
const VERIFIED_RELEASE_FALLBACK = [
  {
    tag_name: "sonalit-v706",
    name: "Sonalit v706",
    body: `Sonalit operator app — auto-built from commit 62e54ee9dfe83b0e3b0adc5535e7de39b447b654.

**Android app version:** 1.0.706 (version code 706).
**Package ID:** io.sonalit.app.
**Minimum Android API:** 24+.
**SHA-256:** 606136a1f72091a5fc1b96d04131c0b0a90d256925f3f423292f52d811a81080.

<!-- SONALIT_APK_METADATA {"version_name":"1.0.706","version_code":706,"package_name":"io.sonalit.app","min_sdk":24,"sha256":"606136a1f72091a5fc1b96d04131c0b0a90d256925f3f423292f52d811a81080"} -->`,
    draft: false,
    prerelease: false,
    published_at: "2026-10-24T23:52:38Z",
    created_at: "2026-10-24T23:50:35Z",
    assets: [{
      name: "sonalit.apk",
      size: 9665506,
      browser_download_url: "https://github.com/fleetsatpro/Sonalit/releases/download/sonalit-v706/sonalit.apk",
      url: "https://api.github.com/repos/fleetsatpro/Sonalit/releases/assets/673617060"
    }]
  },
  {
    tag_name: "sonalit-field-v623",
    name: "Sonalit Field v623",
    body: `Sonalit Field APK — Yard & Port teams — auto-built from commit 62e54ee9dfe83b0e3b0adc5535e7de39b447b654.

**Android app version:** 1.0.623 (version code 623).
**Package ID:** io.sonalit.field.
**Minimum Android API:** 24+.
**SHA-256:** aed604d31d8d0fca7bf7780b7b76c33c3fd2ea97dcd84341895b9521f1ef43e2.

<!-- SONALIT_APK_METADATA {"version_name":"1.0.623","version_code":623,"package_name":"io.sonalit.field","min_sdk":24,"sha256":"aed604d31d8d0fca7bf7780b7b76c33c3fd2ea97dcd84341895b9521f1ef43e2"} -->`,
    draft: false,
    prerelease: false,
    published_at: "2026-10-24T23:53:15Z",
    created_at: "2026-10-24T23:50:35Z",
    assets: [{
      name: "sonalit-field.apk",
      size: 9672735,
      browser_download_url: "https://github.com/fleetsatpro/Sonalit/releases/download/sonalit-field-v623/sonalit-field.apk",
      url: "https://api.github.com/repos/fleetsatpro/Sonalit/releases/assets/673618374"
    }]
  },
  {
    tag_name: "sonalit-handover-v616",
    name: "Sonalit Handover v616",
    body: `Sonalit Handover APK — Handover Officers — auto-built from commit 62e54ee9dfe83b0e3b0adc5535e7de39b447b654.

**Android app version:** 1.0.616 (version code 616).
**Package ID:** io.sonalit.handover.
**Minimum Android API:** 24+.
**SHA-256:** 4f27b8522d057fdc4b253bf3678972511e6eedc7c1256be8a6e0436cb67b9994.

<!-- SONALIT_APK_METADATA {"version_name":"1.0.616","version_code":616,"package_name":"io.sonalit.handover","min_sdk":24,"sha256":"4f27b8522d057fdc4b253bf3678972511e6eedc7c1256be8a6e0436cb67b9994"} -->`,
    draft: false,
    prerelease: false,
    published_at: "2026-10-24T23:53:02Z",
    created_at: "2026-10-24T23:50:35Z",
    assets: [{
      name: "sonalit-handover.apk",
      size: 3188916,
      browser_download_url: "https://github.com/fleetsatpro/Sonalit/releases/download/sonalit-handover-v616/sonalit-handover.apk",
      url: "https://api.github.com/repos/fleetsatpro/Sonalit/releases/assets/673617902"
    }]
  },
  {
    tag_name: "guardian-v1018",
    name: "Sonalit Guardian 4.7.0 (release 1018)",
    body: `Sonalit Guardian APK — auto-built from commit 62e54ee9dfe83b0e3b0adc5535e7de39b447b654.

**Android app version:** 4.7.0 (version code 13).
**Package ID:** io.sonalit.guardian.
**Minimum Android API:** 29+.
**SHA-256:** 896aebbb30650722a7e0db22b3cbf00fe3147e1d891c20603b5891a70783d50e.

<!-- SONALIT_APK_METADATA {"version_name":"4.7.0","version_code":13,"package_name":"io.sonalit.guardian","min_sdk":29,"sha256":"896aebbb30650722a7e0db22b3cbf00fe3147e1d891c20603b5891a70783d50e"} -->`,
    draft: false,
    prerelease: false,
    published_at: "2026-10-24T23:55:42Z",
    created_at: "2026-10-24T23:50:35Z",
    assets: [{
      name: "app-release.apk",
      size: 6851777,
      browser_download_url: "https://github.com/fleetsatpro/Sonalit/releases/download/guardian-v1018/app-release.apk",
      url: "https://api.github.com/repos/fleetsatpro/Sonalit/releases/assets/673622551"
    }]
  }
];


let _releasesCache = null;
let _releasesCacheAt = 0;
let _inFlight = null;
let _lastFetchAttemptAt = 0;
let _lastFetchError = null;
let _releasesCacheSource = null;

function getAppDefinitions() {
  return APPS.map(({ tagPrefix, assetNames, downloadPath, minimumSdkFallback, minimumAndroidFallback, ...publicFields }) => ({
    ...publicFields,
    minimumAndroid: minimumAndroidFallback,
    minimumSdk: minimumSdkFallback,
    status: "unverified",
    statusLabel: "Checking release",
    releaseId: null,
    releaseName: null,
    appVersion: null,
    versionCode: null,
    publishedAt: null,
    sizeBytes: null,
    sizeLabel: null,
    packageId: publicFields.packageName,
    downloadUrl: null,
    releaseNotes: null,
    sha256: null
  }));
}

function formatSize(size) {
  const bytes = Number(size);
  if (!Number.isFinite(bytes) || bytes <= 0) return null;
  if (bytes < 1024 * 1024) return Math.round(bytes / 1024) + " KB";
  return (bytes >= 100 * 1024 * 1024 ? Math.round(bytes / (1024 * 1024)) : (bytes / (1024 * 1024)).toFixed(1)) + " MB";
}

async function fetchReleases(forceRefresh = false) {
  const now = Date.now();
  // Cloudflare gives each request its own async context. A module-global
  // in-flight Promise can outlive its creating request and cannot safely be
  // awaited by a later request. Keep single-flight coalescing for Node runtimes,
  // but let each Cloudflare request own and await its GitHub fetch.
  const shareInFlight = process.env.SONALIT_QUEUE_PROVIDER !== "cloudflare";
  if (shareInFlight && _inFlight) return _inFlight;

  // Apply failure cooldowns even when a stale snapshot exists and its normal TTL
  // has expired; otherwise each request would retry a failing upstream API.
  if (_lastFetchError && now - _lastFetchAttemptAt < FAILURE_COOLDOWN_MS) {
    if (_releasesCache) return _releasesCache;
    throw new Error("Release catalogue refresh is temporarily rate-limited after a previous failure");
  }

  if (_releasesCache) {
    const age = now - _releasesCacheAt;
    if (!forceRefresh && age < RELEASE_CACHE_MS) return _releasesCache;

    // A public refresh parameter must not let every visitor bypass the shared
    // GitHub API budget. Reuse the current release snapshot until the minimum
    // refresh interval has elapsed, even when the caller explicitly rechecks.
    if (forceRefresh && now - _lastFetchAttemptAt < MIN_REFRESH_INTERVAL_MS) {
      return _releasesCache;
    }
  } else if (_lastFetchError && now - _lastFetchAttemptAt < FAILURE_COOLDOWN_MS) {
    // Avoid hammering GitHub when its API is unavailable and no snapshot exists.
    throw new Error("Release catalogue refresh is temporarily rate-limited after a previous failure");
  }

  _lastFetchAttemptAt = now;
  const request = (async () => {
    const repo = process.env.APK_RELEASE_REPO || "fleetsatpro/Sonalit";
    const headers = {
      "User-Agent": "Sonalit-Download-Catalog",
      "Accept": "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28"
    };
    const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
    if (token) headers.Authorization = "Bearer " + token;
    // Keep the authenticated options immutable after the first request so
    // diagnostics/tests can accurately observe the rejected attempt.
    let requestHeaders = headers;

    // Releases across multiple Sonalit apps share one repository-level list.
    // Continue through additional pages only when an app-specific APK is still
    // missing, up to a bounded limit to avoid unbounded API traffic.
    const collected = [];
    for (let page = 1; page <= 5; page++) {
      const releasesUrl = "https://api.github.com/repos/" + repo + "/releases?per_page=100&page=" + page;
      let response = await fetch(releasesUrl, {
        method: "GET",
        headers: requestHeaders,
        signal: AbortSignal.timeout(12_000)
      });
      // The catalogue is public data. A stale/revoked Railway token must not
      // make the app hub appear empty when the unauthenticated public endpoint
      // is still available. Fall back once on 401 and keep using the public
      // endpoint for subsequent pages in this refresh.
      if (response.status === 401 && requestHeaders.Authorization) {
        requestHeaders = { ...requestHeaders };
        delete requestHeaders.Authorization;
        response = await fetch(releasesUrl, {
          method: "GET",
          headers: requestHeaders,
          signal: AbortSignal.timeout(12_000)
        });
      }
      if (!response.ok) throw new Error("GitHub release catalog returned HTTP " + response.status);
      const data = await response.json();
      if (!Array.isArray(data)) throw new Error("GitHub release catalog had an unexpected shape");
      collected.push(...data);

      const everyAppFound = APPS.every(definition => collected.some(release =>
        release &&
        typeof release.tag_name === "string" &&
        release.tag_name.startsWith(definition.tagPrefix) &&
        release.draft !== true &&
        release.prerelease !== true &&
        Array.isArray(release.assets) &&
        release.assets.some(asset =>
          asset &&
          /\.apk$/i.test(String(asset.name || "")) &&
          Number(asset.size) > 0 &&
          typeof asset.browser_download_url === "string"
        )
      ));
      if (everyAppFound || data.length < 100) break;
    }

    _releasesCache = collected;
    _releasesCacheAt = Date.now();
    _releasesCacheSource = "github-releases";
    _lastFetchError = null;
    return collected;
  })();

  if (shareInFlight) _inFlight = request;
  try {
    return await request;
  } catch (error) {
    _lastFetchError = error;
    // If this Worker isolate has not yet fetched a live snapshot, use only the
    // bundled release records independently verified from GitHub. Mark them
    // stale so the App Hub never presents fallback metadata as a fresh check.
    if (!_releasesCache && VERIFIED_RELEASE_FALLBACK.length) {
      _releasesCache = VERIFIED_RELEASE_FALLBACK;
      _releasesCacheAt = Date.parse(VERIFIED_RELEASE_FALLBACK_AS_OF);
      _releasesCacheSource = "verified-fallback";
    }
    // Serve the last known-good snapshot on transient upstream errors; never
    // replace it with fabricated data or make a burst of retries.
    if (_releasesCache) return _releasesCache;
    throw error;
  } finally {
    if (shareInFlight && _inFlight === request) _inFlight = null;
  }
}
function pickRelease(releases, definition) {
  const candidates = releases.filter(release =>
    release &&
    typeof release.tag_name === "string" &&
    release.tag_name.startsWith(definition.tagPrefix) &&
    release.draft !== true &&
    release.prerelease !== true &&
    Array.isArray(release.assets) &&
    release.assets.some(asset => asset && /\.apk$/i.test(String(asset.name || "")))
  );

  candidates.sort((a, b) => {
    const aTime = Date.parse(a.published_at || a.created_at || "") || 0;
    const bTime = Date.parse(b.published_at || b.created_at || "") || 0;
    return bTime - aTime;
  });
  if (!candidates.length) return null;

  for (const release of candidates) {
    const preferred = definition.assetNames
      .map(name => release.assets.find(asset => asset && asset.name === name))
      .find(Boolean);
    const asset = preferred || release.assets.find(item => item && /\.apk$/i.test(String(item.name || "")));
    if (asset && Number(asset.size) > 0 && typeof asset.browser_download_url === "string") {
      return { release, asset };
    }
  }
  return null;
}

function serializeApp(definition, selected) {
  const { tagPrefix, assetNames, downloadPath, minimumSdkFallback, minimumAndroidFallback, ...publicFields } = definition;
  if (!selected) {
    return {
      ...publicFields,
      minimumAndroid: minimumAndroidFallback,
      minimumSdk: minimumSdkFallback,
      status: "unavailable",
      statusLabel: "No published APK found",
      releaseId: null,
      releaseName: null,
      appVersion: null,
      versionCode: null,
      publishedAt: null,
      sizeBytes: null,
      sizeLabel: null,
      packageId: publicFields.packageName,
      downloadUrl: null,
      releaseNotes: null,
      sha256: null
    };
  }

  const { release, asset } = selected;
  const metadata = parseApkReleaseMetadata(release.body);
  const minimumSdk = metadata.min_sdk || minimumSdkFallback;
  const minimumAndroid = ({
    24: "Android 7.0+",
    25: "Android 7.1+",
    26: "Android 8.0+",
    27: "Android 8.1+",
    28: "Android 9+",
    29: "Android 10+",
    30: "Android 11+",
    31: "Android 12+",
    32: "Android 12L+",
    33: "Android 13+",
    34: "Android 14+",
    35: "Android 15+",
    36: "Android 16+"
  })[minimumSdk] || ("Android API " + minimumSdk + "+");

  return {
    ...publicFields,
    minimumSdk,
    minimumAndroid,
    status: "available",
    statusLabel: metadata.app_version ? "Latest release · verified app version" : "Latest published release",
    releaseId: release.tag_name,
    releaseName: release.name || release.tag_name,
    appVersion: metadata.app_version,
    versionCode: metadata.version_code,
    publishedAt: release.published_at || release.created_at || null,
    sizeBytes: Number(asset.size) || null,
    sizeLabel: formatSize(asset.size) || "Unavailable",
    packageId: metadata.package_name || publicFields.packageName,
    downloadUrl: `/api/v1/guardian/apk/download-app/${publicFields.id}/${encodeURIComponent(release.tag_name)}`,
    releaseNotes: metadata.notes ? metadata.notes.slice(0, 5000) : null,
    sha256: metadata.sha256 || null
  };
}

async function getSonalitApkCatalog({ forceRefresh = false } = {}) {
  const releases = await fetchReleases(forceRefresh);
  const sourceStale = _releasesCacheSource === "verified-fallback" || Date.now() - _releasesCacheAt > RELEASE_CACHE_MS;
  const apps = APPS
    .slice()
    .sort((a, b) => a.order - b.order)
    .map(definition => serializeApp(definition, pickRelease(releases, definition)))
    .map(app => sourceStale && app.status === "available"
      ? { ...app, status: "stale", statusLabel: "Last known release" }
      : app);

  return {
    source: _releasesCacheSource === "verified-fallback" ? "github-releases-fallback" : "github-releases",
    checkedAt: new Date().toISOString(),
    sourceCheckedAt: _releasesCacheAt ? new Date(_releasesCacheAt).toISOString() : null,
    stale: sourceStale,
    apps
  };
}

function createUnverifiedCatalog() {
  return {
    source: "unavailable",
    checkedAt: new Date().toISOString(),
    apps: getAppDefinitions()
  };
}

async function getAppReleaseById(appId, releaseId, { forceRefresh = false } = {}) {
  const definition = APPS.find(app => app.id === appId);
  if (!definition) throw new Error("Unknown Sonalit APK application: " + appId);
  if (typeof releaseId !== "string" || !/^[A-Za-z0-9._-]{1,128}$/.test(releaseId) ||
      !releaseId.startsWith(definition.tagPrefix)) {
    throw new Error("Release ID does not belong to the requested Sonalit app");
  }

  const releases = await fetchReleases(forceRefresh);
  const release = releases.find(item =>
    item &&
    item.tag_name === releaseId &&
    item.tag_name.startsWith(definition.tagPrefix) &&
    item.draft !== true &&
    item.prerelease !== true &&
    Array.isArray(item.assets)
  );
  if (!release) throw new Error("Published release was not found for " + appId);

  const preferred = definition.assetNames
    .map(name => release.assets.find(asset => asset && asset.name === name))
    .find(Boolean);
  const asset = preferred || release.assets.find(item => item && /\.apk$/i.test(String(item.name || "")));
  if (!asset || !(Number(asset.size) > 0) ||
      typeof asset.browser_download_url !== "string" ||
      typeof asset.url !== "string") {
    throw new Error("Release does not contain a downloadable APK asset");
  }

  return {
    release,
    asset,
    definition,
    metadata: parseApkReleaseMetadata(release.body)
  };
}

async function getLatestAppRelease(appId, { forceRefresh = false } = {}) {
  const definition = APPS.find(app => app.id === appId);
  if (!definition) throw new Error("Unknown Sonalit APK application: " + appId);
  const releases = await fetchReleases(forceRefresh);
  const selected = pickRelease(releases, definition);
  if (!selected) throw new Error("No published APK was found for " + appId);
  return {
    ...selected,
    metadata: parseApkReleaseMetadata(selected.release.body),
    definition
  };
}

module.exports = {
  getAppDefinitions,
  getSonalitApkCatalog,
  createUnverifiedCatalog,
  getLatestAppRelease,
  getAppReleaseById,
  fetchReleases,
  formatSize
};

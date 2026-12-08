"use strict";

const originalFetch = global.fetch;
const originalGitHubToken = process.env.GITHUB_TOKEN;
const originalQueueProvider = process.env.SONALIT_QUEUE_PROVIDER;

function makeRelease(tag, name, packageId, versionName, versionCode, minSdk, publishedAt, assetName) {
  const checksum = (versionCode.toString(16).padStart(2, "0")).repeat(32).slice(0, 64);
  const metadata = '<!-- SONALIT_APK_METADATA {"version_name":"' + versionName +
    '","version_code":' + versionCode +
    ',"package_name":"' + packageId +
    '","min_sdk":' + minSdk +
    ',"sha256":"' + checksum + '"} -->';
  return {
    tag_name: tag,
    name,
    body: "Verified build metadata\n\n" + metadata,
    draft: false,
    prerelease: false,
    published_at: publishedAt,
    created_at: publishedAt,
    assets: assetName ? [{
      name: assetName,
      size: 2_097_152,
      browser_download_url: "https://github.com/fleetsatpro/Sonalit/releases/download/" + tag + "/" + assetName,
      url: "https://api.github.com/repos/fleetsatpro/Sonalit/releases/assets/" + versionCode
    }] : []
  };
}

describe("Sonalit app-specific APK release catalogue", () => {
  beforeEach(() => {
    // Reset module-scoped cache so tests are isolated from the refresh cooldown.
    jest.resetModules();
  });

  afterEach(() => {
    global.fetch = originalFetch;
    if (originalGitHubToken === undefined) delete process.env.GITHUB_TOKEN;
    else process.env.GITHUB_TOKEN = originalGitHubToken;
    if (originalQueueProvider === undefined) delete process.env.SONALIT_QUEUE_PROVIDER;
    else process.env.SONALIT_QUEUE_PROVIDER = originalQueueProvider;
    jest.clearAllMocks();
    jest.restoreAllMocks();
  });

  test("selects each app's newest matching tag and its own APK asset", async () => {
    const newerDate = "2026-10-24T20:00:00Z";
    const olderDate = "2026-10-10T20:00:00Z";
    const releases = [
      makeRelease("sonalit-v41", "Sonalit v41", "io.sonalit.app", "1.0.41", 41, 24, newerDate, "sonalit.apk"),
      makeRelease("sonalit-field-v26", "Sonalit Field v26", "io.sonalit.field", "1.0.26", 26, 24, newerDate, "sonalit-field.apk"),
      makeRelease("sonalit-handover-v18", "Sonalit Handover v18", "io.sonalit.handover", "1.0.18", 18, 24, newerDate, "sonalit-handover.apk"),
      makeRelease("guardian-v981", "Sonalit Guardian 4.7.0", "io.sonalit.guardian", "4.7.0", 13, 29, newerDate, "app-debug.apk"),
      makeRelease("sonalit-field-v25", "Sonalit Field v25", "io.sonalit.field", "1.0.25", 25, 24, olderDate, "sonalit-field.apk"),
      makeRelease("sonalit-handover-v17", "Sonalit Handover v17", "io.sonalit.handover", "1.0.17", 17, 24, olderDate, "sonalit-handover.apk")
    ];
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => releases
    });

    const { getSonalitApkCatalog } = require("../src/utils/apkReleaseCatalog");
    const catalog = await getSonalitApkCatalog({ forceRefresh: true });
    const byId = Object.fromEntries(catalog.apps.map(app => [app.id, app]));

    expect(catalog.source).toBe("github-releases");
    expect(catalog.apps).toHaveLength(4);
    expect(byId.sonalit.releaseId).toBe("sonalit-v41");
    expect(byId.sonalit.appVersion).toBe("1.0.41");
    expect(byId.sonalit.packageId).toBe("io.sonalit.app");
    expect(byId.sonalit.downloadUrl).toContain("/api/v1/guardian/apk/download-app/sonalit/sonalit-v41");

    expect(byId.field.releaseId).toBe("sonalit-field-v26");
    expect(byId.field.appVersion).toBe("1.0.26");
    expect(byId.field.packageId).toBe("io.sonalit.field");
    expect(byId.field.downloadUrl).toContain("/api/v1/guardian/apk/download-app/field/sonalit-field-v26");

    expect(byId.handover.releaseId).toBe("sonalit-handover-v18");
    expect(byId.handover.appVersion).toBe("1.0.18");
    expect(byId.handover.packageId).toBe("io.sonalit.handover");
    expect(byId.handover.downloadUrl).toContain("/api/v1/guardian/apk/download-app/handover/sonalit-handover-v18");

    expect(byId.guardian.releaseId).toBe("guardian-v981");
    expect(byId.guardian.appVersion).toBe("4.7.0");
    expect(byId.guardian.packageId).toBe("io.sonalit.guardian");
    expect(byId.guardian.downloadUrl).toContain("/api/v1/guardian/apk/download-app/guardian/guardian-v981");
    expect(byId.guardian.sha256).toMatch(/^[a-f0-9]{64}$/);
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  test("falls back to public release metadata when the configured GitHub token is rejected", async () => {
    process.env.GITHUB_TOKEN = "intentionally-invalid-test-token";
    const publishedAt = "2026-10-24T23:50:35Z";
    const releases = [
      makeRelease("sonalit-v706", "Sonalit v706", "io.sonalit.app", "1.0.706", 706, 24, publishedAt, "sonalit.apk"),
      makeRelease("sonalit-field-v623", "Sonalit Field v623", "io.sonalit.field", "1.0.623", 623, 24, publishedAt, "sonalit-field.apk"),
      makeRelease("sonalit-handover-v616", "Sonalit Handover v616", "io.sonalit.handover", "1.0.616", 616, 24, publishedAt, "sonalit-handover.apk"),
      makeRelease("guardian-v1018", "Sonalit Guardian 4.7.0", "io.sonalit.guardian", "4.7.0", 13, 29, publishedAt, "app-release.apk")
    ];
    global.fetch = jest.fn()
      .mockResolvedValueOnce({ ok: false, status: 401 })
      .mockResolvedValueOnce({ ok: true, json: async () => releases });

    const { getSonalitApkCatalog } = require("../src/utils/apkReleaseCatalog");
    const catalog = await getSonalitApkCatalog({ forceRefresh: true });

    expect(catalog.source).toBe("github-releases");
    expect(catalog.apps).toHaveLength(4);
    expect(catalog.apps.every(app => app.status === "available" && app.downloadUrl)).toBe(true);
    expect(global.fetch).toHaveBeenCalledTimes(2);
    expect(global.fetch.mock.calls[0][1].headers.Authorization).toBe("Bearer intentionally-invalid-test-token");
    expect(global.fetch.mock.calls[1][1].headers.Authorization).toBeUndefined();
  });

  test("does not create a download link when an app has no published APK asset", async () => {
    const releases = [
      makeRelease("sonalit-v41", "Sonalit v41", "io.sonalit.app", "1.0.41", 41, 24, "2026-10-24T20:00:00Z", "sonalit.apk"),
      makeRelease("sonalit-field-v26", "Sonalit Field v26", "io.sonalit.field", "1.0.26", 26, 24, "2026-10-24T20:00:00Z", null),
      makeRelease("sonalit-handover-v18", "Sonalit Handover v18", "io.sonalit.handover", "1.0.18", 18, 24, "2026-10-24T20:00:00Z", "sonalit-handover.apk"),
      makeRelease("guardian-v981", "Sonalit Guardian 4.7.0", "io.sonalit.guardian", "4.7.0", 13, 29, "2026-10-24T20:00:00Z", "app-debug.apk")
    ];
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => releases });
    const { getSonalitApkCatalog } = require("../src/utils/apkReleaseCatalog");

    const catalog = await getSonalitApkCatalog({ forceRefresh: true });
    const field = catalog.apps.find(app => app.id === "field");

    expect(field.status).toBe("unavailable");
    expect(field.downloadUrl).toBeNull();
    expect(field.releaseId).toBeNull();
  });

  test("resolves only the exact requested release for the requested app", async () => {
    const releases = [
      makeRelease("sonalit-v41", "Sonalit v41", "io.sonalit.app", "1.0.41", 41, 24, "2026-10-24T20:00:00Z", "sonalit.apk"),
      makeRelease("sonalit-v40", "Sonalit v40", "io.sonalit.app", "1.0.40", 40, 24, "2026-10-10T20:00:00Z", "sonalit.apk"),
      makeRelease("sonalit-field-v26", "Sonalit Field v26", "io.sonalit.field", "1.0.26", 26, 24, "2026-10-24T20:00:00Z", "sonalit-field.apk")
    ];
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => releases });
    const { getAppReleaseById } = require("../src/utils/apkReleaseCatalog");

    const olderExact = await getAppReleaseById("sonalit", "sonalit-v40", { forceRefresh: true });
    expect(olderExact.release.tag_name).toBe("sonalit-v40");
    expect(olderExact.asset.name).toBe("sonalit.apk");

    await expect(getAppReleaseById("field", "sonalit-v40")).rejects.toThrow("Release ID does not belong");
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  test("marks cached versions as last-known when a refresh fails after the cache expires", async () => {
    const releases = [
      makeRelease("sonalit-v41", "Sonalit v41", "io.sonalit.app", "1.0.41", 41, 24, "2026-10-24T20:00:00Z", "sonalit.apk"),
      makeRelease("sonalit-field-v26", "Sonalit Field v26", "io.sonalit.field", "1.0.26", 26, 24, "2026-10-24T20:00:00Z", "sonalit-field.apk"),
      makeRelease("sonalit-handover-v18", "Sonalit Handover v18", "io.sonalit.handover", "1.0.18", 18, 24, "2026-10-24T20:00:00Z", "sonalit-handover.apk"),
      makeRelease("guardian-v981", "Sonalit Guardian 4.7.0", "io.sonalit.guardian", "4.7.0", 13, 29, "2026-10-24T20:00:00Z", "app-debug.apk")
    ];
    let fakeNow = Date.now();
    jest.spyOn(Date, "now").mockImplementation(() => fakeNow);
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => releases });
    const { getSonalitApkCatalog } = require("../src/utils/apkReleaseCatalog");

    const fresh = await getSonalitApkCatalog({ forceRefresh: true });
    expect(fresh.stale).toBe(false);

    fakeNow += 601_000;
    global.fetch = jest.fn().mockRejectedValue(new Error("temporary GitHub outage"));
    const stale = await getSonalitApkCatalog();

    expect(stale.stale).toBe(true);
    expect(stale.apps.find(app => app.id === "field").status).toBe("stale");
    expect(stale.apps.find(app => app.id === "field").releaseId).toBe("sonalit-field-v26");
    expect(stale.apps.find(app => app.id === "field").downloadUrl).toContain("/download-app/field/sonalit-field-v26");
  });

  test("serves the verified stale snapshot and cools down repeated GitHub failures", async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error("temporary GitHub outage"));
    const { getSonalitApkCatalog } = require("../src/utils/apkReleaseCatalog");

    const first = await getSonalitApkCatalog({ forceRefresh: true });
    const second = await getSonalitApkCatalog({ forceRefresh: true });

    expect(first.source).toBe("github-releases-fallback");
    expect(first.stale).toBe(true);
    expect(first.apps).toHaveLength(4);
    expect(first.apps.every(app => app.status === "stale" && app.downloadUrl)).toBe(true);
    expect(second.source).toBe(first.source);
    expect(second.stale).toBe(true);
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  test("coalesces repeated public forced refreshes within the minimum interval", async () => {
    const releases = [
      makeRelease("sonalit-v41", "Sonalit v41", "io.sonalit.app", "1.0.41", 41, 24, "2026-10-24T20:00:00Z", "sonalit.apk"),
      makeRelease("sonalit-field-v26", "Sonalit Field v26", "io.sonalit.field", "1.0.26", 26, 24, "2026-10-24T20:00:00Z", "sonalit-field.apk"),
      makeRelease("sonalit-handover-v18", "Sonalit Handover v18", "io.sonalit.handover", "1.0.18", 18, 24, "2026-10-24T20:00:00Z", "sonalit-handover.apk"),
      makeRelease("guardian-v981", "Sonalit Guardian 4.7.0", "io.sonalit.guardian", "4.7.0", 13, 29, "2026-10-24T20:00:00Z", "app-debug.apk")
    ];
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => releases });
    const { getSonalitApkCatalog } = require("../src/utils/apkReleaseCatalog");

    await getSonalitApkCatalog({ forceRefresh: true });
    await getSonalitApkCatalog({ forceRefresh: true });

    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  test("does not share an in-flight release Promise across Cloudflare request contexts", async () => {
    process.env.SONALIT_QUEUE_PROVIDER = "cloudflare";
    const publishedAt = "2026-10-24T23:50:35Z";
    const releases = [
      makeRelease("sonalit-v706", "Sonalit v706", "io.sonalit.app", "1.0.706", 706, 24, publishedAt, "sonalit.apk"),
      makeRelease("sonalit-field-v623", "Sonalit Field v623", "io.sonalit.field", "1.0.623", 623, 24, publishedAt, "sonalit-field.apk"),
      makeRelease("sonalit-handover-v616", "Sonalit Handover v616", "io.sonalit.handover", "1.0.616", 616, 24, publishedAt, "sonalit-handover.apk"),
      makeRelease("guardian-v1018", "Sonalit Guardian 4.7.0", "io.sonalit.guardian", "4.7.0", 13, 29, publishedAt, "app-release.apk")
    ];

    let finishFirstRequest;
    const firstResponse = new Promise(resolve => { finishFirstRequest = resolve; });
    global.fetch = jest.fn()
      .mockImplementationOnce(() => firstResponse)
      .mockResolvedValueOnce({ ok: true, json: async () => releases });

    const { getSonalitApkCatalog } = require("../src/utils/apkReleaseCatalog");

    // Request A starts its fetch but remains pending, as can happen when a
    // Worker request context is retired. Request B must not await A's Promise.
    const firstRequest = getSonalitApkCatalog({ forceRefresh: true });
    await Promise.resolve();
    expect(global.fetch).toHaveBeenCalledTimes(1);

    const secondCatalog = await getSonalitApkCatalog({ forceRefresh: true });
    expect(global.fetch).toHaveBeenCalledTimes(2);
    expect(secondCatalog.source).toBe("github-releases");
    expect(secondCatalog.apps.every(app => app.status === "available" && app.downloadUrl)).toBe(true);

    finishFirstRequest({ ok: true, json: async () => releases });
    const firstCatalog = await firstRequest;
    expect(firstCatalog.source).toBe("github-releases");
    expect(firstCatalog.apps).toHaveLength(4);
  });

  test("uses the verified last-known release snapshot when GitHub rate-limits the Worker", async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 403 });

    const { getSonalitApkCatalog, getAppReleaseById } = require("../src/utils/apkReleaseCatalog");
    const catalog = await getSonalitApkCatalog({ forceRefresh: true });
    const guardianRelease = await getAppReleaseById("guardian", "guardian-v1018");

    expect(catalog.source).toBe("github-releases-fallback");
    expect(catalog.stale).toBe(true);
    expect(catalog.sourceCheckedAt).toBe("2026-10-24T23:55:42.000Z");
    expect(catalog.apps).toHaveLength(4);
    expect(catalog.apps.every(app => app.status === "stale" && app.downloadUrl)).toBe(true);
    expect(catalog.apps.find(app => app.id === "sonalit").sha256).toBe("606136a1f72091a5fc1b96d04131c0b0a90d256925f3f423292f52d811a81080");
    expect(guardianRelease.release.tag_name).toBe("guardian-v1018");
    expect(guardianRelease.asset.name).toBe("app-release.apk");
    expect(guardianRelease.asset.browser_download_url).toBe("https://github.com/fleetsatpro/Sonalit/releases/download/guardian-v1018/app-release.apk");
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  test("unverified catalog has no fabricated version or download links", () => {
    const { createUnverifiedCatalog } = require("../src/utils/apkReleaseCatalog");
    const catalog = createUnverifiedCatalog();

    expect(catalog.source).toBe("unavailable");
    expect(catalog.apps).toHaveLength(4);
    for (const app of catalog.apps) {
      expect(app.status).toBe("unverified");
      expect(app.releaseId).toBeNull();
      expect(app.appVersion).toBeNull();
      expect(app.downloadUrl).toBeNull();
    }
  });
});

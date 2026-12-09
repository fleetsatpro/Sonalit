'use strict';

const { isApkDownloadHost, normalizeHost } = require('../src/utils/apkDownloadHost');

describe('Sonalit APK download host allowlist', () => {
  test('allows the primary and legacy download hosts', () => {
    expect(isApkDownloadHost('get.sonalit.com')).toBe(true);
    expect(isApkDownloadHost('downloads.sonalit.com')).toBe(true);
  });

  test('allows an explicitly configured custom host', () => {
    expect(isApkDownloadHost('releases.example.com', 'releases.example.com')).toBe(true);
    expect(isApkDownloadHost('releases.example.com:443', 'releases.example.com')).toBe(true);
  });

  test('does not allow arbitrary get.* hosts or the API root', () => {
    expect(isApkDownloadHost('get.attacker.example')).toBe(false);
    expect(isApkDownloadHost('api.sonalit.com')).toBe(false);
    expect(isApkDownloadHost('sonalit.com')).toBe(false);
  });

  test('normalizes host casing, ports, and trailing dots', () => {
    expect(normalizeHost('GET.SONALIT.COM:443')).toBe('get.sonalit.com');
    expect(isApkDownloadHost('DOWNLOADS.SONALIT.COM.:443')).toBe(true);
  });
});

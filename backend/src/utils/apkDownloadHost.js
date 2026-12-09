'use strict';

function normalizeHost(value) {
  return String(value || '').toLowerCase().trim().split(':')[0].replace(/\.$/, '');
}

function isApkDownloadHost(host, configuredHost = process.env.APK_DOWNLOAD_HOST || 'get.sonalit.com') {
  const allowed = new Set([
    'get.sonalit.com',
    'downloads.sonalit.com',
    normalizeHost(configuredHost)
  ].filter(Boolean));
  return allowed.has(normalizeHost(host));
}

module.exports = { isApkDownloadHost, normalizeHost };

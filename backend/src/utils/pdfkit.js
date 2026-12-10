// Runtime-selected PDFKit adapter recovered from production Worker v240.
'use strict';
const isCloudflareRuntime = process.env.CLOUDFLARE_WORKERS === 'true'
  || process.env.RUNTIME_PROVIDER === 'cloudflare-workers'
  || process.env.SONALIT_RUNTIME_PROVIDER === 'cloudflare-workers';
module.exports = isCloudflareRuntime
  ? require('pdfkit/js/pdfkit.standalone.js')
  : require('pdfkit');

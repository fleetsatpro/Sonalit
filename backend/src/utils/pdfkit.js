'use strict';

// PDFKit's Node build loads standard-font AFM files through __dirname and
// fs.readFileSync. Cloudflare's bundled Worker runtime cannot resolve those
// package-relative files. The published Browserify bundle has the same
// PDFDocument API and inlines those font metrics through the brfs transform.
const isCloudflareRuntime = process.env.CLOUDFLARE_WORKERS === 'true'
  || process.env.RUNTIME_PROVIDER === 'cloudflare-workers'
  || process.env.SONALIT_RUNTIME_PROVIDER === 'cloudflare-workers';

module.exports = isCloudflareRuntime
  ? require('pdfkit/js/pdfkit.standalone.js')
  : require('pdfkit');

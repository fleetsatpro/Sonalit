"use strict";
function unsupportedSharp() {
  throw new Error("Sharp image transformations are not available in the Cloudflare runtime; use the image-processing service");
}
module.exports = unsupportedSharp;
module.exports.default = unsupportedSharp;

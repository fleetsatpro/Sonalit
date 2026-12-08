"use strict";
class UnsupportedRedis {
  constructor() {
    throw new Error("Redis is disabled in the Cloudflare runtime; use Cloudflare Queues");
  }
}
module.exports = UnsupportedRedis;
module.exports.default = UnsupportedRedis;

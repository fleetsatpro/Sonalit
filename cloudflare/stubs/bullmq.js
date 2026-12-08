"use strict";
class UnsupportedBullMQ {
  constructor() {
    throw new Error("BullMQ is not available in the Cloudflare runtime; use the configured Cloudflare Queues adapter");
  }
}
module.exports = {
  Queue: UnsupportedBullMQ,
  Worker: UnsupportedBullMQ,
  QueueEvents: UnsupportedBullMQ,
  QueueScheduler: UnsupportedBullMQ,
  FlowProducer: UnsupportedBullMQ,
};

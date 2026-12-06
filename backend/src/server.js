// Emergency Vercel Express entrypoint for the Sonalit API.
// This serverless deployment intentionally runs without Redis workers, cron jobs,
// or the Railway runtime lease. Railway continues to use src/app.js directly.
process.env.GENERATE_OPENAPI = "1";
process.env.SONALIT_STANDBY = "true";
process.env.DISABLE_REDIS = "true";

require("express");
const { app } = require("./app");
const { createQueues } = require("./config/queue");

if (process.env.VERCEL === "1") createQueues();

module.exports = app;

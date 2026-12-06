// Temporary serverless Express entrypoint for Sonalit API failover.
// The API runs statelessly here: no Redis queues, cron jobs, or Railway runtime lease.
process.env.GENERATE_OPENAPI = "1";
process.env.SONALIT_STANDBY = "true";
process.env.DISABLE_REDIS = "true";

require("./backend/node_modules/express");
const { app } = require("./backend/src/app");

module.exports = app;

// Vercel catch-all for Sonalit API paths. Vercel reserves /api/* for functions,
// so forward those requests into the same Express application used by /health.
process.env.GENERATE_OPENAPI = '1';
process.env.SONALIT_STANDBY = 'true';
process.env.DISABLE_REDIS = 'true';

require('express');
const { app } = require('../../backend/src/app');

module.exports = (req, res) => {
  const requestPath = req.url || '/';
  if (requestPath !== '/api' && !requestPath.startsWith('/api/')) {
    req.url = `/api${requestPath.startsWith('/') ? requestPath : `/${requestPath}`}`;
  }
  return app(req, res);
};

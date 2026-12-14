const winston = require('winston');

const { combine, timestamp, printf, colorize, errors } = winston.format;

function serializeMessage(message) {
  if (typeof message === 'string') return message;
  if (message instanceof Error) return message.stack || message.message;
  try { return JSON.stringify(message); } catch { return String(message); }
}

const logFormat = printf(({ level, message, timestamp: ts, stack }) => {
  return `${ts} [${level}]: ${stack || serializeMessage(message)}`;
});

// Cloudflare Workers have no writable application filesystem. The Worker
// bootstrap sets SONALIT_RUNTIME_PLATFORM before dynamically importing the API
// and diagnostic preloads. Keep stdout/stderr logging there and retain the
// existing rotating-to-disk transports for conventional Node deployments.
const isCloudflareWorker = process.env.SONALIT_RUNTIME_PLATFORM === 'cloudflare'
  || process.env.CLOUDFLARE_WORKERS === 'true'
  || process.env.RUNTIME_PROVIDER === 'cloudflare-workers';

const transports = [
  new winston.transports.Console({
    format: combine(
      ...(isCloudflareWorker ? [] : [colorize()]),
      timestamp({ format: 'HH:mm:ss' }),
      logFormat
    ),
  }),
];

if (!isCloudflareWorker) {
  transports.push(
    new winston.transports.File({
      filename: 'logs/error.log',
      level: 'error',
      maxsize: 5 * 1024 * 1024,
      maxFiles: 5,
    }),
    new winston.transports.File({
      filename: 'logs/combined.log',
      maxsize: 10 * 1024 * 1024,
      maxFiles: 5,
    })
  );
}

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: combine(
    timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    errors({ stack: true }),
    logFormat
  ),
  transports,
});

module.exports = logger;

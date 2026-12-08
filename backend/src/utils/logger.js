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

const isCloudflareRuntime = process.env.CLOUDFLARE_WORKERS === 'true'
  || process.env.RUNTIME_PROVIDER === 'cloudflare-workers'
  || process.env.SONALIT_RUNTIME_PROVIDER === 'cloudflare-workers';

const transports = [
  new winston.transports.Console({
    format: combine(colorize(), timestamp({ format: 'HH:mm:ss' }), logFormat),
  }),
];

// Cloudflare Workers have no writable application filesystem. Keep logs on the
// platform console there; retain rotating file logs on conventional Node hosts.
if (!isCloudflareRuntime) {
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

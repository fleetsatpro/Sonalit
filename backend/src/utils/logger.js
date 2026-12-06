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

const transports = [
  new winston.transports.Console({
    format: combine(colorize(), timestamp({ format: 'HH:mm:ss' }), logFormat),
  }),
];

// Vercel's function filesystem is ephemeral/read-only. Keep logs on stdout/stderr there.
if (process.env.VERCEL !== '1') {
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

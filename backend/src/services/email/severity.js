'use strict';

// The fleet alerts domain supports medium severity, while the transactional
// email ledger intentionally uses a smaller delivery-priority vocabulary.
// Preserve the original alert severity in the rendered template and normalize
// only the email ledger field at this boundary.
function normalizeEmailLedgerSeverity(value) {
  const severity = String(value == null ? 'normal' : value).trim().toLowerCase();
  switch (severity) {
    case 'critical': return 'critical';
    case 'high': return 'high';
    case 'low': return 'low';
    case 'medium':
    case 'moderate':
    case 'normal':
    default: return 'normal';
  }
}

module.exports = { normalizeEmailLedgerSeverity };

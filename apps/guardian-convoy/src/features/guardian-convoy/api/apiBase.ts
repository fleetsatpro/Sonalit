const configuredApiOrigin = String(import.meta.env.VITE_API_BASE || '').trim().replace(/\/+$/, '');
const API_ORIGIN = configuredApiOrigin || 'https://sonalit-api-container-staging.griffinonyari.workers.dev';

export const BASE = `${API_ORIGIN}/api/v1/guardian/convoy`;

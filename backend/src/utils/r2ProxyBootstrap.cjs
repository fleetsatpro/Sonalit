'use strict';

// Cloudflare R2 compatibility layer. Existing AWS SDK call sites keep their
// S3 command interfaces; the Worker owns the actual R2 bindings and auth.
const { Readable } = require('stream');
const s3Module = require('@aws-sdk/client-s3');
const presigner = require('@aws-sdk/s3-request-presigner');

const nativeSend = s3Module.S3Client.prototype.send;
const nativeGetSignedUrl = presigner.getSignedUrl;

function bucketAlias(bucket) {
  if (!bucket) return null;
  if (bucket === 'sonalit-sjm-private-evidence' || bucket === process.env.SJM_R2_BUCKET) return 'sjm';
  if (bucket === 'sonalit-convoy-photos' || bucket === process.env.R2_BUCKET) return 'convoy';
  if (bucket === 'sonalit-intelligence-publications' || bucket === process.env.R2_INTELLIGENCE_BUCKET) return 'intelligence';
  return null;
}

function proxyReady() {
  return Boolean(process.env.R2_PROXY_URL && process.env.R2_PROXY_SECRET);
}

function internalUrl(path) {
  return String(process.env.R2_PROXY_URL || '').replace(/\/+$/, '') + path;
}

function authHeaders(extra = {}) {
  return { 'x-sonalit-internal-key': process.env.R2_PROXY_SECRET, ...extra };
}

async function readError(response, operation) {
  const detail = await response.text().catch(() => '');
  const error = new Error(`R2 proxy ${operation} failed: HTTP ${response.status} ${detail.slice(0, 300)}`);
  error.$metadata = { httpStatusCode: response.status };
  if (response.status === 404) error.name = 'NotFound';
  if (response.status === 412) error.name = 'PreconditionFailed';
  throw error;
}

function objectUrl(bucket, key) {
  return internalUrl('/object?bucket=' + encodeURIComponent(bucket) + '&key=' + encodeURIComponent(key || ''));
}

async function proxySend(command, bucket) {
  const input = command.input || {};
  const name = command.constructor?.name || '';
  const key = String(input.Key || '');
  if (!key && name !== 'ListObjectsV2Command') throw new Error('R2 proxy requires an object key');

  if (name === 'PutObjectCommand') {
    const headers = authHeaders({ 'content-type': input.ContentType || 'application/octet-stream' });
    if (input.IfNoneMatch) headers['if-none-match'] = input.IfNoneMatch;
    if (input.ContentDisposition) headers['content-disposition'] = input.ContentDisposition;
    if (input.CacheControl) headers['cache-control'] = input.CacheControl;
    for (const [metadataKey, metadataValue] of Object.entries(input.Metadata || {})) {
      headers['x-amz-meta-' + metadataKey.toLowerCase()] = String(metadataValue);
    }
    const init = { method: 'PUT', headers, body: input.Body ?? new Uint8Array() };
    if (input.Body && (typeof input.Body.pipe === 'function' || typeof input.Body.getReader === 'function')) init.duplex = 'half';
    const response = await fetch(objectUrl(bucket, key), init);
    if (!response.ok) await readError(response, 'PutObject');
    return { ETag: response.headers.get('etag') || undefined };
  }

  if (name === 'HeadObjectCommand') {
    const response = await fetch(objectUrl(bucket, key), { method: 'HEAD', headers: authHeaders() });
    if (!response.ok) await readError(response, 'HeadObject');
    const metadata = {};
    for (const [header, value] of response.headers.entries()) {
      if (header.startsWith('x-amz-meta-')) metadata[header.slice(11)] = value;
    }
    return {
      ContentLength: Number(response.headers.get('content-length') || 0),
      ContentType: response.headers.get('content-type') || undefined,
      ContentDisposition: response.headers.get('content-disposition') || undefined,
      ETag: response.headers.get('etag') || undefined,
      LastModified: response.headers.get('last-modified') ? new Date(response.headers.get('last-modified')) : undefined,
      Metadata: metadata,
    };
  }

  if (name === 'GetObjectCommand') {
    const response = await fetch(objectUrl(bucket, key), { headers: authHeaders() });
    if (!response.ok) await readError(response, 'GetObject');
    const body = response.body ? Readable.fromWeb(response.body) : null;
    if (body) {
      body.transformToByteArray = async () => {
        const chunks = [];
        for await (const chunk of body) chunks.push(Buffer.from(chunk));
        return Buffer.concat(chunks);
      };
      body.transformToString = async (encoding = 'utf8') => (await body.transformToByteArray()).toString(encoding);
    }
    const metadata = {};
    for (const [header, value] of response.headers.entries()) {
      if (header.startsWith('x-amz-meta-')) metadata[header.slice(11)] = value;
    }
    return {
      Body: body,
      ContentLength: Number(response.headers.get('content-length') || 0),
      ContentType: response.headers.get('content-type') || undefined,
      ContentDisposition: response.headers.get('content-disposition') || undefined,
      ETag: response.headers.get('etag') || undefined,
      LastModified: response.headers.get('last-modified') ? new Date(response.headers.get('last-modified')) : undefined,
      Metadata: metadata,
    };
  }

  if (name === 'DeleteObjectCommand') {
    const response = await fetch(objectUrl(bucket, key), { method: 'DELETE', headers: authHeaders() });
    if (!response.ok) await readError(response, 'DeleteObject');
    return {};
  }

  if (name === 'ListObjectsV2Command') {
    const query = new URLSearchParams({ bucket, prefix: input.Prefix || '', maxKeys: String(input.MaxKeys || 1000) });
    if (input.ContinuationToken) query.set('continuationToken', input.ContinuationToken);
    const response = await fetch(internalUrl('/list?' + query.toString()), { headers: authHeaders() });
    if (!response.ok) await readError(response, 'ListObjectsV2');
    return response.json();
  }

  throw new Error('R2 proxy does not yet support S3 command ' + name);
}

s3Module.S3Client.prototype.send = function sonalitR2ProxySend(command, options) {
  const bucket = bucketAlias(command?.input?.Bucket);
  if (!bucket || !proxyReady()) return nativeSend.call(this, command, options);
  return proxySend(command, bucket);
};

presigner.getSignedUrl = async function sonalitR2ProxySignedUrl(client, command, options = {}) {
  const bucket = bucketAlias(command?.input?.Bucket);
  if (!bucket || !proxyReady()) return nativeGetSignedUrl(client, command, options);
  const input = command.input || {};
  const name = command.constructor?.name || '';
  const isUpload = name === 'PutObjectCommand';
  const isDownload = name === 'GetObjectCommand';
  if (!isUpload && !isDownload) throw new Error('R2 proxy cannot presign S3 command ' + name);

  const response = await fetch(internalUrl(isUpload ? '/presign-upload' : '/presign-download'), {
    method: 'POST',
    headers: authHeaders({ 'content-type': 'application/json' }),
    body: JSON.stringify({
      bucket,
      key: input.Key,
      mimeType: input.ContentType || input.ResponseContentType || '',
      fileName: input.ResponseContentDisposition || 'evidence',
      metadata: input.Metadata || {},
      ifNoneMatch: input.IfNoneMatch === '*',
      ttlSeconds: Number(options.expiresIn || (isUpload ? 300 : 120)),
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) await readError(response, isUpload ? 'PresignUpload' : 'PresignDownload');
  const capability = await response.json();
  return capability.url;
};

module.exports = { bucketAlias, proxyReady };

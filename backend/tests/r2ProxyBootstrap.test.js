const { S3Client, PutObjectCommand, HeadObjectCommand, GetObjectCommand, DeleteObjectCommand, ListObjectsV2Command } = require('@aws-sdk/client-s3');
const presigner = require('@aws-sdk/s3-request-presigner');

const { bucketAlias, proxyReady } = require('../src/utils/r2ProxyBootstrap.cjs');

describe('Cloudflare R2 proxy bootstrap', () => {
  const originalFetch = global.fetch;
  const originalEnv = {
    R2_PROXY_URL: process.env.R2_PROXY_URL,
    R2_PROXY_SECRET: process.env.R2_PROXY_SECRET,
    R2_BUCKET: process.env.R2_BUCKET,
    SJM_R2_BUCKET: process.env.SJM_R2_BUCKET,
    R2_INTELLIGENCE_BUCKET: process.env.R2_INTELLIGENCE_BUCKET,
  };

  beforeEach(() => {
    process.env.R2_PROXY_URL = 'https://api.sonalit.com/__internal/r2';
    process.env.R2_PROXY_SECRET = 'test-internal-key';
    process.env.R2_BUCKET = 'tenant-convoy-bucket';
    process.env.SJM_R2_BUCKET = 'tenant-sjm-bucket';
    process.env.R2_INTELLIGENCE_BUCKET = 'tenant-intel-bucket';
  });

  afterEach(() => {
    global.fetch = originalFetch;
    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  test('maps only the three supported buckets and uses explicit environment aliases', () => {
    expect(bucketAlias('sonalit-sjm-private-evidence')).toBe('sjm');
    expect(bucketAlias('tenant-sjm-bucket')).toBe('sjm');
    expect(bucketAlias('sonalit-convoy-photos')).toBe('convoy');
    expect(bucketAlias('tenant-convoy-bucket')).toBe('convoy');
    expect(bucketAlias('sonalit-intelligence-publications')).toBe('intelligence');
    expect(bucketAlias('tenant-intel-bucket')).toBe('intelligence');
    expect(bucketAlias('unregistered-bucket')).toBeNull();
  });

  test('requires both the proxy URL and secret before routing operations', () => {
    expect(proxyReady()).toBe(true);
    delete process.env.R2_PROXY_SECRET;
    expect(proxyReady()).toBe(false);
    delete process.env.R2_PROXY_URL;
    expect(proxyReady()).toBe(false);
  });

  test('forwards object uploads with content conditions and metadata', async () => {
    global.fetch = jest.fn().mockResolvedValue(new Response('', { status: 200, headers: { etag: '"sha-1"' } }));
    const client = new S3Client({ region: 'auto', credentials: { accessKeyId: 'test', secretAccessKey: 'test' } });
    const result = await client.send(new PutObjectCommand({
      Bucket: 'sonalit-convoy-photos',
      Key: 'convoy-1/photo.jpg',
      Body: Buffer.from('image'),
      ContentType: 'image/jpeg',
      IfNoneMatch: '*',
      CacheControl: 'private, max-age=60',
      Metadata: { EvidenceId: 'evidence-1' },
    }));

    expect(result.ETag).toBe('"sha-1"');
    const [url, init] = global.fetch.mock.calls[0];
    expect(url).toBe('https://api.sonalit.com/__internal/r2/object?bucket=convoy&key=convoy-1%2Fphoto.jpg');
    expect(init.method).toBe('PUT');
    expect(init.headers['x-sonalit-internal-key']).toBe('test-internal-key');
    expect(init.headers['if-none-match']).toBe('*');
    expect(init.headers['x-amz-meta-evidenceid']).toBe('evidence-1');
  });

  test('returns object metadata and readable stream bodies', async () => {
    global.fetch = jest.fn()
      .mockResolvedValueOnce(new Response(null, { status: 200, headers: {
        'content-length': '5',
        'content-type': 'text/plain',
        'etag': '"object-tag"',
        'x-amz-meta-evidenceid': 'evidence-2',
      } }))
      .mockResolvedValueOnce(new Response('hello', { status: 200, headers: { 'content-type': 'text/plain' } }));
    const client = new S3Client({ region: 'auto', credentials: { accessKeyId: 'test', secretAccessKey: 'test' } });

    const head = await client.send(new HeadObjectCommand({ Bucket: 'sonalit-sjm-private-evidence', Key: 'journey/evidence.txt' }));
    expect(head.ContentLength).toBe(5);
    expect(head.ContentType).toBe('text/plain');
    expect(head.Metadata.evidenceid).toBe('evidence-2');

    const get = await client.send(new GetObjectCommand({ Bucket: 'sonalit-sjm-private-evidence', Key: 'journey/evidence.txt' }));
    await expect(get.Body.transformToString()).resolves.toBe('hello');
  });

  test('supports delete and paginated list operations', async () => {
    global.fetch = jest.fn()
      .mockResolvedValueOnce(new Response('', { status: 200 }))
      .mockResolvedValueOnce(Response.json({ Contents: [{ Key: 'photo.jpg' }], IsTruncated: false }));
    const client = new S3Client({ region: 'auto', credentials: { accessKeyId: 'test', secretAccessKey: 'test' } });

    await expect(client.send(new DeleteObjectCommand({ Bucket: 'sonalit-convoy-photos', Key: 'photo.jpg' }))).resolves.toEqual({});
    await expect(client.send(new ListObjectsV2Command({ Bucket: 'sonalit-intelligence-publications', Prefix: 'daily/', MaxKeys: 50 })))
      .resolves.toMatchObject({ Contents: [{ Key: 'photo.jpg' }], IsTruncated: false });
    expect(global.fetch.mock.calls[1][0]).toContain('/list?bucket=intelligence&prefix=daily%2F&maxKeys=50');
  });

  test('preserves 404 and 412 semantics from the internal object service', async () => {
    const client = new S3Client({ region: 'auto', credentials: { accessKeyId: 'test', secretAccessKey: 'test' } });
    global.fetch = jest.fn().mockResolvedValue(new Response('missing', { status: 404 }));
    await expect(client.send(new GetObjectCommand({ Bucket: 'sonalit-convoy-photos', Key: 'missing.jpg' })))
      .rejects.toMatchObject({ name: 'NotFound', $metadata: { httpStatusCode: 404 } });

    global.fetch = jest.fn().mockResolvedValue(new Response('precondition', { status: 412 }));
    await expect(client.send(new PutObjectCommand({ Bucket: 'sonalit-convoy-photos', Key: 'duplicate.jpg', Body: 'image', IfNoneMatch: '*' })))
      .rejects.toMatchObject({ name: 'PreconditionFailed', $metadata: { httpStatusCode: 412 } });
  });

  test('forwards upload and download signing requests with bounded TTLs', async () => {
    global.fetch = jest.fn()
      .mockResolvedValueOnce(Response.json({ url: 'https://signed.example/upload' }))
      .mockResolvedValueOnce(Response.json({ url: 'https://signed.example/download' }));
    const client = new S3Client({ region: 'auto', credentials: { accessKeyId: 'test', secretAccessKey: 'test' } });

    await expect(presigner.getSignedUrl(client, new PutObjectCommand({
      Bucket: 'sonalit-sjm-private-evidence',
      Key: 'journey/evidence.jpg',
      ContentType: 'image/jpeg',
      IfNoneMatch: '*',
      Metadata: { journeyId: 'journey-1' },
    }), { expiresIn: 180 })).resolves.toBe('https://signed.example/upload');

    await expect(presigner.getSignedUrl(client, new GetObjectCommand({
      Bucket: 'sonalit-intelligence-publications',
      Key: 'daily/report.pdf',
      ResponseContentType: 'application/pdf',
      ResponseContentDisposition: 'attachment; filename=report.pdf',
    }))).resolves.toBe('https://signed.example/download');

    expect(global.fetch).toHaveBeenCalledTimes(2);
    expect(global.fetch.mock.calls[0][0]).toBe('https://api.sonalit.com/__internal/r2/presign-upload');
    const upload = JSON.parse(global.fetch.mock.calls[0][1].body);
    expect(upload).toMatchObject({ bucket: 'sjm', key: 'journey/evidence.jpg', mimeType: 'image/jpeg', ifNoneMatch: true, ttlSeconds: 180 });
    expect(global.fetch.mock.calls[1][0]).toBe('https://api.sonalit.com/__internal/r2/presign-download');
  });
});

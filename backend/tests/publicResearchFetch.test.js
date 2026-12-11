'use strict';

const {
  createPublicResearchFetcher,
  isPublicResearchAddress,
} = require('../src/utils/publicResearchFetch');

const PUBLIC_V4 = [{ address: '93.184.216.34', family: 4 }];
const PUBLIC_V4_ALT = [{ address: '1.1.1.1', family: 4 }];

function response(status, headers = {}, body = '') {
  return { status, headers, body: Buffer.isBuffer(body) ? body : Buffer.from(String(body)) };
}

describe('public intelligence research fetch boundary', () => {
  test.each([
    '127.0.0.1',
    '10.0.0.8',
    '172.16.0.10',
    '192.168.1.2',
    '169.254.169.254',
    '192.0.2.1',
    '192.88.99.1',
    '198.18.0.1',
    '198.51.100.1',
    '203.0.113.1',
    '224.0.0.1',
    '240.0.0.1',
    '::1',
    'fc00::1',
    'fe80::1',
    '2001:db8::1',
  ])('rejects private or reserved IP address %s', address => {
    expect(isPublicResearchAddress(address)).toBe(false);
  });

  test('accepts a representative globally routable IPv4 address', () => {
    expect(isPublicResearchAddress('93.184.216.34')).toBe(true);
  });

  test('blocks local IP targets before starting any request', async () => {
    const requestOnce = jest.fn();
    const fetchPublic = createPublicResearchFetcher({ resolveAddresses: jest.fn(), requestOnce });
    await expect(fetchPublic('https://127.0.0.1/admin')).rejects.toMatchObject({ failureClass: 'invalid_data' });
    await expect(fetchPublic('https://169.254.169.254/system')).rejects.toMatchObject({ failureClass: 'invalid_data' });
    expect(requestOnce).not.toHaveBeenCalled();
  });

  test('rejects non-HTTPS, URL credentials, and nonstandard ports', async () => {
    const requestOnce = jest.fn();
    const fetchPublic = createPublicResearchFetcher({ resolveAddresses: jest.fn(), requestOnce });
    await expect(fetchPublic('http://source.test/report')).rejects.toThrow('must use HTTPS');
    await expect(fetchPublic('https://user:pass@source.test/report')).rejects.toThrow('credentials are forbidden');
    await expect(fetchPublic('https://source.test:8443/report')).rejects.toThrow('port is not permitted');
    expect(requestOnce).not.toHaveBeenCalled();
  });

  test('rejects hostname resolution when any answer is private or reserved', async () => {
    const resolveAddresses = jest.fn(async () => [
      { address: '93.184.216.34', family: 4 },
      { address: '10.1.2.3', family: 4 },
    ]);
    const requestOnce = jest.fn();
    const fetchPublic = createPublicResearchFetcher({ resolveAddresses, requestOnce });
    await expect(fetchPublic('https://poisoned-source.test/report')).rejects.toMatchObject({ failureClass: 'invalid_data' });
    expect(resolveAddresses).toHaveBeenCalledWith('poisoned-source.test');
    expect(requestOnce).not.toHaveBeenCalled();
  });

  test('follows public redirects only after independently resolving and validating each host', async () => {
    const resolveAddresses = jest.fn(async host => host === 'publisher.test' ? PUBLIC_V4 : PUBLIC_V4_ALT);
    const requestOnce = jest.fn(async url => {
      if (url.hostname === 'publisher.test') {
        return response(302, { location: 'https://cdn.test/security/report' });
      }
      return response(200, { 'content-type': 'text/html; charset=utf-8' }, '<article>Verified article body</article>');
    });
    const fetchPublic = createPublicResearchFetcher({ resolveAddresses, requestOnce });
    const result = await fetchPublic('https://publisher.test/redirect');
    expect(result.ok).toBe(true);
    expect(result.url).toBe('https://cdn.test/security/report');
    expect(await result.text()).toContain('Verified article body');
    expect(resolveAddresses.mock.calls.map(call => call[0])).toEqual(['publisher.test', 'cdn.test']);
    expect(requestOnce).toHaveBeenNthCalledWith(2, expect.any(URL), PUBLIC_V4_ALT, expect.objectContaining({ maxBytes: 2 * 1024 * 1024 }));
  });

  test('rejects a redirect to a private IP without requesting the redirected target', async () => {
    const requestOnce = jest.fn(async () => response(302, { location: 'https://127.0.0.1/private' }));
    const fetchPublic = createPublicResearchFetcher({ resolveAddresses: jest.fn(async () => PUBLIC_V4), requestOnce });
    await expect(fetchPublic('https://publisher.test/redirect')).rejects.toMatchObject({ failureClass: 'invalid_data' });
    expect(requestOnce).toHaveBeenCalledTimes(1);
  });

  test('fails closed when an upstream response exceeds the configured body limit', async () => {
    const requestOnce = jest.fn(async () => response(200, { 'content-type': 'text/html' }, Buffer.alloc(11, 65)));
    const fetchPublic = createPublicResearchFetcher({ resolveAddresses: jest.fn(async () => PUBLIC_V4), requestOnce });
    await expect(fetchPublic('https://publisher.test/large', { maxBytes: 10 })).rejects.toThrow('exceeds the byte limit');
  });

  test('exposes the exact response bytes for binary consumers', async () => {
    const bytes = Buffer.from('bounded-binary-fixture');
    const requestOnce = jest.fn(async () => response(200, { 'content-type': 'application/octet-stream' }, bytes));
    const fetchPublic = createPublicResearchFetcher({ resolveAddresses: jest.fn(async () => PUBLIC_V4), requestOnce });
    const result = await fetchPublic('https://publisher.test/asset', { maxBytes: bytes.length });
    expect(Buffer.from(await result.arrayBuffer())).toEqual(bytes);
  });

  test('supports guarded JSON parsing required by the GDELT collector', async () => {
    const requestOnce = jest.fn(async () => response(200, { 'content-type': 'application/json' }, '{"articles":[{"title":"Route disruption"}]}'));
    const fetchPublic = createPublicResearchFetcher({ resolveAddresses: jest.fn(async () => PUBLIC_V4), requestOnce });
    const result = await fetchPublic('https://api.gdeltproject.org/api/v2/doc/doc');
    await expect(result.json()).resolves.toEqual({ articles: [{ title: 'Route disruption' }] });
  });

  test('enforces a bounded redirect count', async () => {
    const requestOnce = jest.fn(async url => response(302, { location: 'https://publisher.test/next?path=' + encodeURIComponent(url.pathname) }));
    const fetchPublic = createPublicResearchFetcher({ resolveAddresses: jest.fn(async () => PUBLIC_V4), requestOnce });
    await expect(fetchPublic('https://publisher.test/start')).rejects.toThrow('redirect limit exceeded');
    expect(requestOnce).toHaveBeenCalledTimes(4);
  });
});


describe('Cloudflare Worker public research transport', () => {
  const PUBLIC_V6 = [{ address: '2606:4700:4700::1111', family: 6 }];

  test('uses native fetch with manual redirects after validating each public hostname', async () => {
    const resolveAddresses = jest.fn(async host => host === 'publisher.test' ? PUBLIC_V4 : PUBLIC_V4_ALT);
    const fetchImpl = jest.fn()
      .mockResolvedValueOnce(new Response(null, {
        status: 302,
        headers: { location: 'https://cdn.test/research/feed.xml' }
      }))
      .mockResolvedValueOnce(new Response('<rss><channel><item><title>Verified</title></item></channel></rss>', {
        status: 200,
        headers: { 'content-type': 'application/rss+xml' }
      }));
    const requestOnce = jest.fn();
    const fetchPublic = createPublicResearchFetcher({
      resolveAddresses,
      requestOnce,
      fetchImpl,
      useWorkerFetch: () => true
    });

    const result = await fetchPublic('https://publisher.test/feed.xml');

    expect(result.ok).toBe(true);
    expect(await result.text()).toContain('<title>Verified</title>');
    expect(resolveAddresses.mock.calls.map(call => call[0])).toEqual(['publisher.test', 'cdn.test']);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(fetchImpl.mock.calls.every(call => call[1].redirect === 'manual')).toBe(true);
    expect(fetchImpl.mock.calls.every(call => call[1].signal instanceof AbortSignal)).toBe(true);
    expect(requestOnce).not.toHaveBeenCalled();
  });

  test('blocks redirects to private or reserved targets before the second fetch', async () => {
    const fetchImpl = jest.fn().mockResolvedValueOnce(new Response(null, {
      status: 302,
      headers: { location: 'https://127.0.0.1/private' }
    }));
    const fetchPublic = createPublicResearchFetcher({
      resolveAddresses: jest.fn(async () => PUBLIC_V4),
      fetchImpl,
      useWorkerFetch: () => true
    });

    await expect(fetchPublic('https://publisher.test/redirect'))
      .rejects.toMatchObject({ failureClass: 'invalid_data' });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  test('blocks a hostname if any DNS answer is private before native fetch', async () => {
    const fetchImpl = jest.fn();
    const resolveAddresses = jest.fn(async () => [
      ...PUBLIC_V4,
      { address: '10.10.1.2', family: 4 }
    ]);
    const fetchPublic = createPublicResearchFetcher({
      resolveAddresses,
      fetchImpl,
      useWorkerFetch: () => true
    });

    await expect(fetchPublic('https://mixed-address.test/feed'))
      .rejects.toMatchObject({ failureClass: 'invalid_data' });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  test('enforces the decoded response byte limit while streaming', async () => {
    const fetchImpl = jest.fn().mockResolvedValueOnce(new Response(
      new ReadableStream({
        start(controller) {
          controller.enqueue(new TextEncoder().encode('123456'));
          controller.enqueue(new TextEncoder().encode('78901'));
          controller.close();
        }
      }),
      { status: 200, headers: { 'content-type': 'application/rss+xml' } }
    ));
    const fetchPublic = createPublicResearchFetcher({
      resolveAddresses: jest.fn(async () => PUBLIC_V4),
      fetchImpl,
      useWorkerFetch: () => true
    });

    await expect(fetchPublic('https://publisher.test/large', { maxBytes: 10 }))
      .rejects.toThrow('exceeds the byte limit');
  });

  test('automatically selects Worker fetch for Sonalit Cloudflare runtime markers', async () => {
    const previousWorkers = process.env.CLOUDFLARE_WORKERS;
    const previousPlatform = process.env.SONALIT_RUNTIME_PLATFORM;
    process.env.CLOUDFLARE_WORKERS = 'true';
    process.env.SONALIT_RUNTIME_PLATFORM = 'cloudflare';
    const fetchImpl = jest.fn().mockResolvedValueOnce(new Response('worker-transport', { status: 200 }));
    const requestOnce = jest.fn();
    try {
      const fetchPublic = createPublicResearchFetcher({
        resolveAddresses: jest.fn(async () => PUBLIC_V4),
        requestOnce,
        fetchImpl
      });
      const result = await fetchPublic('https://publisher.test/feed');
      await expect(result.text()).resolves.toBe('worker-transport');
      expect(fetchImpl).toHaveBeenCalledTimes(1);
      expect(requestOnce).not.toHaveBeenCalled();
    } finally {
      if (previousWorkers === undefined) delete process.env.CLOUDFLARE_WORKERS;
      else process.env.CLOUDFLARE_WORKERS = previousWorkers;
      if (previousPlatform === undefined) delete process.env.SONALIT_RUNTIME_PLATFORM;
      else process.env.SONALIT_RUNTIME_PLATFORM = previousPlatform;
    }
  });

  test('accepts a validated globally routable IPv6 answer for Worker fetch', async () => {
    const fetchImpl = jest.fn().mockResolvedValueOnce(new Response('ok', { status: 200 }));
    const fetchPublic = createPublicResearchFetcher({
      resolveAddresses: jest.fn(async () => PUBLIC_V6),
      fetchImpl,
      useWorkerFetch: () => true
    });

    const result = await fetchPublic('https://ipv6-publisher.test/feed');
    await expect(result.text()).resolves.toBe('ok');
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });
});


describe('bounded compressed source responses',()=>{
  const zlib=require('node:zlib');
  const { _decodeExternalResearchBodyForTests: decode }=require('../src/utils/publicResearchFetch');

  test.each([
    ['gzip',zlib.gzipSync],
    ['x-gzip',zlib.gzipSync],
    ['deflate',zlib.deflateSync],
    ['br',zlib.brotliCompressSync],
  ])('decodes %s bodies within the configured byte limit', (encoding,compress)=>{
    const plain=Buffer.from('<rss><channel><item><title>East Africa security update</title></item></channel></rss>');
    expect(decode(compress(plain),encoding,2048)).toEqual(plain);
  });

  test('applies the byte cap to decompressed output, not only the compact wire payload',()=>{
    const expanded=Buffer.alloc(4096,65);
    const compressed=zlib.gzipSync(expanded);
    expect(compressed.length).toBeLessThan(256);
    expect(()=>decode(compressed,'gzip',512)).toThrow('exceeds the byte limit');
  });

  test('rejects corrupt, unsupported and stacked content encodings safely',()=>{
    expect(()=>decode(Buffer.from('not-gzip'),'gzip',1024)).toThrow('could not be decoded');
    expect(()=>decode(Buffer.from('payload'),'compress',1024)).toThrow('Unsupported external research content encoding');
    expect(()=>decode(Buffer.from('payload'),'gzip, br',1024)).toThrow('Unsupported external research content encoding');
  });

  test('keeps the public fetch transport on explicit supported compression formats',()=>{
    const fs=require('node:fs');
    const path=require('node:path');
    const source=fs.readFileSync(path.join(__dirname,'../src/utils/publicResearchFetch.js'),'utf8');
    expect(source).toContain("'Accept-Encoding': 'gzip, deflate, br'");
    expect(source).toContain('decodeExternalResearchBody(Buffer.concat(chunks, bytes), encoding, maxBytes)');
    expect(source).toContain('maxOutputLength:maxBytes');
  });
});

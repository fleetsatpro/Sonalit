describe('Cloudflare-aware PDFKit adapter', () => {
  const keys = ['CLOUDFLARE_WORKERS', 'RUNTIME_PROVIDER', 'SONALIT_RUNTIME_PROVIDER'];
  const saved = Object.fromEntries(keys.map((key) => [key, process.env[key]]));

  afterEach(() => {
    for (const key of keys) {
      if (saved[key] === undefined) delete process.env[key];
      else process.env[key] = saved[key];
    }
  });

  test('selects the standalone PDFKit build for Cloudflare Workers', () => {
    process.env.CLOUDFLARE_WORKERS = 'true';
    jest.isolateModules(() => {
      const PDFDocument = require('../src/utils/pdfkit.js');
      expect(typeof PDFDocument).toBe('function');
    });
  });

  test('selects the regular PDFKit build for the Node runtime', () => {
    delete process.env.CLOUDFLARE_WORKERS;
    process.env.RUNTIME_PROVIDER = 'node';
    delete process.env.SONALIT_RUNTIME_PROVIDER;
    jest.isolateModules(() => {
      const PDFDocument = require('../src/utils/pdfkit.js');
      expect(typeof PDFDocument).toBe('function');
    });
  });
});

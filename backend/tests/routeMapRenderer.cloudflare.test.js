describe('Cloudflare route-map rendering fallback', () => {
  test('skips native Sharp tile compositing and returns the PDF vector-fallback signal', async () => {
    const previous = global.WebSocketPair;
    global.WebSocketPair = class WebSocketPair {};
    try {
      const { renderTileMap } = require('../src/utils/routeMapRenderer');
      const result = await renderTileMap({
        boundsPoints: [
          { lat: -1.2864, lng: 36.8172 },
          { lat: -1.2921, lng: 36.8245 },
        ],
        width: 800,
        height: 500,
        drawOverlay: () => '',
      });
      expect(result).toBeNull();
    } finally {
      if (previous === undefined) delete global.WebSocketPair;
      else global.WebSocketPair = previous;
    }
  });
});

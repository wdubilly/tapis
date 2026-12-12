// Fausses tuiles de relief (format Terrarium) : fetch, createImageBitmap et OffscreenCanvas simulés.
// h(x, y) donne l'altitude du pixel (x, y) de la tuile ; par défaut, ça monte vers le nord (y décroît).
export function encode(h) {
  const d = new Uint8ClampedArray(256 * 256 * 4);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const v = h(x, y) + 32768, i = (y * 256 + x) * 4;
    d[i] = Math.floor(v / 256); d[i + 1] = Math.floor(v) % 256; d[i + 2] = Math.round((v % 1) * 256); d[i + 3] = 255;
  }
  return d;
}
export function fakeTiles(h = (x, y) => 1000 - 2 * y) {
  const urls = [], data = encode(h);
  globalThis.createImageBitmap = async b => b;
  globalThis.OffscreenCanvas = class { getContext() { let b; return {drawImage: x => { b = x; }, getImageData: () => ({data: b})}; } };
  globalThis.fetch = async u => { urls.push(u); return {ok: true, blob: async () => data}; };
  return {urls, data};
}

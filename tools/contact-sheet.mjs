// One labelled sheet of candidate photos (each shown whole, uncropped), for picking by eye.
// usage: node tools/contact-sheet.mjs <out.jpg> <photo> [<photo> ...]
import path from 'node:path';
import sharp from 'sharp';

const [out, ...files] = process.argv.slice(2);
const W = 460;
const H = 320;
const COLS = 3;
const tiles = [];
for (let i = 0; i < files.length; i++) {
  const thumb = await sharp(files[i]).rotate().resize(W, H - 30, { fit: 'contain', background: '#222' }).jpeg().toBuffer();
  const label = Buffer.from(
    `<svg width="${W}" height="30"><rect width="100%" height="100%" fill="#fff"/><text x="8" y="21" font-family="Arial" font-size="18" fill="#000">${i + 1}. ${path.basename(files[i])}</text></svg>`,
  );
  const left = (i % COLS) * W;
  const top = Math.floor(i / COLS) * H;
  tiles.push({ input: label, left, top }, { input: thumb, left, top: top + 30 });
}
await sharp({ create: { width: W * COLS, height: H * Math.ceil(files.length / COLS), channels: 3, background: { r: 0, g: 0, b: 0 } } })
  .composite(tiles)
  .jpeg({ quality: 82 })
  .toFile(out);
console.log('sheet', out, files.length);

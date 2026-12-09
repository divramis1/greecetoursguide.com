// Resize picked photos into public/images. Never upscales. JPEG quality steps down until the size cap is met.
// usage: node tools/make-images.mjs <picks.json>   picks = [{ "src": "<path>", "out": "name.jpg", "w": 1100, "h": 578, "kb": 120, "pos": "centre" }]
import fs from 'node:fs';
import sharp from 'sharp';

for (const p of JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))) {
  const meta = await sharp(p.src).metadata();
  if (meta.width < p.w || meta.height < p.h) throw new Error(`${p.out}: source ${meta.width}x${meta.height} is smaller than ${p.w}x${p.h}`);
  let buf;
  let q = 84;
  for (; q >= 58; q -= 3) {
    const base = p.top === undefined ? sharp(p.src).rotate() : sharp(p.src).extract({ left: 0, top: p.top, width: meta.width, height: Math.round((meta.width * p.h) / p.w) });
    buf = await base.resize(p.w, p.h, { fit: 'cover', position: p.pos || 'centre' }).jpeg({ quality: q, mozjpeg: true, progressive: true }).toBuffer();
    if (buf.length <= p.kb * 1024) break;
  }
  fs.writeFileSync(`public/images/${p.out}`, buf);
  console.log(`${p.out} ${p.w}x${p.h} q${q} ${(buf.length / 1024).toFixed(0)}KB${buf.length > p.kb * 1024 ? ' OVER CAP' : ''}`);
}

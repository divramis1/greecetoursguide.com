// List Wikimedia Commons photos that need no credit (CC0 / public domain), landscape, 1600px+, not from Flickr.
// usage: node tools/commons-cc0.mjs "wat arun" ["phi phi islands" ...]
const UA = 'site-photo-search/1.0';
for (const q of process.argv.slice(2)) {
  console.log('=== ' + q);
  const seen = new Set();
  for (const extra of ['haswbstatement:P275=Q6938433', 'haswbstatement:P6216=Q19652']) {
    const u = `https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=50&gsrsearch=${encodeURIComponent(q + ' filetype:bitmap ' + extra)}&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=2400`;
    const j = await (await fetch(u, { headers: { 'User-Agent': UA } })).json();
    for (const p of Object.values(j.query?.pages || {})) {
      const i = p.imageinfo?.[0];
      if (!i || seen.has(p.title)) continue;
      seen.add(p.title);
      const m = i.extmetadata || {};
      const lic = m.LicenseShortName?.value || '';
      const src = `${m.Credit?.value || ''} ${m.Artist?.value || ''}`;
      if (!/cc0|public domain/i.test(lic) || /flickr|panoramio/i.test(src + p.title) || i.width < 1600 || i.width < i.height * 1.25) continue;
      if (/\.(tif|tiff)$/i.test(p.title) || /\b(18|19)\d\d\b/.test(p.title)) continue;
      console.log(`${i.width}x${i.height} | ${lic} | ${p.title.replace('File:', '').slice(0, 70)} | ${i.thumburl}`);
    }
  }
}

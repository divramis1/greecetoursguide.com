// Search YouTube and check each candidate's WATCH page: playable, not live, embeddable (age-restricted fails).
// usage: node tools/yt-check.mjs "meteora day trip from athens"
const H = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36', 'Accept-Language': 'en-US,en;q=0.9' };
const q = process.argv[2];
const page = await (await fetch(`https://www.youtube.com/results?search_query=${encodeURIComponent(q)}&hl=en`, { headers: H })).text();
const ids = [...new Set([...page.matchAll(/"videoRenderer":\{"videoId":"([\w-]{11})"/g)].map((m) => m[1]))].filter((id) => id !== '8m8ReerO060').slice(0, 8);
for (const id of ids) {
  const h = await (await fetch(`https://www.youtube.com/watch?v=${id}&hl=en`, { headers: H })).text();
  const status = h.match(/"playabilityStatus":\{"status":"(\w+)"/)?.[1] || '?';
  const embed = /"playableInEmbed":true/.test(h);
  const live = /"isLiveContent":true/.test(h);
  const title = h.match(/<title>([^<]*) - YouTube<\/title>/)?.[1] || '';
  const channel = h.match(/"ownerChannelName":"([^"]*)"/)?.[1] || '';
  console.log(`${id} | ${status} embed=${embed} live=${live} | ${channel} | ${title}`);
}

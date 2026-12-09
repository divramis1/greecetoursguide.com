// Parse one GYG activities.frame page into gigs: id, location slug, starting price (EUR), booked-yesterday badge, reviews, title.
const dec = (s) => s.replace(/&amp;/g, '&').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"');
module.exports = function parse(h) {
  const seen = {};
  const got = [];
  for (const seg of h.split('"startingPrice":[0,').slice(1)) {
    const id = (seg.match(/"tourId":\[0,(\d+)\]/) || [])[1];
    if (!id || seen[id]) continue;
    seen[id] = 1;
    const loc = (seg.match(/getyourguide\.com\/([a-z0-9-]+)-l\d+\//) || [])[1] || '';
    const price = parseFloat(seg);
    const b = (seg.match(/"bookedIn24HoursValue"\],"label":\[0,"(\d+)"/) || [])[1];
    got.push({
      id,
      loc,
      price,
      b24: b ? +b : 0,
      rev: +((seg.match(/"reviewCount":\[0,(\d+)/) || [])[1] || 0),
      title: dec((seg.match(/"title":\[0,"((?:[^"\\]|\\.)*)"\]/) || [])[1] || ''),
    });
  }
  return got;
};

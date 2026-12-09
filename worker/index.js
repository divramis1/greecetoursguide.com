// Edge entry for greecetoursguide.com: one canonical host, then static assets.
const CANONICAL_HOST = 'greecetoursguide.com';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const ours = url.hostname === CANONICAL_HOST || url.hostname === `www.${CANONICAL_HOST}`;

    // www and plain http -> https://greecetoursguide.com (301, path and query kept)
    if (ours && (url.hostname !== CANONICAL_HOST || url.protocol !== 'https:')) {
      url.hostname = CANONICAL_HOST;
      url.protocol = 'https:';
      url.port = '';
      return Response.redirect(url.toString(), 301);
    }

    // Search Console verification file: answer 200 on its .html address (assets would redirect it away).
    if (/^\/google[0-9a-f]+\.html$/.test(url.pathname)) {
      url.pathname = url.pathname.slice(0, -'.html'.length);
      return env.ASSETS.fetch(new Request(url, request));
    }

    return env.ASSETS.fetch(request);
  },
};

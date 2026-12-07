const FEED_URL = 'https://feeds.bbci.co.uk/news/world/rss.xml';
const HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'public, max-age=300',
  'X-Content-Type-Options': 'nosniff'
};

function decodeXml(value = '') {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([\da-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/<[^>]*>/g, '')
    .trim();
}

function tag(item, name) {
  const pattern = '<' + name + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + name + '>';
  const match = item.match(new RegExp(pattern, 'i'));
  return match ? decodeXml(match[1]) : '';
}

function json(payload, status = 200, headers = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...HEADERS, ...(status >= 400 ? { 'Cache-Control': 'no-store' } : {}), ...headers }
  });
}

export async function onRequestGet({ request }) {
  const cache = caches.default;
  const forceRefresh = new URL(request.url).searchParams.get('refresh') === '1';
  const cacheKey = new Request(new URL('/api/news?cache=world-headlines-v2', request.url));
  try {
    const cached = await cache.match(cacheKey);
    if (cached) {
      // A forced refresh may only reach the feed once a minute.
      const { updatedAt } = await cached.clone().json();
      if (!forceRefresh || Date.now() - Date.parse(updatedAt) < 60000) return cached;
    }
  } catch (_) {}

  try {
    // A unique upstream URL bypasses Cloudflare's cached RSS response on manual
    // and scheduled refreshes instead of merely bypassing our Worker cache.
    const feedUrl = forceRefresh ? FEED_URL + '?_=' + Date.now() : FEED_URL;
    const upstream = await fetch(feedUrl, {
      headers: { Accept: 'application/rss+xml, application/xml, text/xml' },
      ...(forceRefresh ? {} : { cf: { cacheTtl: 300, cacheEverything: true } })
    });
    if (!upstream.ok) return json({ error: 'World headlines are temporarily unavailable.' }, 502);
    const xml = await upstream.text();
    const items = [...xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)]
      .slice(0, 5)
      .map(([, item]) => ({
        title: tag(item, 'title'),
        url: tag(item, 'link'),
        publishedAt: tag(item, 'pubDate'),
        summary: tag(item, 'description'),
        source: 'BBC News'
      }))
      .filter(item => item.title && /^https:\/\//i.test(item.url));

    if (!items.length) return json({ error: 'No headlines were returned.' }, 502);
    const response = json({ items, updatedAt: new Date().toISOString() });
    try { await cache.put(cacheKey, response.clone()); } catch (_) {}
    return response;
  } catch (_) {
    return json({ error: 'Could not reach the world news feed.' }, 502);
  }
}

export async function onRequest(context) {
  if (context.request.method !== 'GET') {
    return json({ error: 'Method not allowed.' }, 405, { Allow: 'GET' });
  }
  return onRequestGet(context);
}

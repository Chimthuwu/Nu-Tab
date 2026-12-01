const TFNSW_BASE = 'https://api.transport.nsw.gov.au/v1/tp/';
const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'same-origin'
};

function jsonResponse(payload, status = 200, headers = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...JSON_HEADERS, 'Cache-Control': 'no-store', ...headers }
  });
}

function sydneyDateTime(date = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Australia/Sydney',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23'
    }).formatToParts(date).map(part => [part.type, part.value])
  );
  return {
    date: parts.year + parts.month + parts.day,
    time: parts.hour + parts.minute
  };
}

export async function onRequestGet(context) {
  const { request, env, waitUntil } = context;
  const incoming = new URL(request.url);

  if (!env.TFNSW_API_KEY) {
    return jsonResponse({ error: 'Transport service is not configured.' }, 503);
  }

  const action = incoming.searchParams.get('action');
  const params = new URLSearchParams();
  let upstreamPath;
  let ttl;

  if (action === 'stop_finder') {
    const query = (incoming.searchParams.get('name_sf') || '').trim();
    if (query.length < 2 || query.length > 80) {
      return jsonResponse({ error: 'Enter a stop name between 2 and 80 characters.' }, 400);
    }

    upstreamPath = 'stop_finder';
    ttl = 120;
    params.set('outputFormat', 'rapidJSON');
    params.set('type_sf', 'any');
    params.set('name_sf', query);
    params.set('coordOutputFormat', 'EPSG:4326');
    params.set('anyMaxSizeHitList', '12');
    params.set('TfNSWSF', 'true');
  } else if (action === 'departure_mon') {
    const stopId = (incoming.searchParams.get('name_dm') || '').trim();
    if (!/^[A-Za-z0-9:_-]{1,40}$/.test(stopId)) {
      return jsonResponse({ error: 'A valid NSW stop ID is required.' }, 400);
    }

    const now = sydneyDateTime();
    upstreamPath = 'departure_mon';
    ttl = 12;
    params.set('outputFormat', 'rapidJSON');
    params.set('coordOutputFormat', 'EPSG:4326');
    params.set('mode', 'direct');
    params.set('type_dm', 'stop');
    params.set('name_dm', stopId);
    params.set('depArrMacro', 'dep');
    params.set('itdDate', now.date);
    params.set('itdTime', now.time);
    params.set('TfNSWDM', 'true');
    params.set('TfNSWTR', 'true');
  } else {
    return jsonResponse({ error: 'Unsupported transport action.' }, 400);
  }

  const cacheUrl = new URL('/api/transport-cache', incoming.origin);
  cacheUrl.searchParams.set('action', action);
  for (const [key, value] of params) cacheUrl.searchParams.set(key, value);
  const cacheKey = new Request(cacheUrl.toString(), { method: 'GET' });
  const cache = caches.default;

  try {
    const cached = await cache.match(cacheKey);
    if (cached) {
      const headers = new Headers(cached.headers);
      headers.set('X-Transport-Cache', 'HIT');
      return new Response(cached.body, { status: cached.status, headers });
    }
  } catch (_) {
    // A cache miss must never prevent the live API request.
  }

  const upstreamUrl = new URL(upstreamPath, TFNSW_BASE);
  upstreamUrl.search = params.toString();

  try {
    const upstream = await fetch(upstreamUrl, {
      headers: {
        Authorization: 'apikey ' + env.TFNSW_API_KEY,
        Accept: 'application/json'
      }
    });

    if (!upstream.ok) {
      return jsonResponse(
        { error: upstream.status === 429
          ? 'Transport provider rate limit reached.'
          : 'Transport provider request failed.' },
        upstream.status === 429 ? 429 : 502,
        { 'Retry-After': upstream.headers.get('Retry-After') || '30' }
      );
    }

    const payload = await upstream.json();
    const response = jsonResponse(payload, 200, {
      'Cache-Control': 'public, max-age=' + ttl,
      'X-Transport-Cache': 'MISS'
    });

    try {
      waitUntil(cache.put(cacheKey, response.clone()));
    } catch (_) {
      // Caching is an optimisation; return the live result regardless.
    }
    return response;
  } catch (_) {
    return jsonResponse({ error: 'Could not reach the transport provider.' }, 502);
  }
}

export async function onRequest(context) {
  if (context.request.method !== 'GET') {
    return jsonResponse({ error: 'Method not allowed.' }, 405, { Allow: 'GET' });
  }
  return onRequestGet(context);
}

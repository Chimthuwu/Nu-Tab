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

// Best-effort per-IP limit. It is per Worker instance; use a Cloudflare
// rate limiting rule for a hard guarantee.
const hits = new Map();
function rateLimited(request, limit = 60) {
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const entry = hits.get(ip);
  if (!entry || now - entry.start > 60000) { hits.set(ip, { start: now, count: 1 }); return false; }
  return ++entry.count > limit;
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const incoming = new URL(request.url);

  if (rateLimited(request)) {
    return jsonResponse({ error: 'Too many requests. Try again shortly.' }, 429, { 'Retry-After': '60' });
  }

  const action = incoming.searchParams.get('action');

  // Global GTFS/GTFS-Realtime provider. Real-time estimates are only
  // available for agencies that publish TripUpdates; others return schedules.
  if (action === 'global_stop_search' || action === 'global_departures') {
    if (!env.TRANSITLAND_API_KEY) {
      return jsonResponse({ error: 'Global transport is not configured yet. Add the TRANSITLAND_API_KEY Cloudflare secret.' }, 503);
    }
    const base = 'https://transit.land/api/v2/rest/';
    let path, params = new URLSearchParams(), ttl;
    if (action === 'global_stop_search') {
      const query = (incoming.searchParams.get('q') || '').trim();
      if (query.length < 2 || query.length > 100) return jsonResponse({ error: 'Enter a station or stop name (2–100 characters).' }, 400);
      path = 'stops';
      params.set('search', query);
      params.set('limit', '20');
      params.set('include_routes', 'true');
      ttl = 300;
    } else {
      const stopId = (incoming.searchParams.get('stop_id') || '').trim();
      if (!/^\d{1,15}$/.test(stopId)) return jsonResponse({ error: 'A valid global stop ID is required.' }, 400);
      path = 'stops/' + encodeURIComponent(stopId) + '/departures';
      params.set('next', '7200');
      params.set('limit', '40');
      params.set('include_alerts', 'true');
      ttl = 30;
    }
    const upstreamUrl = new URL(path, base);
    upstreamUrl.search = params.toString();
    const cacheUrl = new URL('/api/transport-cache', incoming.origin);
    cacheUrl.searchParams.set('provider', 'transitland');
    cacheUrl.searchParams.set('action', action);
    params.forEach((value, key) => cacheUrl.searchParams.set(key, value));
    const cacheKey = new Request(cacheUrl.toString());
    const cache = caches.default;
    try {
      const cached = await cache.match(cacheKey);
      if (cached) {
        const headers = new Headers(cached.headers);
        headers.set('X-Transport-Cache', 'HIT');
        return new Response(cached.body, { status: cached.status, headers });
      }
    } catch (_) {}
    try {
      const upstream = await fetch(upstreamUrl, { headers: { apikey: env.TRANSITLAND_API_KEY, Accept: 'application/json' } });
      if (!upstream.ok) return jsonResponse({ error: upstream.status === 429 ? 'Global transport rate limit reached.' : 'Global transport provider request failed.' }, upstream.status === 429 ? 429 : 502, { 'Retry-After': upstream.headers.get('Retry-After') || '30' });
      const payload = await upstream.json();
      let normalized = payload;
      if (action === 'global_stop_search') {
        normalized = { locations: (payload.stops || []).map(stop => ({
          id: String(stop.id),
          name: stop.stop_name || stop.stop_code || 'Unnamed stop',
          type: stop.location_type === 1 ? 'Station' : stop.platform_code ? 'Platform ' + stop.platform_code : 'Stop',
          platform: stop.platform_code || stop.stop_code || '',
          parent: stop.parent ? { name: stop.parent.stop_name } : null,
          place: stop.place ? [stop.place.adm1_name, stop.place.adm0_name].filter(Boolean).join(', ') : '',
          timezone: stop.stop_timezone || null
        })) };
      } else {
        const stop = payload.stops?.[0] || {};
        normalized = { stopEvents: (stop.departures || []).map(dep => {
          const event = dep.departure || {};
          const time = event.estimated_utc || event.scheduled_utc || event.estimated_local || event.scheduled_local || null;
          const route = dep.trip?.route || {};
          return {
            departureTimeEstimated: event.estimated_utc || event.estimated_local || null,
            departureTimePlanned: event.scheduled_utc || event.scheduled_local || dep.departure_time || null,
            departureTime: time,
            platform: stop.platform_code || '',
            transportation: {
              destination: { name: dep.stop_headsign || dep.trip?.trip_headsign || route.route_long_name || route.route_short_name || 'Service' },
              number: dep.trip?.trip_short_name || route.route_short_name || ''
            },
            realtime: !!(event.estimated_utc || event.estimated_local),
            routeType: route.route_type_basic ?? route.route_type ?? null
          };
        }), source: 'Transitland', timezone: stop.stop_timezone || null };
      }
      const response = jsonResponse(normalized, 200, { 'Cache-Control': 'public, max-age=' + ttl, 'X-Transport-Provider': 'Transitland' });
      try { context.waitUntil(cache.put(cacheKey, response.clone())); } catch (_) {}
      return response;
    } catch (_) {
      return jsonResponse({ error: 'Could not reach the global transport provider.' }, 502);
    }
  }

  if (!env.TFNSW_API_KEY) {
    return jsonResponse({ error: 'Transport service is not configured.' }, 503);
  }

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
      context.waitUntil(cache.put(cacheKey, response.clone()));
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

const API_BASE = "https://api.transport.nsw.gov.au/v1/tp/";

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...extraHeaders
    }
  });
}

function sydneyDateTime() {
  const parts = new Intl.DateTimeFormat("en-AU", {
    timeZone: "Australia/Sydney",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  }).formatToParts(new Date());
  const value = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return {
    date: value.year + value.month + value.day,
    time: value.hour + value.minute
  };
}

export async function onRequestGet({ request, env, waitUntil }) {
  if (!env.TFNSW_API_KEY) {
    return json({ error: "Transport Monitor is temporarily unavailable. Please try again later." }, 503);
  }

  const incoming = new URL(request.url);
  const type = incoming.searchParams.get("type");
  let endpoint;
  let params;
  let cacheKey;
  let maxAge;

  if (type === "stops") {
    const query = (incoming.searchParams.get("q") || "").trim().replace(/\s+/g, " ");
    if (query.length < 2 || query.length > 80) {
      return json({ error: "Enter a station or stop name between 2 and 80 characters." }, 400);
    }
    endpoint = "stop_finder";
    params = {
      outputFormat: "rapidJSON",
      type_sf: "any",
      name_sf: query,
      coordOutputFormat: "EPSG:4326",
      anyMaxSizeHitList: "12",
      TfNSWSF: "true"
    };
    cacheKey = "stops:" + query.toLocaleLowerCase();
    maxAge = 300;
  } else if (type === "departures") {
    const stopId = (incoming.searchParams.get("stopId") || "").trim();
    if (!/^[A-Za-z0-9_-]{1,40}$/.test(stopId)) {
      return json({ error: "That stop selection is not valid. Please search again." }, 400);
    }
    const local = sydneyDateTime();
    endpoint = "departure_mon";
    params = {
      outputFormat: "rapidJSON",
      coordOutputFormat: "EPSG:4326",
      mode: "direct",
      type_dm: "stop",
      name_dm: stopId,
      depArrMacro: "dep",
      itdDate: local.date,
      itdTime: local.time,
      TfNSWDM: "true",
      TfNSWTR: "true"
    };
    cacheKey = "departures:" + stopId + ":" + local.date + ":" + local.time.slice(0, 3);
    maxAge = 20;
  } else {
    return json({ error: "Unknown Transport Monitor request." }, 400);
  }

  const cache = caches.default;
  const cacheUrl = new URL("/__transport_cache/" + encodeURIComponent(cacheKey), incoming.origin);
  const cacheRequest = new Request(cacheUrl.toString(), { method: "GET" });
  const cached = await cache.match(cacheRequest);
  if (cached) {
    const headers = new Headers(cached.headers);
    headers.set("X-Transport-Cache", "HIT");
    return new Response(cached.body, { status: cached.status, headers });
  }

  const upstream = new URL(endpoint, API_BASE);
  Object.entries(params).forEach(([key, value]) => upstream.searchParams.set(key, value));

  let response;
  try {
    response = await fetch(upstream, {
      headers: {
        Authorization: "apikey " + env.TFNSW_API_KEY,
        Accept: "application/json"
      }
    });
  } catch {
    return json({ error: "Transport for NSW could not be reached. Please try again." }, 502);
  }

  if (!response.ok) {
    const status = response.status === 401 || response.status === 403 ? 502 : response.status;
    return json({
      error: status === 502
        ? "The shared Transport for NSW connection was rejected. Please try again later."
        : "Transport for NSW returned an error. Please try again."
    }, status);
  }

  const headers = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "public, max-age=" + maxAge,
    "X-Content-Type-Options": "nosniff",
    "X-Transport-Cache": "MISS"
  });
  const body = await response.text();
  let parsed;
  try {
    parsed = JSON.parse(body);
  } catch {
    return json({ error: "Transport for NSW returned an unreadable response." }, 502);
  }

  const result = new Response(JSON.stringify(parsed), { status: 200, headers });
  waitUntil(cache.put(cacheRequest, result.clone()));
  return result;
}

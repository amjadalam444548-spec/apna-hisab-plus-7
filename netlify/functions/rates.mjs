/**
 * Netlify Serverless Function mounted at /api/rates
 *
 * Fetches:
 *   https://daily-rate-1.netlify.app/api/rates?city=<City>&key=<RATE_API_KEY>
 *
 * - Reads the secret API key strictly from server-side `process.env.RATE_API_KEY`.
 * - Passes the key as `?key=` in the URL query string (NOT as an HTTP header).
 * - Expects upstream JSON: { city, date, items: [{ slug, name, price, unit }] }.
 * - Logs the real HTTP status and error details to Netlify Logs on any failure or 401
 *   (without ever logging the API key value).
 */
const SOURCE_URL = 'https://daily-rate-1.netlify.app/api/rates';

const ALLOWED_CITIES = [
  'Karachi',
  'Lahore',
  'Islamabad',
  'Rawalpindi',
  'Faisalabad',
  'Multan',
  'Peshawar',
  'Quetta',
];

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
};

function redactSecret(text, secret) {
  if (!text) return '';
  if (!secret) return text;
  return text.split(secret).join('[REDACTED]');
}

function resolveRequestedCity(event) {
  const raw = event?.queryStringParameters?.city;
  if (!raw || typeof raw !== 'string') return 'Lahore';
  const trimmed = raw.trim();
  const match = ALLOWED_CITIES.find((c) => c.toLowerCase() === trimmed.toLowerCase());
  return match || null;
}

export async function handler(event) {
  const apiKey = (process.env.RATE_API_KEY || '').trim();
  if (!apiKey) {
    console.error('[api/rates] Missing process.env.RATE_API_KEY (status 503)');
    return {
      statusCode: 503,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        ok: false,
        status: 503,
        error: 'api_key_missing',
        message: 'RATE_API_KEY is missing in Netlify environment variables (status 503).',
      }),
    };
  }

  const city = resolveRequestedCity(event);
  if (!city) {
    const rawCity = event?.queryStringParameters?.city || '';
    console.error(`[api/rates] Invalid city parameter: "${rawCity}" (status 400)`);
    return {
      statusCode: 400,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        ok: false,
        status: 400,
        error: 'invalid_city',
        message: `Unsupported city "${rawCity}". Allowed cities: ${ALLOWED_CITIES.join(', ')}.`,
      }),
    };
  }

  const upstreamUrl = `${SOURCE_URL}?city=${encodeURIComponent(city)}&key=${encodeURIComponent(apiKey)}`;

  try {
    const res = await fetch(upstreamUrl, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });

    const rawBody = await res.text();
    const safeBody = redactSecret(rawBody, apiKey);

    if (!res.ok) {
      let parsedMessage = safeBody.slice(0, 300);
      try {
        const errJson = JSON.parse(safeBody);
        parsedMessage = String(errJson.message || errJson.error || parsedMessage);
      } catch {
        // keep raw truncated body
      }
      console.error(
        `[api/rates] Upstream request failed | city=${city} | status=${res.status} ${res.statusText} | error=${parsedMessage}`
      );
      return {
        statusCode: res.status,
        headers: JSON_HEADERS,
        body: JSON.stringify({
          ok: false,
          status: res.status,
          city,
          error: res.status === 401 ? 'unauthorized' : 'upstream_error',
          message: `daily-rate-1 returned HTTP ${res.status}: ${parsedMessage}`,
        }),
      };
    }

    let data;
    try {
      data = JSON.parse(rawBody);
    } catch (parseErr) {
      const parseMsg = redactSecret(parseErr instanceof Error ? parseErr.message : String(parseErr), apiKey);
      console.error(`[api/rates] Invalid JSON from upstream | city=${city} | status=${res.status} | error=${parseMsg}`);
      return {
        statusCode: 502,
        headers: JSON_HEADERS,
        body: JSON.stringify({
          ok: false,
          status: 502,
          city,
          error: 'invalid_json',
          message: `daily-rate-1 returned invalid JSON (HTTP ${res.status}): ${parseMsg}`,
        }),
      };
    }

    const items = Array.isArray(data?.items) ? data.items : [];
    return {
      statusCode: 200,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        city: typeof data?.city === 'string' && data.city.trim() ? data.city.trim() : city,
        date: typeof data?.date === 'string' ? data.date : null,
        items,
      }),
    };
  } catch (err) {
    const errMsg = redactSecret(err instanceof Error ? err.message : String(err), apiKey);
    console.error(`[api/rates] Network fetch error | city=${city} | error=${errMsg}`);
    return {
      statusCode: 502,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        ok: false,
        status: 502,
        city,
        error: 'network_error',
        message: `Failed to reach daily-rate-1 (${city}): ${errMsg}`,
      }),
    };
  }
}

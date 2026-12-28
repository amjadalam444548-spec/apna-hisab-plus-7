/**
 * Netlify Serverless Function mounted at /api/rates
 *
 * Reads the secret API key strictly from server-side `process.env.RATE_API_KEY`
 * (never exposed in frontend code) and fetches all three rate feeds concurrently:
 *   - https://daily-rate-1.netlify.app/api/daily?key=...
 *   - https://daily-rate-1.netlify.app/api/weekly?key=...
 *   - https://daily-rate-1.netlify.app/api/monthly?key=...
 * Combines all three into one JSON response for the Rashan Rate tool.
 */
const SOURCE_ORIGIN = 'https://daily-rate-1.netlify.app';

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'public, max-age=300',
};

async function fetchCategory(category, apiKey) {
  const url = `${SOURCE_ORIGIN}/api/${category}?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });
  if (res.status === 401 || res.status === 403) {
    return { status: res.status, unauthorized: true, data: null };
  }
  if (!res.ok) {
    return { status: res.status, unauthorized: false, data: null };
  }
  const data = await res.json();
  return { status: res.status, unauthorized: false, data };
}

export async function handler() {
  const apiKey = (process.env.RATE_API_KEY || '').trim();
  if (!apiKey) {
    return {
      statusCode: 503,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        ok: false,
        error: 'api_key_missing',
        source: SOURCE_ORIGIN,
        message: 'Set RATE_API_KEY in Netlify environment variables to load rates from daily-rate-1.netlify.app.',
      }),
    };
  }

  try {
    const [daily, weekly, monthly] = await Promise.all([
      fetchCategory('daily', apiKey),
      fetchCategory('weekly', apiKey),
      fetchCategory('monthly', apiKey),
    ]);

    if (daily.unauthorized || weekly.unauthorized || monthly.unauthorized) {
      return {
        statusCode: 401,
        headers: JSON_HEADERS,
        body: JSON.stringify({
          ok: false,
          error: 'unauthorized',
          source: SOURCE_ORIGIN,
          message: 'RATE_API_KEY was rejected by daily-rate-1.netlify.app.',
        }),
      };
    }

    return {
      statusCode: 200,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        ok: true,
        source: SOURCE_ORIGIN,
        daily: daily.data,
        weekly: weekly.data,
        monthly: monthly.data,
      }),
    };
  } catch {
    return {
      statusCode: 502,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        ok: false,
        error: 'upstream_error',
        source: SOURCE_ORIGIN,
        message: 'Could not reach daily-rate-1.netlify.app right now.',
      }),
    };
  }
}

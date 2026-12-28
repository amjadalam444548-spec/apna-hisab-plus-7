import { handler } from '../netlify/functions/rates.mjs';

/**
 * Vercel Serverless Function adapter for /api/rates.
 * Reuses the exact same handler from netlify/functions/rates.mjs so
 * GET /api/rates?city=<City> works on both Netlify and Vercel hosting.
 */
export default async function vercelHandler(req, res) {
  const city = Array.isArray(req?.query?.city) ? req.query.city[0] : req?.query?.city;
  const result = await handler({
    queryStringParameters: city ? { city: String(city) } : {},
  });

  if (result?.headers) {
    for (const [key, value] of Object.entries(result.headers)) {
      res.setHeader(key, value);
    }
  }

  res.status(result?.statusCode || 500).send(result?.body ?? '');
}

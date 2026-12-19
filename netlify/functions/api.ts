import {
  createDeck,
  createOutline,
  getHealthStatus,
  mapEngineError,
  refineSlide,
} from '../../lib/presentationEngine.ts';

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

export default async function handler(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const pathname = url.pathname.replace(/\/+$/, '');

  if (pathname.endsWith('/health') && req.method === 'GET') {
    return jsonResponse(200, getHealthStatus());
  }

  if (req.method !== 'POST') {
    return jsonResponse(405, { error: 'Method not allowed. Use POST.' });
  }

  let body: Record<string, unknown> = {};
  try {
    const text = await req.text();
    body = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    return jsonResponse(400, { error: 'Invalid JSON request body.' });
  }

  try {
    if (pathname.endsWith('/presentations/outline')) {
      return jsonResponse(200, await createOutline(body));
    }
    if (pathname.endsWith('/presentations/generate')) {
      return jsonResponse(200, await createDeck(body));
    }
    if (pathname.endsWith('/presentations/refine-slide')) {
      return jsonResponse(200, await refineSlide(body));
    }
    return jsonResponse(404, { error: `API route not found: ${req.method} ${pathname}` });
  } catch (err) {
    const mapped = mapEngineError(err);
    return jsonResponse(mapped.status, { error: mapped.message });
  }
}

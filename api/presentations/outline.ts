import { createOutline, mapEngineError } from '../../lib/presentationEngine.ts';

interface ApiRequest {
  method?: string;
  body?: unknown;
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (body: unknown) => void;
}

function parseBody(raw: unknown): Record<string, unknown> {
  if (typeof raw === 'string') {
    return JSON.parse(raw || '{}') as Record<string, unknown>;
  }
  return (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' });
  }
  try {
    const result = await createOutline(parseBody(req.body));
    return res.status(200).json(result);
  } catch (err) {
    const mapped = mapEngineError(err);
    return res.status(mapped.status).json({ error: mapped.message });
  }
}

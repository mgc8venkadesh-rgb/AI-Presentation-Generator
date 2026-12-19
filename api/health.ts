import { getHealthStatus } from '../lib/presentationEngine.ts';

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (body: unknown) => void;
}

export default function handler(_req: unknown, res: ApiResponse) {
  return res.status(200).json(getHealthStatus());
}

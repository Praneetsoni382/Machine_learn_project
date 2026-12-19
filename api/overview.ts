import { getOverviewPayload } from '../src/shared/datasetService.ts';

interface VercelReq {
  method?: string;
}

interface VercelRes {
  setHeader(name: string, value: string): void;
  status(code: number): VercelRes;
  json(body: unknown): void;
}

export default function handler(req: VercelReq, res: VercelRes) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed.' });
  }
  return res.status(200).json(getOverviewPayload());
}

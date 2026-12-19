import { getPredictionPayload } from '../src/shared/datasetService.ts';
import { validateCustomerInput } from '../src/shared/insuranceModel.ts';

interface VercelReq {
  method?: string;
  body?: unknown;
}

interface VercelRes {
  setHeader(name: string, value: string): void;
  status(code: number): VercelRes;
  json(body: unknown): void;
}

export default function handler(req: VercelReq, res: VercelRes) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  let parsedBody: unknown = req.body;
  if (typeof parsedBody === 'string') {
    try {
      parsedBody = JSON.parse(parsedBody);
    } catch {
      return res.status(400).json({ error: 'Invalid JSON request body.' });
    }
  }

  const validation = validateCustomerInput(parsedBody);
  if (!validation.valid || !validation.data) {
    return res.status(400).json({ error: validation.error });
  }

  return res.status(200).json(getPredictionPayload(validation.data));
}

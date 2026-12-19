import { queryDataset } from '../src/shared/datasetService.ts';

interface VercelReq {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
}

interface VercelRes {
  setHeader(name: string, value: string): void;
  status(code: number): VercelRes;
  json(body: unknown): void;
}

function firstQueryValue(value: string | string[] | undefined): string | undefined {
  if (typeof value === 'string') return value;
  if (Array.isArray(value) && typeof value[0] === 'string') return value[0];
  return undefined;
}

export default function handler(req: VercelReq, res: VercelRes) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  const query = req.query ?? {};
  return res.status(200).json(
    queryDataset({
      search: firstQueryValue(query.search),
      smoker: firstQueryValue(query.smoker),
      sex: firstQueryValue(query.sex),
      region: firstQueryValue(query.region),
      bmiCategory: firstQueryValue(query.bmiCategory),
      sortBy: firstQueryValue(query.sortBy),
      sortDir: firstQueryValue(query.sortDir),
      page: firstQueryValue(query.page),
      pageSize: firstQueryValue(query.pageSize),
    })
  );
}

import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import {
  getOverviewPayload,
  getPredictionPayload,
  queryDataset,
} from './src/shared/datasetService.ts';
import { validateCustomerInput } from './src/shared/insuranceModel.ts';

const PORT = 3000;
const HOST = '0.0.0.0';
const ROOT_DIR = process.cwd();

async function startServer() {
  const app = express();
  app.use(express.json());

  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof SyntaxError && 'body' in err) {
      return res.status(400).json({ error: 'Invalid JSON request body.' });
    }
    return next(err);
  });

  app.get('/api/overview', (_req, res) => {
    res.json(getOverviewPayload());
  });

  app.post('/api/predict', (req, res) => {
    const validation = validateCustomerInput(req.body);
    if (!validation.valid || !validation.data) {
      return res.status(400).json({ error: validation.error });
    }
    return res.json(getPredictionPayload(validation.data));
  });

  app.get('/api/dataset', (req, res) => {
    res.json(
      queryDataset({
        search: typeof req.query.search === 'string' ? req.query.search : undefined,
        smoker: typeof req.query.smoker === 'string' ? req.query.smoker : undefined,
        sex: typeof req.query.sex === 'string' ? req.query.sex : undefined,
        region: typeof req.query.region === 'string' ? req.query.region : undefined,
        bmiCategory:
          typeof req.query.bmiCategory === 'string' ? req.query.bmiCategory : undefined,
        sortBy: typeof req.query.sortBy === 'string' ? req.query.sortBy : undefined,
        sortDir: typeof req.query.sortDir === 'string' ? req.query.sortDir : undefined,
        page: typeof req.query.page === 'string' ? req.query.page : undefined,
        pageSize: typeof req.query.pageSize === 'string' ? req.query.pageSize : undefined,
      })
    );
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.use((req, res, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api/')) {
        return next();
      }
      return res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`Server listening on http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

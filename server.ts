import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import {
  getBmiCategory,
  predictInsuranceCharges,
  TRAINED_MODEL_PARAMS,
  validateCustomerInput,
  type CustomerInput,
  type InsuranceRecord,
  type ModelMetrics,
  type Region,
  type Sex,
  type Smoker,
} from './src/shared/insuranceModel.ts';

const PORT = 3000;
const HOST = '0.0.0.0';
const ROOT_DIR = process.cwd();

interface SummaryStat {
  column: string;
  count: number;
  mean: number;
  std: number;
  min: number;
  median: number;
  max: number;
}

interface HistogramBin {
  label: string;
  start: number;
  end: number;
  count: number;
}

interface SmokerHistogramBin {
  label: string;
  start: number;
  end: number;
  smokerYes: number;
  smokerNo: number;
}

interface LoadedData {
  metrics: ModelMetrics;
  records: InsuranceRecord[];
  originalRows: number;
  duplicateRowsRemoved: number;
  missingValues: number;
  summaryStats: SummaryStat[];
  ageHistogram: HistogramBin[];
  bmiHistogram: HistogramBin[];
  bmiCategoryCounts: { category: string; count: number; meanCharges: number }[];
  childrenCounts: { children: number; count: number; meanCharges: number }[];
  regionBySex: { region: string; female: number; male: number; meanCharges: number }[];
  chargesBySmokerBins: SmokerHistogramBin[];
  smokerSummary: {
    smoker: { count: number; mean: number; median: number };
    nonSmoker: { count: number; mean: number; median: number };
  };
  correlationMatrix: {
    columns: string[];
    values: number[][];
  };
  fullDatasetMetrics: {
    r2: number;
    mae: number;
    rmse: number;
  };
}

function calcMean(vals: number[]): number {
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

function calcMedian(vals: number[]): number {
  const sorted = [...vals].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

function calcStd(vals: number[], mean: number): number {
  const variance =
    vals.reduce((acc, v) => acc + (v - mean) ** 2, 0) / Math.max(1, vals.length - 1);
  return Math.sqrt(variance);
}

function calcPearson(x: number[], y: number[]): number {
  const mx = calcMean(x);
  const my = calcMean(y);
  let num = 0;
  let dx2 = 0;
  let dy2 = 0;
  for (let i = 0; i < x.length; i++) {
    const dx = x[i] - mx;
    const dy = y[i] - my;
    num += dx * dy;
    dx2 += dx * dx;
    dy2 += dy * dy;
  }
  const denom = Math.sqrt(dx2 * dy2);
  return denom === 0 ? 0 : num / denom;
}

function buildHistogram(values: number[], bins: number, decimals = 0): HistogramBin[] {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const step = (max - min) / bins;
  const result: HistogramBin[] = [];
  for (let i = 0; i < bins; i++) {
    const start = min + i * step;
    const end = i === bins - 1 ? max : min + (i + 1) * step;
    result.push({
      label: `${start.toFixed(decimals)}–${end.toFixed(decimals)}`,
      start,
      end,
      count: 0,
    });
  }
  for (const v of values) {
    let idx = Math.floor((v - min) / step);
    if (idx >= bins) idx = bins - 1;
    if (idx < 0) idx = 0;
    result[idx].count += 1;
  }
  return result;
}

function loadDatasetAndMetrics(): LoadedData {
  const metricsPath = path.join(ROOT_DIR, 'model_metrics.json');
  const csvPath = path.join(ROOT_DIR, 'insurance.csv');

  const metrics: ModelMetrics = JSON.parse(fs.readFileSync(metricsPath, 'utf-8'));
  const rawCsv = fs.readFileSync(csvPath, 'utf-8').trim();
  const lines = rawCsv.split(/\r?\n/);
  const headers = lines[0].split(',').map((h) => h.trim());

  const idx = {
    age: headers.indexOf('age'),
    sex: headers.indexOf('sex'),
    bmi: headers.indexOf('bmi'),
    children: headers.indexOf('children'),
    smoker: headers.indexOf('smoker'),
    region: headers.indexOf('region'),
    charges: headers.indexOf('charges'),
  };

  let missingValues = 0;
  const seen = new Set<string>();
  const records: InsuranceRecord[] = [];
  const dataLines = lines.slice(1).filter((line) => line.trim().length > 0);
  const originalRows = dataLines.length;

  for (const line of dataLines) {
    const cols = line.split(',').map((c) => c.trim());
    if (cols.some((c) => c === '')) {
      missingValues += 1;
      continue;
    }
    const canonicalKey = cols.join('|');
    if (seen.has(canonicalKey)) {
      continue;
    }
    seen.add(canonicalKey);

    const input: CustomerInput = {
      age: Number(cols[idx.age]),
      sex: cols[idx.sex].toLowerCase() as Sex,
      bmi: Number(cols[idx.bmi]),
      children: Number(cols[idx.children]),
      smoker: cols[idx.smoker].toLowerCase() as Smoker,
      region: cols[idx.region].toLowerCase() as Region,
    };
    const actualCharges = Number(cols[idx.charges]);
    const prediction = predictInsuranceCharges(input);

    records.push({
      id: records.length + 1,
      ...input,
      actualCharges,
      predictedCharges: prediction.predictedCharges,
      residual: actualCharges - prediction.predictedCharges,
      bmiCategory: getBmiCategory(input.bmi),
    });
  }

  const duplicateRowsRemoved = originalRows - records.length;

  const ages = records.map((r) => r.age);
  const bmis = records.map((r) => r.bmi);
  const childrenArr = records.map((r) => r.children);
  const charges = records.map((r) => r.actualCharges);
  const preds = records.map((r) => r.predictedCharges);

  const makeStat = (column: string, arr: number[]): SummaryStat => {
    const mean = calcMean(arr);
    return {
      column,
      count: arr.length,
      mean,
      std: calcStd(arr, mean),
      min: Math.min(...arr),
      median: calcMedian(arr),
      max: Math.max(...arr),
    };
  };

  const summaryStats = [
    makeStat('age', ages),
    makeStat('bmi', bmis),
    makeStat('children', childrenArr),
    makeStat('charges', charges),
  ];

  const ageHistogram = buildHistogram(ages, 10, 0);
  const bmiHistogram = buildHistogram(bmis, 10, 1);

  const bmiCategories = ['Underweight', 'Normal', 'Overweight'] as const;
  const bmiCategoryCounts = bmiCategories.map((cat) => {
    const subset = records.filter((r) => r.bmiCategory === cat);
    return {
      category: cat,
      count: subset.length,
      meanCharges: subset.length ? calcMean(subset.map((s) => s.actualCharges)) : 0,
    };
  });

  const uniqueChildren = Array.from(new Set(childrenArr)).sort((a, b) => a - b);
  const childrenCounts = uniqueChildren.map((c) => {
    const subset = records.filter((r) => r.children === c);
    return {
      children: c,
      count: subset.length,
      meanCharges: calcMean(subset.map((s) => s.actualCharges)),
    };
  });

  const regions: Region[] = ['northeast', 'northwest', 'southeast', 'southwest'];
  const regionBySex = regions.map((region) => {
    const subset = records.filter((r) => r.region === region);
    return {
      region,
      female: subset.filter((r) => r.sex === 'female').length,
      male: subset.filter((r) => r.sex === 'male').length,
      meanCharges: calcMean(subset.map((s) => s.actualCharges)),
    };
  });

  const chargeBins = 10;
  const minCharge = 0;
  const maxCharge = Math.ceil(Math.max(...charges) / 5000) * 5000;
  const chargeStep = (maxCharge - minCharge) / chargeBins;
  const chargesBySmokerBins: SmokerHistogramBin[] = [];
  for (let i = 0; i < chargeBins; i++) {
    const start = minCharge + i * chargeStep;
    const end = minCharge + (i + 1) * chargeStep;
    chargesBySmokerBins.push({
      label: `${Math.round(start / 1000)}k–${Math.round(end / 1000)}k`,
      start,
      end,
      smokerYes: 0,
      smokerNo: 0,
    });
  }
  for (const r of records) {
    let idxBin = Math.floor((r.actualCharges - minCharge) / chargeStep);
    if (idxBin >= chargeBins) idxBin = chargeBins - 1;
    if (idxBin < 0) idxBin = 0;
    if (r.smoker === 'yes') {
      chargesBySmokerBins[idxBin].smokerYes += 1;
    } else {
      chargesBySmokerBins[idxBin].smokerNo += 1;
    }
  }

  const smokerCharges = records.filter((r) => r.smoker === 'yes').map((r) => r.actualCharges);
  const nonSmokerCharges = records.filter((r) => r.smoker === 'no').map((r) => r.actualCharges);

  const smokerSummary = {
    smoker: {
      count: smokerCharges.length,
      mean: calcMean(smokerCharges),
      median: calcMedian(smokerCharges),
    },
    nonSmoker: {
      count: nonSmokerCharges.length,
      mean: calcMean(nonSmokerCharges),
      median: calcMedian(nonSmokerCharges),
    },
  };

  const numCols = [
    { name: 'age', arr: ages },
    { name: 'bmi', arr: bmis },
    { name: 'children', arr: childrenArr },
    { name: 'charges', arr: charges },
  ];
  const correlationMatrix = {
    columns: numCols.map((c) => c.name),
    values: numCols.map((row) => numCols.map((col) => calcPearson(row.arr, col.arr))),
  };

  const yMean = calcMean(charges);
  const ssRes = charges.reduce((acc, a, i) => acc + (a - preds[i]) ** 2, 0);
  const ssTot = charges.reduce((acc, a) => acc + (a - yMean) ** 2, 0);
  const fullDatasetMetrics = {
    r2: 1 - ssRes / ssTot,
    mae: charges.reduce((acc, a, i) => acc + Math.abs(a - preds[i]), 0) / charges.length,
    rmse: Math.sqrt(ssRes / charges.length),
  };

  return {
    metrics,
    records,
    originalRows,
    duplicateRowsRemoved,
    missingValues,
    summaryStats,
    ageHistogram,
    bmiHistogram,
    bmiCategoryCounts,
    childrenCounts,
    regionBySex,
    chargesBySmokerBins,
    smokerSummary,
    correlationMatrix,
    fullDatasetMetrics,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json());

  const loaded = loadDatasetAndMetrics();

  app.get('/api/overview', (_req, res) => {
    res.json({
      metrics: loaded.metrics,
      fullDatasetMetrics: loaded.fullDatasetMetrics,
      modelParams: TRAINED_MODEL_PARAMS,
      dataQuality: {
        originalRows: loaded.originalRows,
        duplicateRowsRemoved: loaded.duplicateRowsRemoved,
        uniqueRows: loaded.records.length,
        missingValues: loaded.missingValues,
        columns: ['age', 'sex', 'bmi', 'children', 'smoker', 'region', 'charges'],
      },
      eda: {
        summaryStats: loaded.summaryStats,
        ageHistogram: loaded.ageHistogram,
        bmiHistogram: loaded.bmiHistogram,
        bmiCategoryCounts: loaded.bmiCategoryCounts,
        childrenCounts: loaded.childrenCounts,
        regionBySex: loaded.regionBySex,
        chargesBySmokerBins: loaded.chargesBySmokerBins,
        smokerSummary: loaded.smokerSummary,
        correlationMatrix: loaded.correlationMatrix,
      },
      recordsForPlots: loaded.records,
    });
  });

  app.post('/api/predict', (req, res) => {
    const validation = validateCustomerInput(req.body);
    if (!validation.valid || !validation.data) {
      return res.status(400).json({ error: validation.error });
    }
    const prediction = predictInsuranceCharges(validation.data);

    // Find 5 closest comparable profiles from the cleaned dataset
    const peers = [...loaded.records]
      .map((rec) => {
        const ageDiff = Math.abs(rec.age - validation.data!.age) / 45;
        const bmiDiff = Math.abs(rec.bmi - validation.data!.bmi) / 25;
        const smokerDiff = rec.smoker === validation.data!.smoker ? 0 : 3;
        const childDiff = Math.abs(rec.children - validation.data!.children) * 0.25;
        const regionDiff = rec.region === validation.data!.region ? 0 : 0.2;
        const sexDiff = rec.sex === validation.data!.sex ? 0 : 0.1;
        return {
          rec,
          distance: ageDiff + bmiDiff + smokerDiff + childDiff + regionDiff + sexDiff,
        };
      })
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 5)
      .map((item) => item.rec);

    return res.json({
      ...prediction,
      nearestPeers: peers,
    });
  });

  app.get('/api/dataset', (req, res) => {
    const search = String(req.query.search ?? '').trim().toLowerCase();
    const smoker = String(req.query.smoker ?? 'all').toLowerCase();
    const sex = String(req.query.sex ?? 'all').toLowerCase();
    const region = String(req.query.region ?? 'all').toLowerCase();
    const bmiCategory = String(req.query.bmiCategory ?? 'all').toLowerCase();
    const sortBy = String(req.query.sortBy ?? 'id');
    const sortDir = String(req.query.sortDir ?? 'asc') === 'desc' ? -1 : 1;
    const page = Math.max(1, Number(req.query.page ?? 1));
    const pageSize = Math.min(100, Math.max(10, Number(req.query.pageSize ?? 20)));

    let filtered = loaded.records.filter((r) => {
      if (smoker !== 'all' && r.smoker !== smoker) return false;
      if (sex !== 'all' && r.sex !== sex) return false;
      if (region !== 'all' && r.region !== region) return false;
      if (bmiCategory !== 'all' && r.bmiCategory.toLowerCase() !== bmiCategory) return false;
      if (search) {
        const hay = `${r.id} ${r.age} ${r.sex} ${r.bmi} ${r.children} ${r.smoker} ${r.region} ${r.bmiCategory}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    filtered = filtered.sort((a, b) => {
      const av = a[sortBy as keyof InsuranceRecord];
      const bv = b[sortBy as keyof InsuranceRecord];
      if (typeof av === 'number' && typeof bv === 'number') {
        return (av - bv) * sortDir;
      }
      return String(av).localeCompare(String(bv)) * sortDir;
    });

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * pageSize;
    const rows = filtered.slice(start, start + pageSize);

    res.json({
      rows,
      total,
      page: safePage,
      pageSize,
      totalPages,
    });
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

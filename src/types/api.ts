import type {
  FeatureContribution,
  InsuranceRecord,
  ModelMetrics,
  PredictionResult,
} from '../shared/insuranceModel';

export interface SummaryStat {
  column: string;
  count: number;
  mean: number;
  std: number;
  min: number;
  median: number;
  max: number;
}

export interface HistogramBin {
  label: string;
  start: number;
  end: number;
  count: number;
}

export interface SmokerHistogramBin {
  label: string;
  start: number;
  end: number;
  smokerYes: number;
  smokerNo: number;
}

export interface OverviewResponse {
  metrics: ModelMetrics;
  fullDatasetMetrics: {
    r2: number;
    mae: number;
    rmse: number;
  };
  modelParams: {
    modelVersion: string;
    algorithm: string;
    scalerMean: { age: number; bmi: number };
    scalerScale: { age: number; bmi: number };
    intercept: number;
    coefficients: Record<string, number>;
  };
  dataQuality: {
    originalRows: number;
    duplicateRowsRemoved: number;
    uniqueRows: number;
    missingValues: number;
    columns: string[];
  };
  eda: {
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
  };
  recordsForPlots: InsuranceRecord[];
}

export interface PredictApiResponse extends PredictionResult {
  nearestPeers: InsuranceRecord[];
}

export interface DatasetPageResponse {
  rows: InsuranceRecord[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export type { FeatureContribution, InsuranceRecord, ModelMetrics, PredictionResult };

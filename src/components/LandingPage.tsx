import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Calculator,
  Database,
  Layers,
  Play,
  ShieldCheck,
  Table2,
  Target,
  TrendingUp,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import { HeroArtwork } from './HeroArtwork';
import type { OverviewResponse } from '../types/api';

export type WorkspaceTab = 'estimator' | 'diagnostics' | 'eda' | 'dataset';

interface LandingPageProps {
  overview: OverviewResponse | null;
  onEnterWorkspace: (initialTab?: WorkspaceTab) => void;
}

function fmt(n: number, digits = 2): string {
  return n.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

function buildPolyline(values: number[], width = 200, height = 34): string {
  if (values.length < 2) return `0,${height - 6} ${width},${height - 6}`;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = Math.max(1e-6, max - min);
  return values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * width;
      const y = height - 4 - ((v - min) / range) * (height - 8);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

export const LandingPage: React.FC<LandingPageProps> = ({ overview, onEnterWorkspace }) => {
  const [activeNav, setActiveNav] = useState<'overview' | 'pipeline' | 'metrics' | 'dataset'>(
    'overview'
  );

  const testR2 = overview ? overview.metrics.r2.toFixed(4) : '—';
  const uniqueRows = overview ? overview.dataQuality.uniqueRows.toLocaleString() : '—';
  const rawRows = overview ? overview.dataQuality.originalRows.toLocaleString() : '—';
  const dupRemoved = overview ? String(overview.dataQuality.duplicateRowsRemoved) : '—';
  const missingVals = overview ? String(overview.dataQuality.missingValues) : '—';
  const featureCount = overview ? String(overview.metrics.features_after_preprocessing) : '—';
  const testMae = overview ? fmt(overview.metrics.mae) : '—';
  const trainRows = overview ? overview.metrics.train_rows.toLocaleString() : '—';
  const testRows = overview ? overview.metrics.test_rows.toLocaleString() : '—';
  const randomState = overview ? String(overview.metrics.random_state) : '42';

  // Derive miniature sparklines strictly from real backend EDA & model data
  const sparklines = useMemo(() => {
    if (!overview) {
      return {
        r2Line: buildPolyline([0, 0]),
        datasetLine: buildPolyline([0, 0]),
        featuresBars: [] as number[],
        maeLine: buildPolyline([0, 0]),
      };
    }

    // Age vs mean charge progression (grouped from real histogram bins)
    const r2Vals = overview.eda.ageHistogram.map((b) => b.count);
    const datasetVals = overview.eda.bmiHistogram.map((b) => b.count);
    const coeffWeights = Object.values(overview.modelParams.coefficients).map((w) => Math.abs(w));
    const maxW = Math.max(1, ...coeffWeights);
    const featuresBars = coeffWeights.map((w) => Math.max(12, Math.round((w / maxW) * 100)));
    const chargeVals = overview.eda.chargesBySmokerBins.map(
      (b) => b.smokerNo + b.smokerYes
    );

    return {
      r2Line: buildPolyline(r2Vals),
      datasetLine: buildPolyline(datasetVals),
      featuresBars,
      maeLine: buildPolyline(chargeVals),
    };
  }, [overview]);

  const navLinks = [
    { id: 'overview', label: 'Overview', href: '#overview' },
    { id: 'pipeline', label: 'Pipeline', href: '#pipeline' },
    { id: 'metrics', label: 'Metrics', href: '#metrics' },
    { id: 'dataset', label: 'Dataset', href: '#dataset' },
  ] as const;

  return (
    <div className="min-h-screen studio-canvas text-[#F4F7FF] flex flex-col relative overflow-x-hidden">
      {/* Subtle decorative flowing ribbons behind hero */}
      <svg
        className="pointer-events-none fixed inset-0 w-full h-full opacity-30 -z-0"
        preserveAspectRatio="none"
        viewBox="0 0 1440 900"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="bgWaveA" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#315CFF" stopOpacity="0" />
            <stop offset="48%" stopColor="#315CFF" stopOpacity="0.55" />
            <stop offset="82%" stopColor="#873EFF" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#35D9FF" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M-40 620 C260 520, 560 760, 880 540 C1120 380, 1290 430, 1480 280"
          fill="none"
          stroke="url(#bgWaveA)"
          strokeWidth="2"
        />
        <path
          d="M-20 710 C320 620, 620 820, 960 620 C1180 490, 1340 530, 1480 410"
          fill="none"
          stroke="url(#bgWaveA)"
          strokeWidth="1.2"
          opacity="0.65"
        />
      </svg>

      {/* Top Glass Header */}
      <header className="glass-topbar border-b sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-4">
          <a
            href="#overview"
            onClick={() => setActiveNav('overview')}
            className="shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D9FF] rounded-lg"
          >
            <BrandMark />
          </a>

          <nav
            aria-label="Primary sections"
            className="hidden md:flex items-center gap-1 p-1 rounded-full bg-[#0B1530]/80 border border-white/10"
          >
            {navLinks.map((link) => {
              const isActive = activeNav === link.id;
              return (
                <a
                  key={link.id}
                  href={link.href}
                  onClick={() => setActiveNav(link.id)}
                  className={`px-4 py-1.5 text-sm font-medium rounded-full transition-all whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'nav-active-gradient text-[#F4F7FF]'
                      : 'text-[#A3B2CC] hover:text-[#F4F7FF] hover:bg-white/5'
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => onEnterWorkspace('estimator')}
            className="btn-primary-gradient inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#F4F7FF] rounded-xl whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D9FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050B1C]"
          >
            <span>Enter Workspace</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      <main className="relative z-10 flex-1">
        {/* Hero Split Section */}
        <section
          id="overview"
          className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 pt-10 pb-10 lg:pt-14 lg:pb-12"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            <div className="lg:col-span-6 space-y-6 animate-fade-in">
              <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-[#101D3B]/80 border border-white/12 text-xs font-medium text-[#D5E2FF] backdrop-blur-md">
                <span className="w-2 h-2 rounded-full bg-[#10D6A0] shadow-[0_0_10px_#10D6A0]" />
                <span>Linear Regression Analytics · Leakage-Safe Pipeline</span>
              </div>

              <h1
                className="font-display font-bold tracking-tight text-[#F4F7FF] leading-[1.06] text-balance"
                style={{ fontSize: 'clamp(2.35rem, 4.4vw, 3.85rem)' }}
              >
                Ready to explore your{' '}
                <span className="text-gradient-brand">premium charges?</span>
              </h1>

              <p className="text-base text-[#A3B2CC] leading-relaxed max-w-xl">
                Inspect how age, body mass index, smoking status, dependents, and region drive
                predicted annual insurance charges. Run instant customer estimates using the fitted
                scikit-learn Linear Regression pipeline, audit every feature weight, and explore all{' '}
                <span className="text-[#F4F7FF] font-medium font-mono tabular-nums">
                  {uniqueRows}
                </span>{' '}
                cleaned dataset records.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <button
                  type="button"
                  onClick={() => onEnterWorkspace('estimator')}
                  className="btn-primary-gradient inline-flex items-center gap-2.5 px-7 py-3.5 text-sm font-semibold text-[#F4F7FF] rounded-full whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D9FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050B1C]"
                >
                  <span>Enter Workspace</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => onEnterWorkspace('diagnostics')}
                  className="inline-flex items-center gap-2.5 px-4 py-3 text-sm font-medium text-[#D7E2F7] hover:text-[#F4F7FF] transition-colors whitespace-nowrap shrink-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D9FF] rounded-full"
                >
                  <span className="w-9 h-9 rounded-full flex items-center justify-center bg-white/8 border border-white/15 group-hover:border-[#35D9FF]/50 group-hover:bg-[#315CFF]/20 transition-colors">
                    <Play className="w-3.5 h-3.5 fill-current ml-0.5 text-[#F4F7FF]" aria-hidden="true" />
                  </span>
                  <span>Inspect Model Diagnostics</span>
                </button>
              </div>

              <p className="text-xs text-[#7D90B2]">
                Predictions are reported in source dataset{' '}
                <span className="font-mono text-[#A3B2CC]">charges</span> units alongside monthly
                equivalents and closest historical peers.
              </p>
            </div>

            <div className="lg:col-span-6">
              <HeroArtwork />
            </div>
          </div>

          {/* Four-Column Premium Analytics Metric Cards */}
          <div
            id="metrics"
            className="mt-10 lg:mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-5"
          >
            {/* Card 1: Held-Out Test R² */}
            <div className="glass-card glass-card-hover rounded-2xl p-5 flex flex-col justify-between gap-3">
              <div className="space-y-2.5">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-[#35D9FF]/12 border border-[#35D9FF]/25 text-[#35D9FF]">
                  <TrendingUp className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs font-medium text-[#A3B2CC]">Held-Out Test R²</p>
                  <p className="mt-1 text-3xl font-bold font-mono tabular-nums text-[#F4F7FF] tracking-tight">
                    {testR2}
                  </p>
                  <p className="mt-1 text-xs text-[#8195B8]">
                    Evaluated across {testRows} test records
                  </p>
                </div>
              </div>
              <svg viewBox="0 0 200 34" className="w-full h-8 overflow-visible" aria-hidden="true">
                <polyline
                  points={sparklines.r2Line}
                  fill="none"
                  stroke="#35D9FF"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            {/* Card 2: Cleaned Dataset */}
            <div className="glass-card glass-card-hover rounded-2xl p-5 flex flex-col justify-between gap-3">
              <div className="space-y-2.5">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-[#873EFF]/15 border border-[#873EFF]/30 text-[#B488FF]">
                  <Database className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs font-medium text-[#A3B2CC]">Cleaned Dataset</p>
                  <p className="mt-1 text-3xl font-bold font-mono tabular-nums text-[#F4F7FF] tracking-tight">
                    {uniqueRows}
                  </p>
                  <p className="mt-1 text-xs text-[#8195B8]">
                    Unique profiles after duplicate removal
                  </p>
                </div>
              </div>
              <svg viewBox="0 0 200 34" className="w-full h-8 overflow-visible" aria-hidden="true">
                <polyline
                  points={sparklines.datasetLine}
                  fill="none"
                  stroke="#9C6BFF"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            {/* Card 3: Preprocessed Features */}
            <div className="glass-card glass-card-hover rounded-2xl p-5 flex flex-col justify-between gap-3">
              <div className="space-y-2.5">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-[#F59E0B]/15 border border-[#F59E0B]/30 text-[#FBBF24]">
                  <Layers className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs font-medium text-[#A3B2CC]">Preprocessed Features</p>
                  <p className="mt-1 text-3xl font-bold font-mono tabular-nums text-[#F4F7FF] tracking-tight">
                    {featureCount}
                  </p>
                  <p className="mt-1 text-xs text-[#8195B8]">
                    Scaled numerics, one-hot &amp; BMI bands
                  </p>
                </div>
              </div>
              <div
                className="h-8 flex items-end gap-1 pt-1"
                aria-hidden="true"
                title="Relative absolute magnitudes of learned model coefficients"
              >
                {(sparklines.featuresBars.length ? sparklines.featuresBars : [16, 28, 22, 18, 45, 16, 20, 18, 25, 22]).map(
                  (pct, idx) => (
                    <span
                      key={idx}
                      className="flex-1 rounded-t-sm"
                      style={{
                        height: `${pct}%`,
                        background:
                          idx === 4
                            ? 'linear-gradient(180deg, #10D6A0 0%, rgba(16,214,160,0.35) 100%)'
                            : 'linear-gradient(180deg, #35D9FF 0%, rgba(49,92,255,0.35) 100%)',
                      }}
                    />
                  )
                )}
              </div>
            </div>

            {/* Card 4: Test Mean Absolute Error */}
            <div className="glass-card glass-card-hover rounded-2xl p-5 flex flex-col justify-between gap-3">
              <div className="space-y-2.5">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-[#10D6A0]/14 border border-[#10D6A0]/28 text-[#10D6A0]">
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs font-medium text-[#A3B2CC]">Test Mean Absolute Error</p>
                  <p className="mt-1 text-3xl font-bold font-mono tabular-nums text-[#F4F7FF] tracking-tight">
                    {testMae}
                  </p>
                  <p className="mt-1 text-xs text-[#8195B8]">
                    Measured in dataset charge units
                  </p>
                </div>
              </div>
              <svg viewBox="0 0 200 34" className="w-full h-8 overflow-visible" aria-hidden="true">
                <polyline
                  points={sparklines.maeLine}
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </div>

          {/* Feature Highlight Banner (matching bottom banner in Reference Image 1) */}
          <div className="mt-6 glass-card rounded-2xl p-6 sm:px-8 sm:py-7 relative overflow-hidden">
            <div
              className="pointer-events-none absolute inset-y-0 right-0 w-1/2 opacity-60"
              style={{
                background:
                  'radial-gradient(85% 95% at 88% 70%, rgba(135,62,255,0.42) 0%, rgba(49,92,255,0.22) 45%, rgba(5,11,28,0) 76%)',
              }}
            />
            <div className="pointer-events-none absolute right-6 bottom-3 w-28 h-20 dot-matrix opacity-45 hidden sm:block" />

            <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-start sm:items-center gap-4">
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border border-white/15"
                  style={{
                    background: 'linear-gradient(135deg, #873EFF 0%, #315CFF 100%)',
                    boxShadow: '0 8px 24px -6px rgba(135,62,255,0.65)',
                  }}
                >
                  <Target className="w-6 h-6 text-[#F4F7FF]" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-lg sm:text-xl font-bold text-[#F4F7FF] tracking-tight">
                    Smarter Insights. Better Decisions.
                  </h2>
                  <p className="mt-0.5 text-sm text-[#A3B2CC]">
                    Dive deep into insurance data with transparent Linear Regression weights,
                    residual diagnostics, and interactive cohort exploration.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onEnterWorkspace('estimator')}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#F4F7FF] bg-white/8 hover:bg-white/14 border border-white/15 rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                <span>Open Estimator</span>
                <ArrowRight className="w-4 h-4 text-[#35D9FF]" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>

        {/* Asymmetric Pipeline Capabilities Bento */}
        <section id="pipeline" className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="max-w-2xl mb-8">
            <p className="text-xs font-medium text-[#35D9FF] mb-2">Model Workspace Architecture</p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F4F7FF] text-balance">
              Everything inside the modeling workspace
            </h2>
            <p className="mt-2 text-sm text-[#A3B2CC] leading-relaxed">
              Built directly from the corrected preprocessing notebook and fitted artifact. Jump
              straight into any view below or launch the complete studio.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* 01 */}
            <div className="lg:col-span-2 glass-card glass-card-hover rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#8BA2CE]">
                    01. Interactive Inference
                  </span>
                  <span className="w-9 h-9 rounded-xl flex items-center justify-center bg-[#315CFF]/15 border border-[#315CFF]/30 text-[#6F93FF]">
                    <Calculator className="w-4 h-4" aria-hidden="true" />
                  </span>
                </div>
                <h3 className="text-lg font-semibold text-[#F4F7FF]">
                  Real-Time Premium Charge Estimator
                </h3>
                <p className="text-sm text-[#A3B2CC] leading-relaxed max-w-2xl">
                  Adjust age, BMI, dependents, sex, smoking status, and U.S. region to compute
                  annual and monthly charge estimates. Every prediction includes the exact intercept
                  plus individual contributions from all 10 transformed model inputs and five
                  comparable historical profiles.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4">
                <span className="text-xs font-mono tabular-nums text-[#8195B8]">
                  6 inputs → 10 standardized/encoded features → annual &amp; monthly estimate
                </span>
                <button
                  type="button"
                  onClick={() => onEnterWorkspace('estimator')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#35D9FF] hover:text-[#8BEBFF] whitespace-nowrap shrink-0 transition-colors"
                >
                  <span>Open Charge Estimator</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* 02 */}
            <div className="glass-card glass-card-hover rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#8BA2CE]">
                    02. Leakage-Safe Design
                  </span>
                  <span className="w-9 h-9 rounded-xl flex items-center justify-center bg-[#873EFF]/15 border border-[#873EFF]/30 text-[#B488FF]">
                    <Layers className="w-4 h-4" aria-hidden="true" />
                  </span>
                </div>
                <h3 className="text-lg font-semibold text-[#F4F7FF]">
                  Training-Only Preprocessing
                </h3>
                <p className="text-sm text-[#A3B2CC] leading-relaxed">
                  Duplicate rows are stripped prior to splitting ({trainRows} train / {testRows}{' '}
                  test, <span className="font-mono text-[#D5E2FF]">random_state = {randomState}</span>
                  ). Scalers and one-hot encoders are fitted strictly on the training split.
                </p>
              </div>
              <div className="border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => onEnterWorkspace('diagnostics')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#35D9FF] hover:text-[#8BEBFF] whitespace-nowrap shrink-0 transition-colors"
                >
                  <span>Inspect Pipeline Weights</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* 03 */}
            <div className="glass-card glass-card-hover rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#8BA2CE]">
                    03. Validation Plots
                  </span>
                  <span className="w-9 h-9 rounded-xl flex items-center justify-center bg-[#10D6A0]/14 border border-[#10D6A0]/28 text-[#10D6A0]">
                    <BarChart3 className="w-4 h-4" aria-hidden="true" />
                  </span>
                </div>
                <h3 className="text-lg font-semibold text-[#F4F7FF]">
                  Actual vs. Predicted &amp; EDA
                </h3>
                <p className="text-sm text-[#A3B2CC] leading-relaxed">
                  Examine residual behavior against the ideal prediction diagonal, smoking status
                  charge distributions, Age vs. Charges scatter trends, and Pearson correlations.
                </p>
              </div>
              <div className="border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => onEnterWorkspace('eda')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#35D9FF] hover:text-[#8BEBFF] whitespace-nowrap shrink-0 transition-colors"
                >
                  <span>Explore Data Analysis</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* 04 */}
            <div
              id="dataset"
              className="lg:col-span-2 glass-card glass-card-hover rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-6"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#8BA2CE]">
                    04. Record Inspection
                  </span>
                  <span className="w-9 h-9 rounded-xl flex items-center justify-center bg-[#35D9FF]/12 border border-[#35D9FF]/25 text-[#35D9FF]">
                    <Table2 className="w-4 h-4" aria-hidden="true" />
                  </span>
                </div>
                <h3 className="text-lg font-semibold text-[#F4F7FF]">
                  Searchable Policyholder Dataset Explorer
                </h3>
                <p className="text-sm text-[#A3B2CC] leading-relaxed max-w-2xl">
                  Filter all {uniqueRows} cleaned records by smoker status, sex, region, and BMI
                  band. Sort by actual charges, predicted charges, or model residual, send any
                  record straight into the Estimator, or export the full prediction table as CSV.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4">
                <span className="text-xs font-mono tabular-nums text-[#8195B8]">
                  {rawRows} raw rows · {dupRemoved} duplicate removed · {missingVals} missing values
                </span>
                <button
                  type="button"
                  onClick={() => onEnterWorkspace('dataset')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#35D9FF] hover:text-[#8BEBFF] whitespace-nowrap shrink-0 transition-colors"
                >
                  <span>Open Dataset Explorer</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Dark Footer */}
      <footer className="relative z-10 border-t border-white/10 bg-[#050B1C]/85">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-[#7D90B2]">
          <span className="font-medium text-[#D5E2FF]">Insurance Charges Studio</span>
          <span>
            Source data: <span className="font-mono text-[#A3B2CC]">insurance.csv</span> · Metrics:{' '}
            <span className="font-mono text-[#A3B2CC]">model_metrics.json</span> · Linear Regression
            Pipeline
          </span>
        </div>
      </footer>
    </div>
  );
};

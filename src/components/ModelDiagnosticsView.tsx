import React, { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type { CustomerInput } from '../shared/insuranceModel';
import type { InsuranceRecord, OverviewResponse } from '../types/api';

interface ModelDiagnosticsViewProps {
  overview: OverviewResponse;
  onInspectInEstimator?: (input: CustomerInput) => void;
}

function fmt(n: number, digits = 2): string {
  return n.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export const ModelDiagnosticsView: React.FC<ModelDiagnosticsViewProps> = ({
  overview,
  onInspectInEstimator,
}) => {
  const { metrics, fullDatasetMetrics, modelParams, recordsForPlots } = overview;
  const [smokerFilter, setSmokerFilter] = useState<'all' | 'yes' | 'no'>('all');
  const [hovered, setHovered] = useState<InsuranceRecord | null>(null);
  const [pinned, setPinned] = useState<InsuranceRecord | null>(null);

  const filteredPoints = useMemo(() => {
    if (smokerFilter === 'all') return recordsForPlots;
    return recordsForPlots.filter((r) => r.smoker === smokerFilter);
  }, [recordsForPlots, smokerFilter]);

  const residualSummary = useMemo(() => {
    const absResiduals = filteredPoints
      .map((r) => Math.abs(r.residual))
      .sort((a, b) => a - b);
    const mid = Math.floor(absResiduals.length / 2);
    const medianAbs = absResiduals.length ? absResiduals[mid] : 0;
    const withinMae = filteredPoints.filter(
      (r) => Math.abs(r.residual) <= metrics.mae
    ).length;
    const withinMaePct = filteredPoints.length
      ? (withinMae / filteredPoints.length) * 100
      : 0;
    const maxUnder = filteredPoints.reduce(
      (acc, r) => (r.residual > acc ? r.residual : acc),
      -Infinity
    );
    const maxOver = filteredPoints.reduce(
      (acc, r) => (r.residual < acc ? r.residual : acc),
      Infinity
    );
    return { medianAbs, withinMaePct, maxUnder, maxOver };
  }, [filteredPoints, metrics.mae]);

  const activePoint = hovered ?? pinned;

  const width = 680;
  const height = 410;
  const pad = { top: 20, right: 24, bottom: 48, left: 68 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const minVal = 0;
  const maxVal = 65000;
  const toX = (v: number) => pad.left + ((v - minVal) / (maxVal - minVal)) * plotW;
  const toY = (v: number) => pad.top + plotH - ((v - minVal) / (maxVal - minVal)) * plotH;

  const ticks = [0, 15000, 30000, 45000, 60000];

  const coefficientRows = [
    {
      name: 'Smoker: Yes',
      step: 'OneHotEncoder (drop first)',
      detail: 'Reference: no',
      weight: modelParams.coefficients.smokerYes,
    },
    {
      name: 'Age (standardized)',
      step: 'StandardScaler',
      detail: `μ = ${modelParams.scalerMean.age.toFixed(2)}, σ = ${modelParams.scalerScale.age.toFixed(2)}`,
      weight: modelParams.coefficients.scaledAge,
    },
    {
      name: 'BMI (standardized)',
      step: 'StandardScaler',
      detail: `μ = ${modelParams.scalerMean.bmi.toFixed(2)}, σ = ${modelParams.scalerScale.bmi.toFixed(2)}`,
      weight: modelParams.coefficients.scaledBmi,
    },
    {
      name: 'BMI Overweight (≥ 25.0)',
      step: 'FunctionTransformer',
      detail: 'Reference: BMI < 18.5',
      weight: modelParams.coefficients.bmiOverweight,
    },
    {
      name: 'BMI Normal (18.5–24.9)',
      step: 'FunctionTransformer',
      detail: 'Reference: BMI < 18.5',
      weight: modelParams.coefficients.bmiNormal,
    },
    {
      name: 'Children',
      step: 'Passthrough',
      detail: 'Integer count (0–5)',
      weight: modelParams.coefficients.children,
    },
    {
      name: 'Sex: Male',
      step: 'OneHotEncoder (drop first)',
      detail: 'Reference: female',
      weight: modelParams.coefficients.sexMale,
    },
    {
      name: 'Region: Northwest',
      step: 'OneHotEncoder (drop first)',
      detail: 'Reference: northeast',
      weight: modelParams.coefficients.regionNorthwest,
    },
    {
      name: 'Region: Southwest',
      step: 'OneHotEncoder (drop first)',
      detail: 'Reference: northeast',
      weight: modelParams.coefficients.regionSouthwest,
    },
    {
      name: 'Region: Southeast',
      step: 'OneHotEncoder (drop first)',
      detail: 'Reference: northeast',
      weight: modelParams.coefficients.regionSoutheast,
    },
  ];

  const maxAbsWeight = Math.max(...coefficientRows.map((r) => Math.abs(r.weight)));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F4F7FF] text-balance">
          Model Diagnostics &amp; Pipeline Weights
        </h1>
        <p className="mt-1 text-sm text-[#A3B2CC]">
          Held-out test evaluation from{' '}
          <span className="font-mono text-[#D5E2FF]">model_metrics.json</span> and learned weights
          from <span className="font-mono text-[#D5E2FF]">insurance_model.joblib</span>.
        </p>
      </div>

      {/* Held-out test metric strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card glass-card-hover rounded-2xl p-5">
          <p className="text-xs font-medium text-[#A3B2CC]">Test R² Score</p>
          <p className="mt-1.5 text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#35D9FF]">
            {metrics.r2.toFixed(4)}
          </p>
          <p className="mt-1 text-xs text-[#8195B8] font-mono tabular-nums">
            Full dataset: {fullDatasetMetrics.r2.toFixed(4)}
          </p>
        </div>

        <div className="glass-card glass-card-hover rounded-2xl p-5">
          <p className="text-xs font-medium text-[#A3B2CC]">Adjusted R²</p>
          <p className="mt-1.5 text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#B488FF]">
            {metrics.adjusted_r2.toFixed(4)}
          </p>
          <p className="mt-1 text-xs text-[#8195B8] font-mono tabular-nums">
            p = {metrics.features_after_preprocessing} predictors
          </p>
        </div>

        <div className="glass-card glass-card-hover rounded-2xl p-5">
          <p className="text-xs font-medium text-[#A3B2CC]">Mean Absolute Error (MAE)</p>
          <p className="mt-1.5 text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#F4F7FF]">
            {fmt(metrics.mae)}
          </p>
          <p className="mt-1 text-xs text-[#8195B8] font-mono tabular-nums">
            Full dataset: {fmt(fullDatasetMetrics.mae)}
          </p>
        </div>

        <div className="glass-card glass-card-hover rounded-2xl p-5">
          <p className="text-xs font-medium text-[#A3B2CC]">Root Mean Squared Error (RMSE)</p>
          <p className="mt-1.5 text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#F4F7FF]">
            {fmt(metrics.rmse)}
          </p>
          <p className="mt-1 text-xs text-[#8195B8] font-mono tabular-nums">
            Full dataset: {fmt(fullDatasetMetrics.rmse)}
          </p>
        </div>
      </div>

      {/* Actual vs Predicted + Side Specs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 glass-card rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-semibold text-[#F4F7FF]">
                Actual vs. Predicted Charges
              </h2>
              <p className="text-xs text-[#8195B8]">
                Click or hover any point to pin its profile and residual.
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 glass-inset rounded-xl">
              {(
                [
                  { id: 'all', label: `All (${recordsForPlots.length.toLocaleString()})` },
                  { id: 'no', label: 'Non-smokers' },
                  { id: 'yes', label: 'Smokers' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setPinned(null);
                    setSmokerFilter(tab.id);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap shrink-0 ${
                    smokerFilter === tab.id
                      ? 'nav-active-gradient text-[#F4F7FF]'
                      : 'text-[#A3B2CC] hover:text-[#F4F7FF] hover:bg-white/6'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="w-full h-auto select-none"
              role="img"
              aria-label="Scatter plot comparing actual insurance charges against Linear Regression predictions"
            >
              {ticks.map((t) => (
                <g key={t}>
                  <line
                    x1={pad.left}
                    y1={toY(t)}
                    x2={width - pad.right}
                    y2={toY(t)}
                    stroke="rgba(148,179,255,0.12)"
                    strokeWidth={1}
                  />
                  <line
                    x1={toX(t)}
                    y1={pad.top}
                    x2={toX(t)}
                    y2={height - pad.bottom}
                    stroke="rgba(148,179,255,0.12)"
                    strokeWidth={1}
                  />
                  <text
                    x={pad.left - 8}
                    y={toY(t) + 4}
                    textAnchor="end"
                    className="fill-[#7D90B2] text-[10px] font-mono"
                  >
                    {t === 0 ? '0' : `${t / 1000}k`}
                  </text>
                  <text
                    x={toX(t)}
                    y={height - pad.bottom + 16}
                    textAnchor="middle"
                    className="fill-[#7D90B2] text-[10px] font-mono"
                  >
                    {t === 0 ? '0' : `${t / 1000}k`}
                  </text>
                </g>
              ))}

              <line
                x1={toX(0)}
                y1={toY(0)}
                x2={toX(maxVal)}
                y2={toY(maxVal)}
                stroke="#FB7185"
                strokeWidth={1.6}
                strokeDasharray="6 4"
              />

              {filteredPoints.map((pt) => {
                const cx = toX(Math.min(maxVal, Math.max(0, pt.actualCharges)));
                const cy = toY(Math.min(maxVal, Math.max(0, pt.predictedCharges)));
                const isSelected = activePoint?.id === pt.id;
                return (
                  <circle
                    key={pt.id}
                    cx={cx}
                    cy={cy}
                    r={isSelected ? 5.8 : 2.8}
                    fill={pt.smoker === 'yes' ? '#FBBF24' : '#35D9FF'}
                    fillOpacity={isSelected ? 1 : 0.5}
                    stroke={isSelected ? '#F4F7FF' : 'none'}
                    strokeWidth={isSelected ? 1.8 : 0}
                    onMouseEnter={() => setHovered(pt)}
                    onMouseLeave={() => setHovered(null)}
                    onClick={() => setPinned(pt)}
                    className="cursor-pointer"
                  />
                );
              })}

              <text
                x={pad.left + plotW / 2}
                y={height - 8}
                textAnchor="middle"
                className="fill-[#A3B2CC] text-[11px] font-medium"
              >
                Actual Charges (dataset units)
              </text>
              <text
                x={16}
                y={pad.top + plotH / 2}
                textAnchor="middle"
                transform={`rotate(-90 16 ${pad.top + plotH / 2})`}
                className="fill-[#A3B2CC] text-[11px] font-medium"
              >
                Predicted Charges (dataset units)
              </text>
            </svg>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-3 text-xs text-[#A3B2CC]">
              <div className="flex items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#35D9FF] inline-block" />
                  Non-smoker
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#FBBF24] inline-block" />
                  Smoker
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-4 border-t-2 border-dashed border-[#FB7185] inline-block" />
                  Ideal (y = x)
                </span>
              </div>

              {activePoint ? (
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-mono tabular-nums text-[#E6EEFF]">
                    #{activePoint.id} · Age {activePoint.age} · BMI {activePoint.bmi.toFixed(1)} ·
                    Actual {fmt(activePoint.actualCharges)} · Pred{' '}
                    {fmt(activePoint.predictedCharges)}
                  </span>
                  {pinned && onInspectInEstimator && (
                    <button
                      type="button"
                      onClick={() =>
                        onInspectInEstimator({
                          age: pinned.age,
                          sex: pinned.sex,
                          bmi: pinned.bmi,
                          children: pinned.children,
                          smoker: pinned.smoker,
                          region: pinned.region,
                        })
                      }
                      className="inline-flex items-center gap-1 font-semibold text-[#35D9FF] hover:text-[#8BEBFF] whitespace-nowrap"
                    >
                      <span>Open in Estimator</span>
                      <ArrowRight className="w-3 h-3" aria-hidden="true" />
                    </button>
                  )}
                </div>
              ) : (
                <span className="text-[#6F82A3]">
                  Hover or click a point to inspect actual vs. predicted
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <div className="glass-card rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#F4F7FF]">Residual Behavior</h2>
            <dl className="divide-y divide-white/8 text-xs">
              <div className="py-2.5 flex justify-between gap-3">
                <dt className="text-[#A3B2CC]">Median Absolute Error</dt>
                <dd className="font-mono tabular-nums font-semibold text-[#F4F7FF]">
                  {fmt(residualSummary.medianAbs)}
                </dd>
              </div>
              <div className="py-2.5 flex justify-between gap-3">
                <dt className="text-[#A3B2CC]">Predictions Within Test MAE</dt>
                <dd className="font-mono tabular-nums font-semibold text-[#35D9FF]">
                  {residualSummary.withinMaePct.toFixed(1)}%
                </dd>
              </div>
              <div className="py-2.5 flex justify-between gap-3">
                <dt className="text-[#A3B2CC]">Largest Underprediction</dt>
                <dd className="font-mono tabular-nums text-[#F4F7FF]">
                  +{fmt(residualSummary.maxUnder)}
                </dd>
              </div>
              <div className="py-2.5 flex justify-between gap-3">
                <dt className="text-[#A3B2CC]">Largest Overprediction</dt>
                <dd className="font-mono tabular-nums text-[#10D6A0]">
                  {fmt(residualSummary.maxOver)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="glass-card rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#F4F7FF]">Leakage-Safe Pipeline Spec</h2>
            <dl className="divide-y divide-white/8 text-xs">
              <div className="py-2.5 flex justify-between gap-3">
                <dt className="text-[#A3B2CC]">Algorithm</dt>
                <dd className="font-semibold text-[#F4F7FF]">{metrics.algorithm}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-3">
                <dt className="text-[#A3B2CC]">Train / Test Split</dt>
                <dd className="font-mono tabular-nums text-[#F4F7FF]">
                  {metrics.train_rows} / {metrics.test_rows} ({Math.round(metrics.test_size * 100)}%)
                </dd>
              </div>
              <div className="py-2.5 flex justify-between gap-3">
                <dt className="text-[#A3B2CC]">Random State</dt>
                <dd className="font-mono tabular-nums text-[#F4F7FF]">{metrics.random_state}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-3">
                <dt className="text-[#A3B2CC]">Fitted Intercept</dt>
                <dd className="font-mono tabular-nums font-semibold text-[#B488FF]">
                  {fmt(modelParams.intercept)}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      {/* Learned Coefficients Table */}
      <div className="glass-card rounded-2xl p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <h2 className="text-base font-semibold text-[#F4F7FF]">
            Learned Pipeline Coefficients (Sorted by Magnitude)
          </h2>
          <span className="text-xs text-[#8195B8]">
            Base intercept:{' '}
            <span className="font-mono text-[#D5E2FF]">{fmt(modelParams.intercept)}</span>
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/10 text-xs font-medium text-[#8195B8]">
                <th className="py-2.5 pr-4">Predictor</th>
                <th className="py-2.5 px-4">Transformer Step</th>
                <th className="py-2.5 px-4">Reference / Scaling Basis</th>
                <th className="py-2.5 pl-4 text-right">Linear Weight</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/6 text-xs">
              {coefficientRows.map((row) => {
                const widthPct = Math.max(3, (Math.abs(row.weight) / maxAbsWeight) * 100);
                const isPos = row.weight >= 0;
                return (
                  <tr key={row.name} className="hover:bg-white/[0.03] transition-colors">
                    <td className="py-2.5 pr-4 font-medium text-[#E6EEFF]">{row.name}</td>
                    <td className="py-2.5 px-4 text-[#A3B2CC]">{row.step}</td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-[#8195B8]">
                      {row.detail}
                    </td>
                    <td className="py-2.5 pl-4 text-right">
                      <div className="inline-flex items-center justify-end gap-3 min-w-[172px]">
                        <div className="w-20 h-2 bg-white/8 rounded-full overflow-hidden hidden sm:block">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${widthPct}%`,
                              background: isPos
                                ? 'linear-gradient(90deg, #315CFF 0%, #873EFF 100%)'
                                : 'linear-gradient(90deg, #0AA67D 0%, #10D6A0 100%)',
                            }}
                          />
                        </div>
                        <span
                          className={`font-mono tabular-nums font-semibold min-w-[82px] ${
                            isPos ? 'text-[#35D9FF]' : 'text-[#10D6A0]'
                          }`}
                        >
                          {isPos ? '+' : ''}
                          {fmt(row.weight)}
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

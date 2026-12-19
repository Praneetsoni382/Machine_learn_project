import React, { useMemo, useState } from 'react';
import type { InsuranceRecord, OverviewResponse } from '../types/api';

interface ExploratoryAnalysisViewProps {
  overview: OverviewResponse;
}

function fmt(n: number, digits = 2): string {
  return n.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export const ExploratoryAnalysisView: React.FC<ExploratoryAnalysisViewProps> = ({ overview }) => {
  const { eda, recordsForPlots } = overview;
  const [hoveredAgePt, setHoveredAgePt] = useState<InsuranceRecord | null>(null);
  const [ageScatterFilter, setAgeScatterFilter] = useState<'all' | 'no' | 'yes'>('all');
  const [hoveredChargeBin, setHoveredChargeBin] = useState<string | null>(null);
  const [hoveredAgeBin, setHoveredAgeBin] = useState<string | null>(null);
  const [hoveredBmiBin, setHoveredBmiBin] = useState<string | null>(null);
  const [hoveredChildBin, setHoveredChildBin] = useState<string | null>(null);

  const filteredScatterPts = useMemo(() => {
    if (ageScatterFilter === 'all') return recordsForPlots;
    return recordsForPlots.filter((r) => r.smoker === ageScatterFilter);
  }, [recordsForPlots, ageScatterFilter]);

  const maxAgeCount = Math.max(1, ...eda.ageHistogram.map((b) => b.count));
  const maxBmiCount = Math.max(1, ...eda.bmiHistogram.map((b) => b.count));
  const maxChildrenCount = Math.max(1, ...eda.childrenCounts.map((b) => b.count));
  const maxRegionCount = Math.max(
    1,
    ...eda.regionBySex.map((r) => Math.max(r.female, r.male))
  );
  const maxSmokerHistCount = Math.max(
    1,
    ...eda.chargesBySmokerBins.map((b) => Math.max(b.smokerNo, b.smokerYes))
  );

  const width = 560;
  const height = 300;
  const pad = { top: 16, right: 16, bottom: 38, left: 56 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const toAgeX = (age: number) => pad.left + ((age - 16) / (66 - 16)) * plotW;
  const toChargeY = (c: number) => pad.top + plotH - (c / 65000) * plotH;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F4F7FF] text-balance">
          Exploratory Data Analysis
        </h1>
        <p className="mt-1 text-sm text-[#A3B2CC]">
          Distributions, subgroup averages, and feature correlations across the{' '}
          <span className="font-mono text-[#D5E2FF]">
            {overview.dataQuality.uniqueRows.toLocaleString()}
          </span>{' '}
          unique records in <span className="font-mono text-[#D5E2FF]">insurance.csv</span>.
        </p>
      </div>

      {/* Top row: Charges by Smoking Status & Age vs Charges */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card rounded-2xl p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold text-[#F4F7FF]">Charges by Smoking Status</h2>
              <p className="text-xs text-[#8195B8] font-mono tabular-nums mt-0.5">
                {hoveredChargeBin ?? 'Hover bars to inspect bin counts'}
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs text-[#A3B2CC]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#35D9FF] inline-block" />
                Non-smoker ({eda.smokerSummary.nonSmoker.count})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#FBBF24] inline-block" />
                Smoker ({eda.smokerSummary.smoker.count})
              </span>
            </div>
          </div>

          <div className="h-52 flex items-end gap-1.5 pt-4 border-b border-white/10">
            {eda.chargesBySmokerBins.map((bin) => (
              <div
                key={bin.label}
                onMouseEnter={() =>
                  setHoveredChargeBin(
                    `${bin.label}: Non-smokers ${bin.smokerNo} · Smokers ${bin.smokerYes}`
                  )
                }
                onMouseLeave={() => setHoveredChargeBin(null)}
                className="flex-1 h-full flex items-end justify-center gap-0.5 cursor-pointer group"
              >
                <div
                  className="w-1/2 rounded-t-xs transition-all group-hover:brightness-125"
                  style={{
                    height: `${(bin.smokerNo / maxSmokerHistCount) * 100}%`,
                    background: 'linear-gradient(180deg, #35D9FF 0%, #315CFF 100%)',
                  }}
                />
                <div
                  className="w-1/2 rounded-t-xs transition-all group-hover:brightness-125"
                  style={{
                    height: `${(bin.smokerYes / maxSmokerHistCount) * 100}%`,
                    background: 'linear-gradient(180deg, #FBBF24 0%, #D97706 100%)',
                  }}
                />
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-between text-[10px] font-mono text-[#7D90B2]">
            <span>0k</span>
            <span>20k</span>
            <span>40k</span>
            <span>65k</span>
          </div>

          <div className="mt-4 pt-3 border-t border-white/10 grid grid-cols-2 gap-4 text-xs">
            <div>
              <p className="text-[#8195B8]">Non-smoker Mean / Median</p>
              <p className="mt-0.5 font-mono tabular-nums font-semibold text-[#35D9FF]">
                {fmt(eda.smokerSummary.nonSmoker.mean)} / {fmt(eda.smokerSummary.nonSmoker.median)}
              </p>
            </div>
            <div>
              <p className="text-[#8195B8]">Smoker Mean / Median</p>
              <p className="mt-0.5 font-mono tabular-nums font-semibold text-[#FBBF24]">
                {fmt(eda.smokerSummary.smoker.mean)} / {fmt(eda.smokerSummary.smoker.median)}
              </p>
            </div>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-base font-semibold text-[#F4F7FF]">Age vs. Charges</h2>
              <p className="text-xs text-[#8195B8] font-mono tabular-nums mt-0.5">
                {hoveredAgePt
                  ? `#${hoveredAgePt.id} · Age ${hoveredAgePt.age} · BMI ${hoveredAgePt.bmi.toFixed(
                      1
                    )} · ${fmt(hoveredAgePt.actualCharges)}`
                  : 'Hover points to inspect individual records'}
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 glass-inset rounded-xl">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'no', label: 'Non-smokers' },
                  { id: 'yes', label: 'Smokers' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setAgeScatterFilter(tab.id)}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded-lg transition-all whitespace-nowrap shrink-0 ${
                    ageScatterFilter === tab.id
                      ? 'nav-active-gradient text-[#F4F7FF]'
                      : 'text-[#A3B2CC] hover:text-[#F4F7FF] hover:bg-white/6'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-auto select-none"
            role="img"
            aria-label="Scatter plot of age versus insurance charges colored by smoker status"
          >
            {[0, 15000, 30000, 45000, 60000].map((v) => (
              <g key={v}>
                <line
                  x1={pad.left}
                  y1={toChargeY(v)}
                  x2={width - pad.right}
                  y2={toChargeY(v)}
                  stroke="rgba(148,179,255,0.12)"
                  strokeWidth={1}
                />
                <text
                  x={pad.left - 8}
                  y={toChargeY(v) + 4}
                  textAnchor="end"
                  className="fill-[#7D90B2] text-[10px] font-mono"
                >
                  {v === 0 ? '0' : `${v / 1000}k`}
                </text>
              </g>
            ))}
            {[20, 30, 40, 50, 60].map((a) => (
              <text
                key={a}
                x={toAgeX(a)}
                y={height - 14}
                textAnchor="middle"
                className="fill-[#7D90B2] text-[10px] font-mono"
              >
                {a}
              </text>
            ))}
            {filteredScatterPts.map((pt) => {
              const isHov = hoveredAgePt?.id === pt.id;
              return (
                <circle
                  key={pt.id}
                  cx={toAgeX(pt.age)}
                  cy={toChargeY(pt.actualCharges)}
                  r={isHov ? 5 : 2.4}
                  fill={pt.smoker === 'yes' ? '#FBBF24' : '#35D9FF'}
                  fillOpacity={isHov ? 1 : 0.48}
                  stroke={isHov ? '#F4F7FF' : 'none'}
                  strokeWidth={isHov ? 1.5 : 0}
                  onMouseEnter={() => setHoveredAgePt(pt)}
                  onMouseLeave={() => setHoveredAgePt(null)}
                  className="cursor-pointer"
                />
              );
            })}
            <text
              x={pad.left + plotW / 2}
              y={height - 1}
              textAnchor="middle"
              className="fill-[#A3B2CC] text-[10px]"
            >
              Age (years)
            </text>
          </svg>
        </div>
      </div>

      {/* Middle row: Age, BMI, Children, Region distributions */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="glass-card glass-card-hover rounded-2xl p-5">
          <div className="mb-3">
            <h3 className="text-sm font-semibold text-[#F4F7FF]">Age Distribution</h3>
            <p className="text-[11px] font-mono text-[#8195B8] h-4 truncate">
              {hoveredAgeBin ?? '18 to 64 years'}
            </p>
          </div>
          <div className="h-36 flex items-end gap-1 border-b border-white/10">
            {eda.ageHistogram.map((bin) => (
              <div
                key={bin.label}
                onMouseEnter={() => setHoveredAgeBin(`Age ${bin.label}: ${bin.count} rows`)}
                onMouseLeave={() => setHoveredAgeBin(null)}
                className="flex-1 h-full flex items-end cursor-pointer group"
              >
                <div
                  className="w-full rounded-t-xs transition-all group-hover:brightness-125"
                  style={{
                    height: `${(bin.count / maxAgeCount) * 100}%`,
                    background: 'linear-gradient(180deg, #873EFF 0%, #315CFF 100%)',
                  }}
                />
              </div>
            ))}
          </div>
          <div className="mt-1.5 flex justify-between text-[10px] font-mono text-[#7D90B2]">
            <span>18</span>
            <span>41</span>
            <span>64</span>
          </div>
        </div>

        <div className="glass-card glass-card-hover rounded-2xl p-5">
          <div className="mb-3">
            <h3 className="text-sm font-semibold text-[#F4F7FF]">BMI Distribution</h3>
            <p className="text-[11px] font-mono text-[#8195B8] h-4 truncate">
              {hoveredBmiBin ?? '16.0 to 53.1'}
            </p>
          </div>
          <div className="h-36 flex items-end gap-1 border-b border-white/10">
            {eda.bmiHistogram.map((bin) => (
              <div
                key={bin.label}
                onMouseEnter={() => setHoveredBmiBin(`BMI ${bin.label}: ${bin.count} rows`)}
                onMouseLeave={() => setHoveredBmiBin(null)}
                className="flex-1 h-full flex items-end cursor-pointer group"
              >
                <div
                  className="w-full rounded-t-xs transition-all group-hover:brightness-125"
                  style={{
                    height: `${(bin.count / maxBmiCount) * 100}%`,
                    background: 'linear-gradient(180deg, #35D9FF 0%, #315CFF 100%)',
                  }}
                />
              </div>
            ))}
          </div>
          <div className="mt-1.5 flex justify-between text-[10px] font-mono text-[#7D90B2]">
            <span>16.0</span>
            <span>34.5</span>
            <span>53.1</span>
          </div>
        </div>

        <div className="glass-card glass-card-hover rounded-2xl p-5">
          <div className="mb-3">
            <h3 className="text-sm font-semibold text-[#F4F7FF]">Number of Children</h3>
            <p className="text-[11px] font-mono text-[#8195B8] h-4 truncate">
              {hoveredChildBin ?? '0 to 5 dependents'}
            </p>
          </div>
          <div className="h-36 flex items-end gap-2 border-b border-white/10">
            {eda.childrenCounts.map((item) => (
              <div
                key={item.children}
                onMouseEnter={() =>
                  setHoveredChildBin(
                    `${item.children} children: ${item.count} rows (mean ${fmt(item.meanCharges)})`
                  )
                }
                onMouseLeave={() => setHoveredChildBin(null)}
                className="flex-1 h-full flex flex-col justify-end items-center cursor-pointer group"
              >
                <div
                  className="w-full rounded-t-xs transition-all group-hover:brightness-125"
                  style={{
                    height: `${(item.count / maxChildrenCount) * 100}%`,
                    background: 'linear-gradient(180deg, #10D6A0 0%, #0C8A69 100%)',
                  }}
                />
              </div>
            ))}
          </div>
          <div className="mt-1.5 flex justify-between px-1 text-[10px] font-mono text-[#7D90B2]">
            {eda.childrenCounts.map((item) => (
              <span key={item.children}>{item.children}</span>
            ))}
          </div>
        </div>

        <div className="glass-card glass-card-hover rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-[#F4F7FF]">Region by Sex</h3>
            <span className="text-[11px] text-[#8195B8]">F / M · Mean</span>
          </div>
          <div className="space-y-3">
            {eda.regionBySex.map((r) => (
              <div key={r.region} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="capitalize text-[#DCE6F9]">{r.region}</span>
                  <span className="font-mono tabular-nums text-[#8195B8]">
                    {r.female} / {r.male} · {Math.round(r.meanCharges / 1000)}k
                  </span>
                </div>
                <div className="space-y-1">
                  <div className="h-1.5 bg-white/8 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#873EFF] to-[#B488FF]"
                      style={{ width: `${(r.female / maxRegionCount) * 100}%` }}
                    />
                  </div>
                  <div className="h-1.5 bg-white/8 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#315CFF] to-[#35D9FF]"
                      style={{ width: `${(r.male / maxRegionCount) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom row: Correlation matrix + Summary statistics + BMI Categories */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 glass-card rounded-2xl p-6">
          <h2 className="text-base font-semibold text-[#F4F7FF] mb-3">
            Pearson Correlation Matrix
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-center border-collapse text-xs">
              <thead>
                <tr className="border-b border-white/10 text-[#8195B8] font-medium">
                  <th className="py-2 text-left">Feature</th>
                  {eda.correlationMatrix.columns.map((col) => (
                    <th key={col} className="py-2 px-2 capitalize">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6">
                {eda.correlationMatrix.columns.map((rowName, rIdx) => (
                  <tr key={rowName}>
                    <td className="py-2.5 text-left font-medium capitalize text-[#E6EEFF]">
                      {rowName}
                    </td>
                    {eda.correlationMatrix.values[rIdx].map((val, cIdx) => {
                      const intensity = Math.min(0.45, Math.abs(val) * 0.42);
                      return (
                        <td
                          key={cIdx}
                          className="py-2.5 px-2 font-mono tabular-nums text-[#F4F7FF]"
                          style={{
                            backgroundColor:
                              rIdx === cIdx
                                ? 'rgba(135, 62, 255, 0.28)'
                                : val >= 0
                                ? `rgba(49, 92, 255, ${intensity.toFixed(3)})`
                                : `rgba(16, 214, 160, ${intensity.toFixed(3)})`,
                          }}
                        >
                          {val.toFixed(3)}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-5 pt-4 border-t border-white/10">
            <h3 className="text-xs font-semibold text-[#DCE6F9] mb-2">BMI Category Breakdown</h3>
            <div className="space-y-1.5 text-xs">
              {eda.bmiCategoryCounts.map((item) => (
                <div key={item.category} className="flex justify-between">
                  <span className="text-[#A3B2CC]">
                    {item.category}{' '}
                    <span className="font-mono tabular-nums text-[#7D90B2]">({item.count})</span>
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-[#35D9FF]">
                    Mean {fmt(item.meanCharges)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 glass-card rounded-2xl p-6">
          <h2 className="text-base font-semibold text-[#F4F7FF] mb-3">
            Descriptive Statistics (Cleaned Dataset)
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-white/10 text-[#8195B8] font-medium">
                  <th className="py-2.5 pr-3">Column</th>
                  <th className="py-2.5 px-3 text-right">Count</th>
                  <th className="py-2.5 px-3 text-right">Mean</th>
                  <th className="py-2.5 px-3 text-right">Std</th>
                  <th className="py-2.5 px-3 text-right">Min</th>
                  <th className="py-2.5 px-3 text-right">Median</th>
                  <th className="py-2.5 pl-3 text-right">Max</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6">
                {eda.summaryStats.map((stat) => (
                  <tr key={stat.column} className="hover:bg-white/[0.03] transition-colors">
                    <td className="py-3 pr-3 font-medium capitalize text-[#E6EEFF]">
                      {stat.column}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#A3B2CC]">
                      {stat.count}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#F4F7FF]">
                      {fmt(stat.mean)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#A3B2CC]">
                      {fmt(stat.std)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#A3B2CC]">
                      {fmt(stat.min)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#35D9FF]">
                      {fmt(stat.median)}
                    </td>
                    <td className="py-3 pl-3 text-right font-mono tabular-nums text-[#F4F7FF]">
                      {fmt(stat.max)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

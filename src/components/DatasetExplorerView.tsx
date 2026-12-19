import React, { useEffect, useState } from 'react';
import {
  ArrowDownUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  RotateCcw,
  Search,
} from 'lucide-react';
import type { CustomerInput } from '../shared/insuranceModel';
import type { DatasetPageResponse, InsuranceRecord, OverviewResponse } from '../types/api';

interface DatasetExplorerViewProps {
  overview: OverviewResponse;
  onInspectInEstimator: (input: CustomerInput) => void;
}

function fmt(n: number): string {
  return n.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export const DatasetExplorerView: React.FC<DatasetExplorerViewProps> = ({
  overview,
  onInspectInEstimator,
}) => {
  const [search, setSearch] = useState('');
  const [smoker, setSmoker] = useState('all');
  const [sex, setSex] = useState('all');
  const [region, setRegion] = useState('all');
  const [bmiCategory, setBmiCategory] = useState('all');
  const [sortBy, setSortBy] = useState('id');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<DatasetPageResponse | null>(null);
  const [loading, setLoading] = useState(false);

  const hasActiveFilters =
    search !== '' || smoker !== 'all' || sex !== 'all' || region !== 'all' || bmiCategory !== 'all';

  const resetFilters = () => {
    setSearch('');
    setSmoker('all');
    setSex('all');
    setRegion('all');
    setBmiCategory('all');
    setPage(1);
  };

  useEffect(() => {
    let cancelled = false;
    const fetchPage = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          search,
          smoker,
          sex,
          region,
          bmiCategory,
          sortBy,
          sortDir,
          page: String(page),
          pageSize: '20',
        });
        const res = await fetch(`/api/dataset?${params.toString()}`);
        if (!res.ok) return;
        const json = (await res.json()) as DatasetPageResponse;
        if (!cancelled) {
          setData(json);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void fetchPage();
    return () => {
      cancelled = true;
    };
  }, [search, smoker, sex, region, bmiCategory, sortBy, sortDir, page]);

  const toggleSort = (col: string) => {
    setPage(1);
    if (sortBy === col) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(col);
      setSortDir('asc');
    }
  };

  const handleExportCsv = () => {
    const header = [
      'id',
      'age',
      'sex',
      'bmi',
      'bmi_category',
      'children',
      'smoker',
      'region',
      'actual_charges',
      'predicted_charges',
      'residual',
    ].join(',');
    const lines = overview.recordsForPlots.map((r) =>
      [
        r.id,
        r.age,
        r.sex,
        r.bmi,
        r.bmiCategory,
        r.children,
        r.smoker,
        r.region,
        r.actualCharges.toFixed(4),
        r.predictedCharges.toFixed(4),
        r.residual.toFixed(4),
      ].join(',')
    );
    const blob = new Blob([[header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'insurance_cleaned_predictions.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F4F7FF] text-balance">
            Cleaned Dataset Explorer
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[#A3B2CC]">
            <span>
              Original rows:{' '}
              <strong className="font-mono text-[#F4F7FF]">
                {overview.dataQuality.originalRows.toLocaleString()}
              </strong>
            </span>
            <span aria-hidden="true" className="text-[#54688A]">
              ·
            </span>
            <span>
              Duplicates removed:{' '}
              <strong className="font-mono text-[#F4F7FF]">
                {overview.dataQuality.duplicateRowsRemoved}
              </strong>
            </span>
            <span aria-hidden="true" className="text-[#54688A]">
              ·
            </span>
            <span>
              Unique rows:{' '}
              <strong className="font-mono text-[#35D9FF]">
                {overview.dataQuality.uniqueRows.toLocaleString()}
              </strong>
            </span>
            <span aria-hidden="true" className="text-[#54688A]">
              ·
            </span>
            <span>
              Missing values:{' '}
              <strong className="font-mono text-[#10D6A0]">
                {overview.dataQuality.missingValues}
              </strong>
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="btn-primary-gradient inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#F4F7FF] rounded-xl whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D9FF]"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Export Predictions CSV</span>
        </button>
      </div>

      <div className="glass-card rounded-2xl p-5 sm:p-6 space-y-4">
        {/* Filter bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative">
            <Search
              className="w-4 h-4 text-[#7D90B2] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              placeholder="Search age, region, BMI..."
              aria-label="Search dataset rows"
              className="w-full pl-9 pr-3 py-2 text-xs text-[#F4F7FF] placeholder:text-[#6F82A3] glass-inset rounded-xl focus:outline-none focus:ring-2 focus:ring-[#35D9FF]"
            />
          </div>

          <div className="relative">
            <select
              value={smoker}
              onChange={(e) => {
                setPage(1);
                setSmoker(e.target.value);
              }}
              aria-label="Filter by smoking status"
              className="studio-select w-full appearance-none pl-3 pr-8 py-2 text-xs rounded-xl focus:outline-none focus:ring-2 focus:ring-[#35D9FF] cursor-pointer"
            >
              <option value="all">All Smoking Statuses</option>
              <option value="no">Non-smoker</option>
              <option value="yes">Smoker</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-[#8195B8] pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
          </div>

          <div className="relative">
            <select
              value={sex}
              onChange={(e) => {
                setPage(1);
                setSex(e.target.value);
              }}
              aria-label="Filter by sex"
              className="studio-select w-full appearance-none pl-3 pr-8 py-2 text-xs rounded-xl focus:outline-none focus:ring-2 focus:ring-[#35D9FF] cursor-pointer"
            >
              <option value="all">All Sexes</option>
              <option value="female">Female</option>
              <option value="male">Male</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-[#8195B8] pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
          </div>

          <div className="relative">
            <select
              value={region}
              onChange={(e) => {
                setPage(1);
                setRegion(e.target.value);
              }}
              aria-label="Filter by region"
              className="studio-select w-full appearance-none pl-3 pr-8 py-2 text-xs rounded-xl focus:outline-none focus:ring-2 focus:ring-[#35D9FF] cursor-pointer"
            >
              <option value="all">All Regions</option>
              <option value="northeast">Northeast</option>
              <option value="northwest">Northwest</option>
              <option value="southeast">Southeast</option>
              <option value="southwest">Southwest</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-[#8195B8] pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
          </div>

          <div className="relative">
            <select
              value={bmiCategory}
              onChange={(e) => {
                setPage(1);
                setBmiCategory(e.target.value);
              }}
              aria-label="Filter by BMI category"
              className="studio-select w-full appearance-none pl-3 pr-8 py-2 text-xs rounded-xl focus:outline-none focus:ring-2 focus:ring-[#35D9FF] cursor-pointer"
            >
              <option value="all">All BMI Categories</option>
              <option value="underweight">Underweight (&lt; 18.5)</option>
              <option value="normal">Normal (18.5–24.9)</option>
              <option value="overweight">Overweight (≥ 25.0)</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-[#8195B8] pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#8195B8] border-b border-white/10 pb-3">
          <span className="font-mono tabular-nums">
            {data ? `${data.total.toLocaleString()} matching records` : 'Loading...'} · Sorted by{' '}
            <span className="text-[#E6EEFF] font-medium">{sortBy}</span> ({sortDir})
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 font-semibold text-[#35D9FF] hover:text-[#8BEBFF] whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              <span>Reset Filters</span>
            </button>
          )}
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/10 text-xs font-medium text-[#8195B8]">
                {[
                  { key: 'id', label: '#', align: 'left' },
                  { key: 'age', label: 'Age', align: 'right' },
                  { key: 'sex', label: 'Sex', align: 'left' },
                  { key: 'bmi', label: 'BMI', align: 'right' },
                  { key: 'bmiCategory', label: 'BMI Band', align: 'left' },
                  { key: 'children', label: 'Children', align: 'right' },
                  { key: 'smoker', label: 'Smoker', align: 'left' },
                  { key: 'region', label: 'Region', align: 'left' },
                  { key: 'actualCharges', label: 'Actual', align: 'right' },
                  { key: 'predictedCharges', label: 'Predicted', align: 'right' },
                  { key: 'residual', label: 'Residual', align: 'right' },
                ].map((col) => (
                  <th
                    key={col.key}
                    className={`py-2.5 px-2.5 ${col.align === 'right' ? 'text-right' : 'text-left'}`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleSort(col.key)}
                      className={`inline-flex items-center gap-1 hover:text-[#F4F7FF] whitespace-nowrap transition-colors ${
                        sortBy === col.key ? 'text-[#35D9FF]' : ''
                      }`}
                    >
                      <span>{col.label}</span>
                      <ArrowDownUp className="w-3 h-3 opacity-60" aria-hidden="true" />
                    </button>
                  </th>
                ))}
                <th className="py-2.5 pl-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/6 text-xs">
              {loading && !data ? (
                <tr>
                  <td colSpan={12} className="py-10 text-center text-[#A3B2CC]">
                    Loading records...
                  </td>
                </tr>
              ) : data && data.rows.length > 0 ? (
                data.rows.map((row: InsuranceRecord) => (
                  <tr key={row.id} className="hover:bg-[#315CFF]/10 transition-colors">
                    <td className="py-2.5 px-2.5 font-mono tabular-nums text-[#6F82A3]">
                      {row.id}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-[#E6EEFF]">
                      {row.age}
                    </td>
                    <td className="py-2.5 px-2.5 capitalize text-[#C8D6F0]">{row.sex}</td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-[#E6EEFF]">
                      {row.bmi.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-2.5 text-[#A3B2CC]">{row.bmiCategory}</td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-[#C8D6F0]">
                      {row.children}
                    </td>
                    <td className="py-2.5 px-2.5">
                      <span
                        className={
                          row.smoker === 'yes'
                            ? 'font-semibold text-[#FBBF24]'
                            : 'text-[#A3B2CC]'
                        }
                      >
                        {row.smoker === 'yes' ? 'Yes' : 'No'}
                      </span>
                    </td>
                    <td className="py-2.5 px-2.5 capitalize text-[#A3B2CC]">{row.region}</td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums font-semibold text-[#F4F7FF]">
                      {fmt(row.actualCharges)}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-[#C8D6F0]">
                      {fmt(row.predictedCharges)}
                    </td>
                    <td
                      className={`py-2.5 px-2.5 text-right font-mono tabular-nums font-medium ${
                        row.residual >= 0 ? 'text-[#35D9FF]' : 'text-[#10D6A0]'
                      }`}
                    >
                      {row.residual >= 0 ? '+' : ''}
                      {fmt(row.residual)}
                    </td>
                    <td className="py-2.5 pl-2.5 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          onInspectInEstimator({
                            age: row.age,
                            sex: row.sex,
                            bmi: row.bmi,
                            children: row.children,
                            smoker: row.smoker,
                            region: row.region,
                          })
                        }
                        className="text-xs font-semibold text-[#B488FF] hover:text-[#35D9FF] whitespace-nowrap transition-colors"
                      >
                        Estimate
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={12} className="py-10 text-center text-[#A3B2CC]">
                    No matching records found. Try clearing one or more filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {data && (
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4 text-xs text-[#A3B2CC]">
            <span className="font-mono tabular-nums">
              Showing {data.total === 0 ? 0 : (data.page - 1) * data.pageSize + 1}–
              {Math.min(data.total, data.page * data.pageSize)} of {data.total.toLocaleString()}{' '}
              records
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={data.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 font-medium text-[#E6EEFF] glass-inset rounded-lg hover:bg-white/10 disabled:opacity-40 whitespace-nowrap shrink-0 transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Prev</span>
              </button>
              <span className="font-mono tabular-nums px-2 text-[#D5E2FF]">
                Page {data.page} / {data.totalPages}
              </span>
              <button
                type="button"
                disabled={data.page >= data.totalPages}
                onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 font-medium text-[#E6EEFF] glass-inset rounded-lg hover:bg-white/10 disabled:opacity-40 whitespace-nowrap shrink-0 transition-colors"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

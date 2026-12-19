import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CalendarClock,
  ChevronDown,
  RotateCcw,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  getBmiCategory,
  TRAINED_MODEL_PARAMS,
  type CustomerInput,
  type Region,
  type Sex,
  type Smoker,
} from '../shared/insuranceModel';
import type { PredictApiResponse } from '../types/api';

interface ChargeEstimatorViewProps {
  initialPreset?: CustomerInput | null;
}

const DEFAULT_INPUT: CustomerInput = {
  age: 35,
  sex: 'male',
  bmi: 28.5,
  children: 2,
  smoker: 'no',
  region: 'southeast',
};

const PRESETS: { label: string; description: string; input: CustomerInput }[] = [
  {
    label: 'Notebook Sample',
    description: '35 yrs · Male · BMI 28.5 · 2 children · Non-smoker',
    input: DEFAULT_INPUT,
  },
  {
    label: 'Young Non-Smoker',
    description: '22 yrs · Female · BMI 21.8 · 0 children · Non-smoker',
    input: {
      age: 22,
      sex: 'female',
      bmi: 21.8,
      children: 0,
      smoker: 'no',
      region: 'northeast',
    },
  },
  {
    label: 'High-Risk Smoker',
    description: '52 yrs · Male · BMI 34.2 · 1 child · Smoker',
    input: {
      age: 52,
      sex: 'male',
      bmi: 34.2,
      children: 1,
      smoker: 'yes',
      region: 'southeast',
    },
  },
];

const REGIONS: { value: Region; label: string }[] = [
  { value: 'northeast', label: 'Northeast' },
  { value: 'northwest', label: 'Northwest' },
  { value: 'southeast', label: 'Southeast' },
  { value: 'southwest', label: 'Southwest' },
];

function formatUnits(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function sliderTrackStyle(value: number, min: number, max: number): React.CSSProperties {
  const pct = Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100));
  return {
    background: `linear-gradient(90deg, #315CFF 0%, #873EFF ${pct}%, rgba(148,179,255,0.18) ${pct}%, rgba(148,179,255,0.18) 100%)`,
  };
}

export const ChargeEstimatorView: React.FC<ChargeEstimatorViewProps> = ({ initialPreset }) => {
  const [form, setForm] = useState<CustomerInput>(initialPreset ?? DEFAULT_INPUT);
  const [ageDraft, setAgeDraft] = useState<string>(String((initialPreset ?? DEFAULT_INPUT).age));
  const [bmiDraft, setBmiDraft] = useState<string>(String((initialPreset ?? DEFAULT_INPUT).bmi));
  const [childrenDraft, setChildrenDraft] = useState<string>(
    String((initialPreset ?? DEFAULT_INPUT).children)
  );
  const [prediction, setPrediction] = useState<PredictApiResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const debounceRef = useRef<number | null>(null);

  const runPrediction = async (input: CustomerInput) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body.error || 'Prediction request failed.');
        return;
      }
      setPrediction(body as PredictApiResponse);
    } catch {
      setError('Unable to reach prediction service.');
    } finally {
      setLoading(false);
    }
  };

  const schedulePrediction = (next: CustomerInput) => {
    if (debounceRef.current !== null) {
      window.clearTimeout(debounceRef.current);
    }
    debounceRef.current = window.setTimeout(() => {
      void runPrediction(next);
    }, 120);
  };

  useEffect(() => {
    return () => {
      if (debounceRef.current !== null) {
        window.clearTimeout(debounceRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (initialPreset) {
      setForm(initialPreset);
      setAgeDraft(String(initialPreset.age));
      setBmiDraft(String(initialPreset.bmi));
      setChildrenDraft(String(initialPreset.children));
      void runPrediction(initialPreset);
    } else {
      void runPrediction(DEFAULT_INPUT);
    }
  }, [initialPreset]);

  const applyPreset = (input: CustomerInput) => {
    setForm(input);
    setAgeDraft(String(input.age));
    setBmiDraft(String(input.bmi));
    setChildrenDraft(String(input.children));
    void runPrediction(input);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const age = ageDraft.trim() === '' ? Number.NaN : Number(ageDraft);
    const bmi = bmiDraft.trim() === '' ? Number.NaN : Number(bmiDraft);
    const children = childrenDraft.trim() === '' ? Number.NaN : Number(childrenDraft);
    if (!Number.isFinite(age) || age < 0 || age > 120) {
      setError('Age must be between 0 and 120.');
      return;
    }
    if (!Number.isFinite(bmi) || bmi <= 0 || bmi > 100) {
      setError('BMI must be greater than 0 and at most 100.');
      return;
    }
    if (!Number.isInteger(children) || children < 0 || children > 20) {
      setError('Children must be a whole number between 0 and 20.');
      return;
    }
    const next: CustomerInput = { ...form, age, bmi, children };
    setForm(next);
    void runPrediction(next);
  };

  const handleSliderOrSelect = (patch: Partial<CustomerInput>, immediate = false) => {
    const next: CustomerInput = { ...form, ...patch };
    setForm(next);
    if (patch.age !== undefined) setAgeDraft(String(patch.age));
    if (patch.bmi !== undefined) setBmiDraft(String(patch.bmi));
    if (patch.children !== undefined) setChildrenDraft(String(patch.children));
    if (immediate) {
      void runPrediction(next);
    } else {
      schedulePrediction(next);
    }
  };

  const currentBmi = Number(bmiDraft);
  const validBmi = Number.isFinite(currentBmi) && currentBmi > 0 ? currentBmi : form.bmi;
  const bmiLabel = getBmiCategory(validBmi);
  const bmiMarkerPct = Math.min(100, Math.max(0, ((validBmi - 14) / (50 - 14)) * 100));

  const maxAbsContribution = prediction
    ? Math.max(1, ...prediction.contributions.map((c) => Math.abs(c.contribution)))
    : 1;

  const netAdjustment = prediction ? prediction.predictedCharges - prediction.intercept : 0;

  const smokerDelta = TRAINED_MODEL_PARAMS.coefficients.smokerYes;
  const counterpartEstimate = prediction
    ? form.smoker === 'yes'
      ? prediction.predictedCharges - smokerDelta
      : prediction.predictedCharges + smokerDelta
    : null;

  return (
    <div className="space-y-6">
      {/* Page Title & Preset Strip */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F4F7FF] text-balance">
            Insurance Charge Estimator
          </h1>
          <p className="mt-1 text-sm text-[#A3B2CC]">
            Adjust policyholder attributes to compute annual and monthly charges in dataset units.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyPreset(preset.input)}
              title={preset.description}
              className="px-3 py-1.5 text-xs font-medium text-[#C8D6F0] bg-[#101D3B]/80 border border-white/12 rounded-lg hover:bg-[#192B56] hover:text-[#F4F7FF] hover:border-[#315CFF]/50 transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D9FF]"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Two-Column Estimator Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Policyholder Profile Card */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 glass-card rounded-2xl p-6 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <h2 className="text-base font-semibold text-[#F4F7FF]">Policyholder Profile</h2>
            <button
              type="button"
              onClick={() => applyPreset(DEFAULT_INPUT)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A3B2CC] hover:text-[#35D9FF] transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>

          {/* Age Slider + Numeric Box */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <label htmlFor="input-age" className="text-sm font-medium text-[#DCE6F9]">
                Age (years)
              </label>
              <input
                id="input-age"
                type="number"
                min={0}
                max={120}
                step={1}
                value={ageDraft}
                onChange={(e) => {
                  const raw = e.target.value;
                  setAgeDraft(raw);
                  if (raw.trim() === '') return;
                  const val = Number(raw);
                  if (Number.isFinite(val) && val >= 0 && val <= 120) {
                    schedulePrediction({ ...form, age: val });
                    setForm((prev) => ({ ...prev, age: val }));
                  }
                }}
                className="w-24 px-3 py-1.5 text-right text-sm font-semibold font-mono tabular-nums text-[#F4F7FF] glass-inset rounded-xl focus:outline-none focus:ring-2 focus:ring-[#35D9FF]"
              />
            </div>
            <input
              type="range"
              aria-label="Age slider"
              min={18}
              max={80}
              step={1}
              value={Math.min(80, Math.max(18, form.age))}
              onChange={(e) => handleSliderOrSelect({ age: Number(e.target.value) })}
              style={sliderTrackStyle(form.age, 18, 80)}
              className="studio-slider"
            />
            <div className="flex justify-between text-[11px] font-mono text-[#7C8FB2]">
              <span>18</span>
              <span>49</span>
              <span>80</span>
            </div>
          </div>

          {/* BMI Slider + Band Ruler */}
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center justify-between gap-3">
              <label htmlFor="input-bmi" className="text-sm font-medium text-[#DCE6F9]">
                BMI{' '}
                <span className="text-[#A3B2CC] font-normal">– {bmiLabel}</span>
              </label>
              <input
                id="input-bmi"
                type="number"
                min={1}
                max={100}
                step={0.1}
                value={bmiDraft}
                onChange={(e) => {
                  const raw = e.target.value;
                  setBmiDraft(raw);
                  if (raw.trim() === '') return;
                  const val = Number(raw);
                  if (Number.isFinite(val) && val > 0 && val <= 100) {
                    schedulePrediction({ ...form, bmi: val });
                    setForm((prev) => ({ ...prev, bmi: val }));
                  }
                }}
                className="w-24 px-3 py-1.5 text-right text-sm font-semibold font-mono tabular-nums text-[#F4F7FF] glass-inset rounded-xl focus:outline-none focus:ring-2 focus:ring-[#35D9FF]"
              />
            </div>
            <input
              type="range"
              aria-label="BMI slider"
              min={14}
              max={50}
              step={0.1}
              value={Math.min(50, Math.max(14, form.bmi))}
              onChange={(e) => handleSliderOrSelect({ bmi: Number(e.target.value) })}
              style={sliderTrackStyle(form.bmi, 14, 50)}
              className="studio-slider"
            />
            <div className="relative h-2 rounded-full overflow-hidden flex bg-white/10">
              <div className="h-full bg-[#35D9FF]/80" style={{ width: '12.5%' }} />
              <div className="h-full bg-[#10D6A0]/85" style={{ width: '18.05%' }} />
              <div className="h-full bg-[#F59E0B]/90 flex-1" />
              <div
                className="absolute top-0 bottom-0 w-1.5 bg-[#F4F7FF] rounded-full shadow-[0_0_8px_#F4F7FF]"
                style={{ left: `calc(${bmiMarkerPct}% - 3px)` }}
              />
            </div>
            <div className="flex justify-between text-[11px] text-[#7C8FB2]">
              <span>Underweight &lt;18.5</span>
              <span>Normal 18.5–24.9</span>
              <span>Overweight ≥25</span>
            </div>
          </div>

          {/* Children & Region */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div>
              <label
                htmlFor="input-children"
                className="block text-xs font-medium text-[#C8D6F0] mb-1.5"
              >
                Children (dependents)
              </label>
              <input
                id="input-children"
                type="number"
                min={0}
                max={20}
                step={1}
                value={childrenDraft}
                onChange={(e) => {
                  const raw = e.target.value;
                  setChildrenDraft(raw);
                  if (raw.trim() === '') return;
                  const val = Number(raw);
                  if (Number.isInteger(val) && val >= 0 && val <= 20) {
                    schedulePrediction({ ...form, children: val });
                    setForm((prev) => ({ ...prev, children: val }));
                  }
                }}
                className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#F4F7FF] glass-inset rounded-xl focus:outline-none focus:ring-2 focus:ring-[#35D9FF]"
              />
            </div>

            <div>
              <label
                htmlFor="input-region"
                className="block text-xs font-medium text-[#C8D6F0] mb-1.5"
              >
                Region
              </label>
              <div className="relative">
                <select
                  id="input-region"
                  value={form.region}
                  onChange={(e) => handleSliderOrSelect({ region: e.target.value as Region }, true)}
                  className="studio-select w-full appearance-none pl-3.5 pr-9 py-2.5 text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-[#35D9FF] cursor-pointer"
                >
                  {REGIONS.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="w-4 h-4 text-[#A3B2CC] pointer-events-none absolute right-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>

          {/* Sex & Smoking Status Segmented Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="block text-xs font-medium text-[#C8D6F0] mb-1.5">Sex</span>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl glass-inset">
                {(['female', 'male'] as Sex[]).map((sexOption) => (
                  <button
                    key={sexOption}
                    type="button"
                    onClick={() => handleSliderOrSelect({ sex: sexOption }, true)}
                    className={`px-3 py-2 text-xs font-semibold rounded-lg capitalize transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D9FF] ${
                      form.sex === sexOption
                        ? 'nav-active-gradient text-[#F4F7FF]'
                        : 'text-[#A3B2CC] hover:text-[#F4F7FF] hover:bg-white/6'
                    }`}
                  >
                    {sexOption}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-[#C8D6F0] mb-1.5">
                Smoking Status
              </span>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl glass-inset">
                {(['no', 'yes'] as Smoker[]).map((smokerOption) => {
                  const isActive = form.smoker === smokerOption;
                  return (
                    <button
                      key={smokerOption}
                      type="button"
                      onClick={() => handleSliderOrSelect({ smoker: smokerOption }, true)}
                      className={`px-3 py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D9FF] ${
                        isActive
                          ? smokerOption === 'yes'
                            ? 'bg-gradient-to-r from-[#D97706] to-[#F59E0B] text-[#050B1C] shadow-[0_6px_18px_-4px_rgba(245,158,11,0.55)]'
                            : 'nav-active-gradient text-[#F4F7FF]'
                          : 'text-[#A3B2CC] hover:text-[#F4F7FF] hover:bg-white/6'
                      }`}
                    >
                      {smokerOption === 'yes' ? 'Smoker' : 'Non-smoker'}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="px-3.5 py-2.5 text-xs font-medium text-red-200 bg-red-950/60 border border-red-500/35 rounded-xl"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-primary-gradient w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-[#F4F7FF] rounded-xl disabled:opacity-60 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D9FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050B1C]"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>{loading ? 'Calculating...' : 'Estimate Charges'}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </form>

        {/* Right: Prediction Result + Contributions + Peers */}
        <div className="lg:col-span-7 space-y-6">
          {/* Prediction Result Hero Card */}
          <div className="glass-card rounded-2xl p-6 relative overflow-hidden">
            <div
              className="pointer-events-none absolute -top-12 -right-12 w-52 h-52 rounded-full blur-3xl opacity-30"
              style={{ background: 'radial-gradient(circle, #35D9FF 0%, #315CFF 50%, transparent 72%)' }}
            />
            <div className="relative z-10 grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
              <div className="sm:col-span-7 space-y-2">
                <p className="text-xs font-medium text-[#A3B2CC]">
                  Estimated Annual Charges (dataset units)
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="text-4xl sm:text-[42px] leading-none font-bold font-mono tabular-nums tracking-tight text-[#F4F7FF]">
                    {prediction ? formatUnits(prediction.predictedCharges) : '—'}
                  </div>
                  <span className="w-8 h-8 rounded-full flex items-center justify-center bg-[#10D6A0]/15 border border-[#10D6A0]/35 text-[#10D6A0]">
                    <TrendingUp className="w-4 h-4" aria-hidden="true" />
                  </span>
                </div>
                {prediction && (
                  <p className="text-xs text-[#8DA2C8] font-mono tabular-nums">
                    Intercept:{' '}
                    <span className="text-[#D5E2FF]">{formatUnits(prediction.intercept)}</span>{' '}
                    <span className={netAdjustment >= 0 ? 'text-[#35D9FF]' : 'text-[#10D6A0]'}>
                      {netAdjustment >= 0 ? '+' : '−'} {formatUnits(Math.abs(netAdjustment))}
                    </span>{' '}
                    feature adjustments
                  </p>
                )}
              </div>

              <div className="sm:col-span-5 sm:border-l sm:border-white/10 sm:pl-6 flex flex-col justify-between gap-2 sm:text-right">
                <div>
                  <p className="text-xs font-medium text-[#A3B2CC]">Monthly Equivalent</p>
                  <div className="mt-1 inline-flex items-center gap-2 sm:justify-end">
                    <span className="text-2xl font-bold font-mono tabular-nums text-[#F4F7FF]">
                      {prediction ? formatUnits(prediction.monthlyEquivalent) : '—'}
                    </span>
                    <span className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#873EFF]/18 border border-[#873EFF]/35 text-[#C19BFF]">
                      <CalendarClock className="w-4 h-4" aria-hidden="true" />
                    </span>
                  </div>
                </div>
                {counterpartEstimate !== null && (
                  <p className="text-xs text-[#8DA2C8]">
                    If {form.smoker === 'yes' ? 'non-smoker' : 'smoker'}:{' '}
                    <span className="font-mono tabular-nums font-semibold text-[#F4F7FF]">
                      {formatUnits(counterpartEstimate)}
                    </span>
                  </p>
                )}
              </div>
            </div>

            {prediction && prediction.predictedCharges < 0 && (
              <div
                role="note"
                className="relative z-10 mt-4 rounded-xl border border-amber-400/25 bg-amber-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-amber-200/90"
              >
                Linear Regression is unbounded and can extrapolate below zero for young,
                low-BMI non-smokers. The exact unmodified model output is shown above.
              </div>
            )}
          </div>

          {/* Pipeline Feature Contributions Table */}
          <div className="glass-card rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-base font-semibold text-[#F4F7FF]">
                Pipeline Feature Contributions
              </h3>
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium">
                <span className="px-2.5 py-1 rounded-full bg-[#315CFF]/18 border border-[#315CFF]/40 text-[#9EC0FF]">
                  Blue increases estimate
                </span>
                <span className="px-2.5 py-1 rounded-full bg-[#10D6A0]/14 border border-[#10D6A0]/35 text-[#5BF2C8]">
                  Emerald reduces estimate
                </span>
              </div>
            </div>

            {prediction ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/10 text-xs font-medium text-[#8195B8]">
                      <th className="py-2.5 pr-3">Feature</th>
                      <th className="py-2.5 px-3">State</th>
                      <th className="py-2.5 px-3 text-right">Weight</th>
                      <th className="py-2.5 pl-3 text-right">Contribution</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/6 text-xs">
                    {prediction.contributions.map((item) => {
                      const pct = Math.min(
                        100,
                        (Math.abs(item.contribution) / maxAbsContribution) * 100
                      );
                      const isZero = Math.abs(item.contribution) < 0.005;
                      const isPositive = item.contribution >= 0;
                      return (
                        <tr
                          key={item.key}
                          className="hover:bg-white/[0.03] transition-colors"
                        >
                          <td className="py-2.5 pr-3 font-medium text-[#E6EEFF]">{item.label}</td>
                          <td className="py-2.5 px-3 text-[#A3B2CC] capitalize">{item.rawValue}</td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#9DB0CF]">
                            {item.coefficient >= 0 ? '+' : ''}
                            {formatUnits(item.coefficient)}
                          </td>
                          <td className="py-2.5 pl-3 text-right">
                            <div className="inline-flex items-center justify-end gap-3 min-w-[146px]">
                              <div className="w-16 h-2 bg-white/8 rounded-full overflow-hidden hidden sm:block">
                                <div
                                  className="h-full rounded-full transition-all duration-200"
                                  style={{
                                    width: isZero ? '0%' : `${Math.max(4, pct)}%`,
                                    background: isPositive
                                      ? 'linear-gradient(90deg, #315CFF 0%, #873EFF 100%)'
                                      : 'linear-gradient(90deg, #0AA67D 0%, #10D6A0 100%)',
                                    boxShadow: isZero
                                      ? 'none'
                                      : isPositive
                                      ? '0 0 10px rgba(49,92,255,0.55)'
                                      : '0 0 10px rgba(16,214,160,0.45)',
                                  }}
                                />
                              </div>
                              <span
                                className={`font-mono tabular-nums font-semibold min-w-[82px] ${
                                  isZero
                                    ? 'text-[#64789B]'
                                    : isPositive
                                    ? 'text-[#35D9FF]'
                                    : 'text-[#10D6A0]'
                                }`}
                              >
                                {item.contribution >= 0 ? '+' : ''}
                                {formatUnits(item.contribution)}
                              </span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="h-48 flex items-center justify-center text-sm text-[#A3B2CC]">
                Calculating feature contributions...
              </div>
            )}
          </div>

          {/* Closest Profiles in Cleaned Dataset */}
          {prediction && prediction.nearestPeers.length > 0 && (
            <div className="glass-card rounded-2xl p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                <h3 className="text-sm font-semibold text-[#F4F7FF]">
                  Closest Profiles in Cleaned Dataset
                </h3>
                <span className="text-xs text-[#8195B8]">
                  Click any row to load its profile into the estimator
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/10 text-xs font-medium text-[#8195B8]">
                      <th className="py-2 pr-3">Age</th>
                      <th className="py-2 px-2">Sex</th>
                      <th className="py-2 px-2 text-right">BMI</th>
                      <th className="py-2 px-2 text-right">Children</th>
                      <th className="py-2 px-2">Smoker</th>
                      <th className="py-2 px-2">Region</th>
                      <th className="py-2 pl-2 text-right">Actual Charges</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/6 text-xs">
                    {prediction.nearestPeers.map((peer) => (
                      <tr
                        key={peer.id}
                        onClick={() =>
                          applyPreset({
                            age: peer.age,
                            sex: peer.sex,
                            bmi: peer.bmi,
                            children: peer.children,
                            smoker: peer.smoker,
                            region: peer.region,
                          })
                        }
                        className="hover:bg-[#315CFF]/12 cursor-pointer transition-colors"
                      >
                        <td className="py-2.5 pr-3 font-mono tabular-nums text-[#E6EEFF]">
                          {peer.age}
                        </td>
                        <td className="py-2.5 px-2 capitalize text-[#C8D6F0]">{peer.sex}</td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#C8D6F0]">
                          {peer.bmi.toFixed(1)}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#C8D6F0]">
                          {peer.children}
                        </td>
                        <td className="py-2.5 px-2">
                          <span
                            className={
                              peer.smoker === 'yes'
                                ? 'font-semibold text-[#FBBF24]'
                                : 'text-[#A3B2CC]'
                            }
                          >
                            {peer.smoker === 'yes' ? 'Yes' : 'No'}
                          </span>
                        </td>
                        <td className="py-2.5 px-2 capitalize text-[#A3B2CC]">{peer.region}</td>
                        <td className="py-2.5 pl-2 text-right font-mono tabular-nums font-semibold text-[#F4F7FF]">
                          {formatUnits(peer.actualCharges)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

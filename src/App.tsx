import React, { useEffect, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  BarChart3,
  Calculator,
  ChevronRight,
  Rocket,
  Table2,
  UserRound,
} from 'lucide-react';
import { BrandMark } from './components/BrandMark';
import { ChargeEstimatorView } from './components/ChargeEstimatorView';
import { DatasetExplorerView } from './components/DatasetExplorerView';
import { ExploratoryAnalysisView } from './components/ExploratoryAnalysisView';
import { LandingPage, type WorkspaceTab } from './components/LandingPage';
import { ModelDiagnosticsView } from './components/ModelDiagnosticsView';
import type { CustomerInput } from './shared/insuranceModel';
import type { OverviewResponse } from './types/api';

const NAV_ITEMS: { id: WorkspaceTab; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'estimator', label: 'Charge Estimator', icon: Calculator },
  { id: 'diagnostics', label: 'Model Diagnostics', icon: Activity },
  { id: 'eda', label: 'Exploratory Analysis', icon: BarChart3 },
  { id: 'dataset', label: 'Dataset Explorer', icon: Table2 },
];

export default function App() {
  const [inWorkspace, setInWorkspace] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('estimator');
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [estimatorPreset, setEstimatorPreset] = useState<CustomerInput | null>(null);

  useEffect(() => {
    let cancelled = false;
    const loadOverview = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch('/api/overview');
        if (!res.ok) {
          throw new Error('Failed to load model overview');
        }
        const json = (await res.json()) as OverviewResponse;
        if (!cancelled) {
          setOverview(json);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load workspace data.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void loadOverview();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleEnterWorkspace = (initialTab: WorkspaceTab = 'estimator') => {
    setActiveTab(initialTab);
    setInWorkspace(true);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleInspectInEstimator = (input: CustomerInput) => {
    setEstimatorPreset(input);
    setActiveTab('estimator');
    setInWorkspace(true);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  if (!inWorkspace) {
    return <LandingPage overview={overview} onEnterWorkspace={handleEnterWorkspace} />;
  }

  const currentNav = NAV_ITEMS.find((item) => item.id === activeTab)!;

  return (
    <div className="min-h-screen workspace-canvas text-[#F4F7FF] flex flex-col lg:flex-row relative overflow-x-hidden">
      {/* Subtle decorative sweeping wave behind workspace */}
      <svg
        className="pointer-events-none fixed inset-0 w-full h-full opacity-25 -z-0"
        preserveAspectRatio="none"
        viewBox="0 0 1440 900"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="wsWave" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#873EFF" stopOpacity="0" />
            <stop offset="55%" stopColor="#315CFF" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#35D9FF" stopOpacity="0.35" />
          </linearGradient>
        </defs>
        <path
          d="M180 200 C480 40, 880 340, 1480 120"
          fill="none"
          stroke="url(#wsWave)"
          strokeWidth="2"
        />
      </svg>

      {/* Persistent Left Glass Sidebar */}
      <aside className="relative z-20 w-full lg:w-[248px] lg:shrink-0 glass-sidebar border-b lg:border-b-0 lg:border-r flex flex-col">
        <div className="px-5 py-4 lg:py-5 border-b border-white/10 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setInWorkspace(false)}
            className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D9FF] hover:opacity-90 transition-opacity"
          >
            <BrandMark />
          </button>

          <button
            type="button"
            onClick={() => setInWorkspace(false)}
            className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#A3B2CC] hover:text-[#F4F7FF] bg-white/5 border border-white/10 rounded-lg whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Overview</span>
          </button>
        </div>

        <nav
          aria-label="Workspace navigation"
          className="px-3 py-3 lg:py-5 flex lg:flex-col gap-1.5 overflow-x-auto"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-xl transition-all whitespace-nowrap shrink-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D9FF] ${
                  isActive
                    ? 'nav-active-gradient text-[#F4F7FF]'
                    : 'text-[#A3B2CC] hover:text-[#F4F7FF] hover:bg-white/6'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#F4F7FF]' : 'text-[#879CC2]'}`}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Bottom Sidebar Summary & Visual Card */}
        <div className="mt-auto hidden lg:flex flex-col gap-3 p-4">
          {overview && (
            <div className="rounded-xl bg-[#050B1C]/55 border border-white/10 px-4 py-3 text-xs space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-[#8195B8]">Algorithm</span>
                <span className="font-medium text-[#E6EEFF]">{overview.metrics.algorithm}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#8195B8]">Test R²</span>
                <span className="font-mono tabular-nums font-semibold text-[#35D9FF]">
                  {overview.metrics.r2.toFixed(4)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#8195B8]">Cleaned Rows</span>
                <span className="font-mono tabular-nums font-medium text-[#E6EEFF]">
                  {overview.dataQuality.uniqueRows.toLocaleString()}
                </span>
              </div>
            </div>
          )}

          {/* Futuristic Mini Visual Card matching Reference Image 2 */}
          <div className="relative rounded-2xl p-4 overflow-hidden border border-white/12 bg-gradient-to-br from-[#14234E]/90 via-[#0E1938]/90 to-[#1B1248]/90 text-center">
            <div
              className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 w-28 h-28 rounded-full blur-2xl opacity-55"
              style={{ background: 'radial-gradient(circle, #873EFF 0%, #315CFF 50%, transparent 75%)' }}
            />
            <div className="relative z-10 flex flex-col items-center">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-white/10 border border-white/15 mb-2.5 text-[#35D9FF]">
                <Rocket className="w-5 h-5" aria-hidden="true" />
              </div>
              <p className="text-xs font-semibold text-[#F4F7FF]">Explore.</p>
              <p className="text-[11px] text-[#A3B2CC] mt-0.5">Analyze. Predict.</p>
              <div className="mt-3 w-full h-1 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{
                    width:
                      activeTab === 'estimator'
                        ? '25%'
                        : activeTab === 'diagnostics'
                        ? '50%'
                        : activeTab === 'eda'
                        ? '75%'
                        : '100%',
                    background: 'linear-gradient(90deg, #35D9FF 0%, #873EFF 100%)',
                    transition: 'width 260ms cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setInWorkspace(false)}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-[#A3B2CC] hover:text-[#F4F7FF] hover:bg-white/6 border border-white/10 rounded-xl transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to Overview</span>
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="relative z-10 flex-1 flex flex-col min-w-0">
        <header className="glass-topbar border-b px-5 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-2 text-sm text-[#8BA2CE] whitespace-nowrap truncate">
            <button
              type="button"
              onClick={() => setInWorkspace(false)}
              className="hover:text-[#F4F7FF] transition-colors font-medium text-[#B488FF]"
            >
              Overview
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-[#5D7399] shrink-0" aria-hidden="true" />
            <span className="font-medium text-[#F4F7FF] truncate">{currentNav.label}</span>
          </div>

          <button
            type="button"
            onClick={() =>
              handleInspectInEstimator({
                age: 35,
                sex: 'male',
                bmi: 28.5,
                children: 2,
                smoker: 'no',
                region: 'southeast',
              })
            }
            className="btn-primary-gradient inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 text-xs font-semibold text-[#F4F7FF] rounded-xl whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D9FF]"
          >
            <UserRound className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Load Sample Customer</span>
          </button>
        </header>

        <main className="flex-1 p-5 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {loading ? (
            <div className="glass-card rounded-2xl p-12 flex flex-col items-center justify-center gap-3 text-center">
              <div className="w-8 h-8 rounded-full border-2 border-[#315CFF]/30 border-t-[#35D9FF] animate-spin" />
              <p className="text-sm text-[#A3B2CC]">Loading dataset and model metrics...</p>
            </div>
          ) : error ? (
            <div
              role="alert"
              className="rounded-2xl p-6 text-sm text-red-200 bg-red-950/50 border border-red-500/35"
            >
              {error}
            </div>
          ) : (
            <div key={activeTab} className="animate-fade-in">
              {activeTab === 'estimator' && (
                <ChargeEstimatorView initialPreset={estimatorPreset} />
              )}
              {activeTab === 'diagnostics' && overview && (
                <ModelDiagnosticsView
                  overview={overview}
                  onInspectInEstimator={handleInspectInEstimator}
                />
              )}
              {activeTab === 'eda' && overview && <ExploratoryAnalysisView overview={overview} />}
              {activeTab === 'dataset' && overview && (
                <DatasetExplorerView
                  overview={overview}
                  onInspectInEstimator={handleInspectInEstimator}
                />
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

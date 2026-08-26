import { useEffect, useState } from 'react';
import { Moon, RotateCcw, Save, Settings2, Sun } from 'lucide-react';
import clsx from 'clsx';
import { useApi } from '../hooks/useApi';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../context/ThemeContext';
import { Card, Loading, ConfirmDialog, PolicyFlag } from '../components/ui';
import type { SettingsData } from '../types';

export default function SettingsPage() {
  const toast = useToast();
  const settings = useApi<SettingsData>('/settings');
  const { theme, toggle } = useTheme();
  const [thresholdPct, setThresholdPct] = useState(95);
  const [dirty, setDirty] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (settings.data) {
      setThresholdPct(Math.round(settings.data.requiredPrecision * 100));
      setDirty(false);
    }
  }, [settings.data]);

  if (settings.loading && !settings.data) return <Loading label="Loading settings…" />;
  if (!settings.data) return null;

  const saveThreshold = async () => {
    setBusy(true);
    try {
      await api.put('/settings', { requiredPrecision: thresholdPct / 100 });
      toast('success', `Hard-action precision threshold saved at ${thresholdPct}%.`);
      void settings.reload();
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Failed to save');
    } finally {
      setBusy(false);
    }
  };

  const resetDemo = async () => {
    try {
      await api.post('/simulation/reset', {});
      await api.put('/settings', { precisionOverride: null });
      toast('info', 'Demo environment fully reset.');
      void settings.reload();
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Reset failed');
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Card>
        <h1 className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
          <Settings2 className="h-5 w-5 text-brand-500" /> Preferences
        </h1>

        <div className="mt-4 flex items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div>
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">Appearance</p>
            <p className="text-xs text-slate-400">Dark mode is easier on the eyes for late-night judging.</p>
          </div>
          <button onClick={toggle} className="btn-secondary">
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            {theme === 'dark' ? 'Light mode' : 'Dark mode'}
          </button>
        </div>

        <div className="mt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">Hard-action precision threshold</p>
              <p className="text-xs leading-snug text-slate-400">
                Suspensions are only permitted when validated precision meets this bar. Track policy default: ≥95%.
              </p>
            </div>
            <span className={clsx('rounded-lg px-2.5 py-1 text-lg font-black tabular-nums', thresholdPct > 95 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400' : thresholdPct === 95 ? 'bg-brand-100 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300' : 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400')}>
              {thresholdPct}%
            </span>
          </div>
          <input
            type="range"
            min={50}
            max={99}
            step={1}
            value={thresholdPct}
            onChange={(e) => {
              setThresholdPct(Number(e.target.value));
              setDirty(true);
            }}
            className="mt-2 w-full accent-brand-600"
          />
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400">50% (loose)</span>
            <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400">99% (strict)</span>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <button onClick={() => void saveThreshold()} disabled={!dirty || busy} className="btn-primary !py-2 text-xs">
              <Save className="h-4 w-4" /> Save threshold
            </button>
            {!dirty && <span className="text-[11px] italic text-slate-400">Saved value in effect.</span>}
          </div>
        </div>
      </Card>

      <Card>
        <h2 className="font-bold text-slate-900 dark:text-white">Guardrail state</h2>
        <dl className="mt-3 grid gap-3 sm:grid-cols-2">
          <KV k="Validated precision" v={`${((settings.data.validatedPrecision ?? 0) * 100).toFixed(1)}%`} />
          <KV k="Required precision" v={`${Math.round(settings.data.requiredPrecision * 100)}%`} />
        </dl>
        <div className="mt-3 flex flex-wrap gap-2">
          {settings.data.overrideActive ? (
            <span className="rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-700 ring-1 ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-400 dark:ring-amber-500/30">
              ⚠ Simulated precision override ACTIVE — clear it before the final demo run
            </span>
          ) : (
            <PolicyFlag ok>No precision override active</PolicyFlag>
          )}
          <PolicyFlag ok={settings.data.demoMode}>Demo mode</PolicyFlag>
        </div>
        {settings.data.overrideActive && (
          <button
            onClick={async () => {
              await api.put('/settings', { precisionOverride: null });
              toast('info', 'Simulated precision cleared.');
              void settings.reload();
            }}
            className="btn-secondary mt-3"
          >
            <RotateCcw className="h-4 w-4" /> Clear simulated override
          </button>
        )}
      </Card>

      <Card>
        <h2 className="font-bold text-slate-900 dark:text-white">Demo environment</h2>
        <p className="mt-1 text-sm leading-snug text-slate-500 dark:text-slate-400">
          Reset restores the deterministic seed, removes injected scenario cases and clears fairness mitigation + overrides.
          Use it between demo runs for a clean slate.
        </p>
        <ConfirmDialog
          open={resetOpen}
          onClose={() => setResetOpen(false)}
          onConfirm={() => void resetDemo()}
          danger
          title="Full environment reset?"
          confirmLabel="Reset now"
          body="All simulated cases and entities will be removed; thresholds return to defaults after reseed. Baseline data regenerates identically."
        />
        <button onClick={() => setResetOpen(true)} className="btn-danger mt-4">
          <RotateCcw className="h-4 w-4" /> Reset demo environment
        </button>
      </Card>
    </div>
  );
}

function KV({ k, v }: { k: string; v: string }) {
  return (
    <div className="rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/50">
      <dt className="text-[10px] font-black uppercase tracking-widest text-slate-400">{k}</dt>
      <dd className="mt-0.5 text-xl font-black tabular-nums text-slate-900 dark:text-white">{v}</dd>
    </div>
  );
}

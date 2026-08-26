import { useState } from 'react';
import { AlertTriangle, BarChart3, CheckCircle2, Scale, Sparkles } from 'lucide-react';
import clsx from 'clsx';
import { useApi } from '../hooks/useApi';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { Card, Loading, PolicyFlag, ErrorState, ConfirmDialog } from '../components/ui';
import type { FairnessData } from '../types';

export default function Fairness() {
  const toast = useToast();
  const fairness = useApi<FairnessData>('/fairness');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  if (fairness.loading && !fairness.data) return <Loading label="Computing cohort metrics…" />;
  if (fairness.error && !fairness.data) return <ErrorState message={fairness.error} onRetry={fairness.reload} />;
  const d = fairness.data;
  if (!d) return null;

  const mitigate = async () => {
    setBusy(true);
    try {
      await api.post('/fairness/mitigate', {});
      toast('success', 'Mitigation applied: East-region decisions now require additional human review.');
      void fairness.reload();
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Failed');
    } finally {
      setBusy(false);
      setConfirmOpen(false);
    }
  };

  return (
    <div className="space-y-5">
      <Card className={clsx(d.overallStatus === 'WARNING' ? '!border-amber-300 dark:!border-amber-500/40' : '')}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className={clsx('flex items-center gap-2 text-lg font-extrabold tracking-tight', d.overallStatus === 'WARNING' ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400')}>
              {d.overallStatus === 'WARNING' ? <AlertTriangle className="h-5 w-5" /> : <CheckCircle2 className="h-5 w-5" />}
              {d.statusLabel}
            </h1>
            <p className="mt-1 max-w-3xl text-sm leading-snug text-slate-500 dark:text-slate-400">{d.note}</p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <PolicyFlag ok>Parity ratio tolerance: {d.tolerance.minRatio.toFixed(2)}–{d.tolerance.maxRatio.toFixed(2)}</PolicyFlag>
              <PolicyFlag ok>No sensitive attributes used</PolicyFlag>
              <PolicyFlag ok>Operational cohorts only</PolicyFlag>
            </div>
          </div>
        </div>
      </Card>

      {d.flaggedDisparity && (
        <Card className="!border-amber-300 bg-gradient-to-br from-amber-50/70 to-white dark:border-amber-500/30 dark:from-amber-500/5 dark:to-transparent">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-amber-600 dark:text-amber-400">
                <AlertTriangle className="h-4 w-4" /> Flagged disparity
              </p>
              <h2 className="mt-1.5 text-base font-extrabold text-slate-900 dark:text-white">
                {d.flaggedDisparity.cohortName} — {d.flaggedDisparity.metric}
              </h2>
              <dl className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm">
                <div>
                  <dt className="inline font-semibold text-slate-500 dark:text-slate-400">Value: </dt>
                  <dd className="inline font-black tabular-nums text-slate-900 dark:text-white">{d.flaggedDisparity.value}</dd>
                </div>
                <div>
                  <dt className="inline font-semibold text-slate-500 dark:text-slate-400">Parity ratio: </dt>
                  <dd className={clsx('inline font-black tabular-nums', d.flaggedDisparity.parityRatio > d.tolerance.maxRatio ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900')}>
                    {d.flaggedDisparity.parityRatio}
                  </dd>
                </div>
                <div>
                  <dt className="inline font-semibold text-slate-500 dark:text-slate-400">Mitigation status: </dt>
                  <dd className={clsx('inline font-bold', d.flaggedDisparity.mitigated ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400')}>
                    {d.flaggedDisparity.mitigated ? 'APPLIED ✓' : 'PENDING'}
                  </dd>
                </div>
              </dl>
              <p className="mt-2 max-w-2xl rounded-lg bg-white/70 p-3 text-xs leading-relaxed text-slate-600 ring-1 ring-amber-200 dark:bg-slate-900/60 dark:text-slate-300 dark:ring-amber-500/20">
                <b>Recommended mitigation:</b> {d.flaggedDisparity.mitigation}
              </p>
            </div>
            {!d.flaggedDisparity.mitigated && (
              <button onClick={() => setConfirmOpen(true)} disabled={busy} className="btn-primary shrink-0">
                <Sparkles className="h-4 w-4" /> Apply mitigation
              </button>
            )}
          </div>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {d.cohorts.map((c) => (
          <Card key={c.id}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-sm font-extrabold tracking-tight text-slate-900 dark:text-white">
                <BarChart3 className="h-4 w-4 text-brand-500" /> {c.name}
              </h3>
              <span
                className={clsx(
                  'rounded-md px-2 py-0.5 text-[11px] font-bold',
                  c.flagged ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400'
                )}
              >
                worst ratio {c.worstRatio}
              </span>
            </div>
            <div className="-mx-1 mt-3 overflow-x-auto">
              <table className="w-full min-w-[420px]">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800">
                    <th className="th">Group</th>
                    <th className="th text-right">Action rate</th>
                    <th className="th text-right">FPR</th>
                    <th className="th text-right">Appeal success</th>
                    <th className="th text-right">Parity</th>
                  </tr>
                </thead>
                <tbody>
                  {c.groups.map((g) => (
                    <tr key={g.label} className={clsx('border-b border-slate-100 last:border-0 dark:border-slate-800', g.flagged && 'bg-amber-50/60 dark:bg-amber-500/5')}>
                      <td className="td text-xs font-semibold text-slate-700 dark:text-slate-200">
                        {g.label}
                        {g.flagged && <span className="ml-1.5 text-[10px] font-black uppercase text-amber-600 dark:text-amber-400">flagged</span>}
                      </td>
                      <td className="td text-right text-xs font-bold tabular-nums">{g.actionRate}%</td>
                      <td className="td text-right text-xs tabular-nums text-slate-500">{g.fpr}%</td>
                      <td className="td text-right text-xs tabular-nums text-slate-500">{g.appealSuccess}%</td>
                      <td className={clsx('td text-right text-xs font-black tabular-nums', g.flagged ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400')}>
                        {g.parityRatio}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        ))}
      </div>

      <Card>
        <h3 className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
          <Scale className="h-4 w-4 text-violet-500" /> How fairness is monitored here
        </h3>
        <ul className="mt-2 space-y-1.5 text-sm text-slate-500 dark:text-slate-400">
          <li>• Action-rate parity is computed per legitimate operational cohort (tenure, size, region) — never on sensitive personal attributes.</li>
          <li>• A parity ratio outside [{d.tolerance.minRatio}, {d.tolerance.maxRatio}] flags the group for review.</li>
          <li>• Mitigations are conservative: additional human review and threshold re-weighting — never automated harsher treatment.</li>
          <li>• All monitoring events are written to the audit trail.</li>
        </ul>
      </Card>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => void mitigate()}
        title="Apply fairness mitigation?"
        confirmLabel="Apply mitigation"
        body="East-region affected-cohort decisions will be routed to additional human review and delivery-signal thresholds re-weighted until parity recovers. This is audited."
      />
    </div>
  );
}

import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, FlaskConical, Gauge, Lock, RotateCcw, Scale, Undo2, Zap } from 'lucide-react';
import clsx from 'clsx';
import { useApi } from '../hooks/useApi';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { Card, LevelPill, Loading, PolicyFlag, RiskBadge, ErrorState, ConfirmDialog } from '../components/ui';
import type { GuardrailState, RecommendedAction } from '../types';

interface RemediationLevelDef {
  level: number;
  id: string;
  name: string;
  description: string;
  incomeAffecting: boolean;
  example: string;
}

interface RemediationOverview {
  levels: RemediationLevelDef[];
  guardrail: {
    validatedPrecision: number;
    requiredPrecision: number;
    overrideActive: boolean;
    policyText: string;
  };
  cases: {
    id: string;
    title: string;
    risk: number;
    confidence: number;
    recommendedAction: RecommendedAction;
    appliedActionId: string | null;
  }[];
}

interface Evaluation {
  allowed: boolean;
  requiresHumanReview: boolean;
  downgradedTo?: string | null;
  requestedAction?: string;
  actionLabel: string;
  reason: string;
  incomeAffecting?: boolean;
  guardrail: GuardrailState;
}

export default function Remediation() {
  const toast = useToast();
  const overview = useApi<RemediationOverview>('/remediation');
  const [selectedCase, setSelectedCase] = useState<string | null>(null);
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  const [busy, setBusy] = useState(false);
  const [simOpen, setSimOpen] = useState(false);

  const data = overview.data;

  const selected = useMemo(() => data?.cases.find((c) => c.id === selectedCase) ?? null, [data, selectedCase]);

  if (overview.loading && !overview.data) return <Loading label="Loading remediation policy…" />;
  if (overview.error && !overview.data) return <ErrorState message={overview.error} onRetry={overview.reload} />;
  if (!data) return null;

  const g = data.guardrail;
  const precisionPct = (g.validatedPrecision * 100).toFixed(1);
  const requiredPct = Math.round(g.requiredPrecision * 100);

  const evaluate = async (caseId: string, requestedAction: string) => {
    setBusy(true);
    setEvaluation(null);
    try {
      const ev = await api.post<Evaluation>('/remediation/evaluate', { caseId, requestedAction });
      setEvaluation(ev);
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Evaluation failed');
    } finally {
      setBusy(false);
    }
  };

  const attemptHardSuspension = async () => {
    if (!selectedCase) return;
    setBusy(true);
    try {
      await api.post('/remediation/apply', { caseId: selectedCase, requestedAction: 'HARD_SUSPENSION' });
      toast('success', 'Hard suspension applied.');
      void overview.reload();
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Blocked';
      toast('error', msg.includes('precision') || msg.includes('guardrail')
        ? `BLOCKED BY GUARDRAIL — ${msg}`
        : msg);
      void evaluate(selectedCase, 'HARD_SUSPENSION');
      void overview.reload();
    } finally {
      setBusy(false);
    }
  };

  const toggleSimulate = async () => {
    setBusy(true);
    try {
      if (g.overrideActive) {
        await api.put('/settings', { precisionOverride: null });
        toast('info', 'Simulated precision cleared — back to the real 93.4% validated score.');
      } else {
        await api.put('/settings', { precisionOverride: 0.972 });
        toast('success', 'Simulating validated precision of 97.2% — hard actions now pass the guardrail. Reset when done!');
      }
      void overview.reload();
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Guardrail hero */}
      <Card className="relative overflow-hidden">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-brand-100 opacity-40 blur-3xl dark:bg-brand-500/10" />
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
              <Gauge className="h-5 w-5 text-brand-600" /> Hard-Action Precision Guardrail
            </h1>
            <p className="mt-1 max-w-2xl text-sm leading-snug text-slate-500 dark:text-slate-400">{g.policyText}</p>
          </div>
          <button onClick={toggleSimulate} disabled={busy} className={clsx('btn', g.overrideActive ? 'btn-secondary' : 'btn-primary')}>
            {g.overrideActive ? <Undo2 className="h-4 w-4" /> : <FlaskConical className="h-4 w-4" />}
            {g.overrideActive ? 'Clear simulated precision' : 'Simulate 97.2% precision'}
          </button>
        </div>

        <div className="mt-6">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div className="flex items-baseline gap-2">
              <span className={clsx('text-4xl font-black tabular-nums tracking-tight', g.validatedPrecision >= g.requiredPrecision ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400')}>
                {precisionPct}%
              </span>
              <span className="text-sm font-semibold text-slate-400">validated precision</span>
              {g.overrideActive && (
                <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-700 dark:bg-amber-500/15 dark:text-amber-400">
                  SIMULATED
                </span>
              )}
            </div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Required for hard actions: <b className="text-slate-700 dark:text-slate-200">≥ {requiredPct}%</b>
            </p>
          </div>

          <div className="relative mt-2 h-4 w-full overflow-hidden rounded-full bg-slate-100 ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
            <div
              className={clsx('h-full rounded-full transition-all duration-700', g.validatedPrecision >= g.requiredPrecision ? 'bg-gradient-to-r from-emerald-400 to-emerald-500' : 'bg-gradient-to-r from-rose-400 to-rose-500')}
              style={{ width: `${Math.min(100, g.validatedPrecision * 100)}%` }}
            />
            <div className="absolute inset-y-0 w-0.5 bg-slate-900 dark:bg-white" style={{ left: `${requiredPct}%` }} />
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <PolicyFlag ok={g.validatedPrecision >= g.requiredPrecision}>
              {g.validatedPrecision >= g.requiredPrecision ? 'Hard actions ELIGIBLE' : `Below ${requiredPct}% — hard actions BLOCKED → human review`}
            </PolicyFlag>
            <PolicyFlag ok>Downgrade path automatic</PolicyFlag>
            <PolicyFlag ok>Every block audited</PolicyFlag>
          </div>
        </div>
      </Card>

      <div className="grid gap-5 xl:grid-cols-[380px_1fr]">
        {/* Case picker + ladder */}
        <div className="space-y-5">
          <Card>
            <h2 className="font-bold text-slate-900 dark:text-white">Try it live</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Pick a case, then attempt a <b>Hard Suspension</b>. With the default 93.4% validated precision the policy engine will refuse and route to human review.
            </p>
            <label className="label mt-3">Case</label>
            <select
              className="input"
              value={selectedCase ?? ''}
              onChange={(e) => {
                setSelectedCase(e.target.value || null);
                setEvaluation(null);
              }}
            >
              <option value="">Choose a case…</option>
              {data.cases.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.id} · Risk {c.risk} · {c.recommendedAction.actionLabel}
                </option>
              ))}
            </select>

            {selected && (
              <>
                <div className="mt-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
                  <div className="flex items-center justify-between gap-2">
                    <Link to={`/investigations/${selected.id}`} className="text-xs font-bold text-brand-600 hover:underline dark:text-brand-400">
                      {selected.title}
                    </Link>
                    <RiskBadge risk={selected.risk} size="sm" />
                  </div>
                  <p className="mt-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                    Recommended: {selected.recommendedAction.actionLabel} · confidence {selected.confidence.toFixed(1)}%
                    {selected.appliedActionId && <span className="ml-1 text-emerald-600 dark:text-emerald-400">· applied ✓</span>}
                  </p>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    onClick={() => void evaluate(selectedCase!, selected.recommendedAction.actionId)}
                    disabled={busy}
                    className="btn-secondary"
                  >
                    <Scale className="h-4 w-4" /> Evaluate recommended
                  </button>
                  <ConfirmDialog
                    open={simOpen}
                    onClose={() => setSimOpen(false)}
                    onConfirm={() => void attemptHardSuspension()}
                    danger
                    title="Attempt hard suspension?"
                    confirmLabel="Attempt suspension"
                    body={
                      <>
                        This deliberately triggers the guardrail demo: with validated precision at{' '}
                        <b>{g.overrideActive ? '97.2% (simulated)' : '93.4%'}</b>, the engine will{' '}
                        {g.overrideActive ? 'allow the hard action (still routed via policy checks).' : 'block it and route the case to human review.'}
                      </>
                    }
                  />
                  <button onClick={() => setSimOpen(true)} disabled={busy} className="btn-danger col-span-2">
                    <Lock className="h-4 w-4" /> Attempt HARD SUSPENSION (L5)
                  </button>
                </div>
              </>
            )}
          </Card>

          <Card>
            <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Zap className="h-4 w-4 text-violet-500" /> Graduated ladder L0–L5
            </h3>
            <ol className="space-y-2.5">
              {data.levels.map((l) => (
                <li key={l.id} className="rounded-xl border border-slate-100 p-3 transition-colors hover:border-brand-200 hover:bg-brand-50/40 dark:border-slate-800 dark:hover:border-brand-500/30 dark:hover:bg-brand-500/5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <LevelPill level={l.level} />
                      <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{l.name}</p>
                    </div>
                    {l.incomeAffecting && (
                      <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-700 dark:bg-amber-500/10 dark:text-amber-400">
                        Income-affecting
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs leading-snug text-slate-500 dark:text-slate-400">{l.description}</p>
                  <p className="mt-1 text-[11px] italic text-slate-400">e.g. {l.example}</p>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        {/* Evaluation result */}
        <Card className="min-h-[300px]">
          {!evaluation && !busy && (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <Scale className="h-9 w-9 text-slate-200 dark:text-slate-700" />
              <p className="mt-3 max-w-sm text-sm text-slate-500 dark:text-slate-400">
                Run an evaluation to see how the Decision Orchestrator reasons about proportionality, income impact,
                appealability and the precision guardrail before any action is taken.
              </p>
            </div>
          )}
          {busy && <Loading label="Evaluating policy…" />}
          {evaluation && !busy && (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white">Policy evaluation result</h3>
                {evaluation.downgradedTo && evaluation.downgradedTo !== evaluation.requestedAction && (
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-700 ring-1 ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-400 dark:ring-amber-500/30">
                    <RotateCcw className="h-3.5 w-3.5" /> DOWNGRADED {evaluation.requestedAction?.replace(/_/g, ' ')} → {evaluation.downgradedTo.replace(/_/g, ' ')}
                  </span>
                )}
              </div>

              <div className={clsx('mt-4 rounded-xl p-4 ring-1', evaluation.allowed ? 'bg-emerald-50/70 ring-emerald-600/20 dark:bg-emerald-500/5 dark:ring-emerald-500/30' : 'bg-rose-50/70 ring-rose-600/20 dark:bg-rose-500/5 dark:ring-rose-500/30')}>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xl font-black tracking-tight text-slate-900 dark:text-white">
                    {evaluation.actionLabel.toUpperCase()}
                  </p>
                  <span className={clsx('rounded-lg px-2.5 py-1 text-xs font-black', evaluation.allowed ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white')}>
                    {evaluation.allowed ? 'ALLOWED' : 'BLOCKED'}
                  </span>
                </div>
                <p className="mt-2 text-sm leading-snug text-slate-600 dark:text-slate-300">{evaluation.reason}</p>
              </div>

              <div className="mt-4 space-y-2.5 text-sm">
                <ReasonRow label="Guardrail status" value={evaluation.guardrail.status} ok={evaluation.guardrail.hardActionAllowed} detail={`${(evaluation.guardrail.validatedPrecision * 100).toFixed(1)}% vs required ${Math.round(evaluation.guardrail.requiredPrecision * 100)}%`} />
                <ReasonRow label="Requires human review" value={evaluation.requiresHumanReview ? 'YES' : 'NO'} warn={evaluation.requiresHumanReview} detail={evaluation.requiresHumanReview ? 'Routed automatically before application.' : 'Applied directly by orchestrator.'} />
                <ReasonRow label="Income-affecting" value={evaluation.incomeAffecting ? 'YES' : 'NO'} warn={evaluation.incomeAffecting} detail={evaluation.incomeAffecting ? 'Appeal + time-bound paths attached.' : 'Non-income impact.'} />
              </div>

              <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                <PolicyFlag ok>Proportionate response</PolicyFlag>
                <PolicyFlag ok>Audit trail written</PolicyFlag>
                <PolicyFlag ok>Appeal preserved</PolicyFlag>
              </div>

              <p className="mt-4 flex items-center gap-1.5 text-xs text-slate-400">
                Next: apply soft actions from the case page or watch the block land in the{' '}
                <Link to="/audit" className="inline-flex items-center font-bold text-brand-600 hover:underline dark:text-brand-400">
                  audit log <ArrowRight className="h-3 w-3" />
                </Link>
              </p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

function ReasonRow({ label, value, detail, ok, warn }: { label: string; value: string; detail: string; ok?: boolean; warn?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-2.5 last:border-0 dark:border-slate-800">
      <div>
        <p className="font-semibold text-slate-800 dark:text-slate-200">{label}</p>
        <p className="text-xs text-slate-400">{detail}</p>
      </div>
      <span className={clsx('shrink-0 rounded-md px-2 py-0.5 text-xs font-black', ok === true && 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400', ok === false && 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400', !ok && warn !== undefined && (warn ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400' : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'))}>
        {value}
      </span>
    </div>
  );
}

import { clsx } from 'clsx';
import { Ban, CheckCircle2, Info } from 'lucide-react';
import type { GuardrailState } from '../types';

export default function PolicyGuardrail({
  guardrail,
  compact,
  onSimulatePrecision,
  overrideActive
}: {
  guardrail: GuardrailState;
  compact?: boolean;
  onSimulatePrecision?: (simulate: boolean) => void;
  overrideActive?: boolean;
}) {
  const pct = Math.round(guardrail.validatedPrecision * 1000) / 10;
  const reqPct = Math.round(guardrail.requiredPrecision * 100);
  const blocked = guardrail.status === 'BLOCKED';
  const markerPos = Math.min(99, Math.max(1, ((reqPct - 50) / 50) * 100));
  const valuePos = Math.min(99, Math.max(1, ((pct - 50) / 50) * 100));

  return (
    <div
      className={clsx(
        'card overflow-hidden',
        blocked ? 'border-rose-200 dark:border-rose-500/30' : 'border-emerald-200 dark:border-emerald-500/30'
      )}
    >
      <div className={clsx('flex items-center gap-2 px-5 py-3', blocked ? 'bg-rose-50 dark:bg-rose-500/10' : 'bg-emerald-50 dark:bg-emerald-500/10')}>
        {blocked ? (
          <Ban className="h-4.5 w-4.5 text-rose-600 dark:text-rose-400" style={{ height: 18, width: 18 }} />
        ) : (
          <CheckCircle2 style={{ height: 18, width: 18 }} className="text-emerald-600 dark:text-emerald-400" />
        )}
        <p className="flex-1 text-sm font-bold text-slate-900 dark:text-white">Automated Hard Action Guardrail</p>
        <span
          className={clsx(
            'rounded-full px-2.5 py-0.5 text-xs font-black tracking-wide text-white',
            blocked ? 'bg-rose-600' : 'bg-emerald-600'
          )}
        >
          {guardrail.status}
        </span>
      </div>

      <div className="px-5 py-4">
        {!compact && (
          <div className="mb-4">
            <div className="relative h-3 w-full rounded-full bg-gradient-to-r from-emerald-400 via-amber-400 to-slate-300 dark:from-emerald-500/70 dark:via-amber-500/70 dark:to-slate-600">
              <div
                className="absolute top-[-3px] h-[18px] w-[3px] rounded bg-slate-900 dark:bg-white"
                style={{ left: `${markerPos}%` }}
                title={`Required threshold ${reqPct}%`}
              />
              <div
                className={clsx('absolute top-[-6px] flex flex-col items-center', blocked ? '' : 'hidden')}
                style={{ left: `${valuePos}%` }}
              >
                <div className="h-5 w-5 rounded-full border-[3px] border-rose-600 bg-white shadow dark:bg-slate-900" />
              </div>
            </div>
            <div className="mt-1 flex justify-between text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              <span>50%</span>
              <span>{reqPct}% required</span>
              <span>100%</span>
            </div>
          </div>
        )}

        <dl className={clsx('grid gap-3', compact ? 'grid-cols-2' : 'grid-cols-3')}>
          <div>
            <dt className="label !mb-0.5">Validated precision</dt>
            <dd className={clsx('text-xl font-extrabold tabular-nums', blocked ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400')}>
              {pct.toFixed(1)}%
              {overrideActive && <span className="ml-1 align-middle text-[10px] font-bold uppercase text-amber-500">sim</span>}
            </dd>
          </div>
          <div>
            <dt className="label !mb-0.5">Required</dt>
            <dd className="text-xl font-extrabold tabular-nums text-slate-900 dark:text-white">≥{reqPct}%</dd>
          </div>
          <div>
            <dt className="label !mb-0.5">Next action if blocked</dt>
            <dd className="text-xl font-extrabold text-slate-900 dark:text-white">{blocked ? 'HUMAN REVIEW' : 'ELIGIBLE'}</dd>
          </div>
        </dl>

        <p className="mt-3 flex items-start gap-2 rounded-lg bg-slate-50 p-3 text-sm leading-snug text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
          {blocked
            ? `Reason: automatic hard action would violate policy (${pct.toFixed(1)}% < ${reqPct}%). The case is automatically routed to human review.`
            : `Hard action is policy-eligible at ${pct.toFixed(1)}%. Human sign-off and appeal paths remain mandatory.`}
        </p>

        {onSimulatePrecision && (
          <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-dashed border-slate-300 p-3 dark:border-slate-700">
            <div>
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">Demo control: simulate validated precision 97.2%</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Shows how the guardrail behaves once precision is validated above the threshold.
              </p>
            </div>
            <button
              onClick={() => onSimulatePrecision(!overrideActive)}
              className={clsx('shrink-0', overrideActive ? 'btn-secondary' : 'btn-primary')}
            >
              {overrideActive ? 'Restore 93.4%' : 'Simulate 97.2%'}
            </button>
          </div>
        )}

        {!compact && (
          <p className="mt-3 text-[11px] leading-relaxed text-slate-400">
            Policy banner: hard actions require ≥95% validated precision. Otherwise the case is automatically routed to human review.
          </p>
        )}
      </div>
    </div>
  );
}

import { useMemo, useState } from 'react';
import { Download, FileJson, Search } from 'lucide-react';
import clsx from 'clsx';
import { useApi } from '../hooks/useApi';
import { Card, Loading, ErrorState } from '../components/ui';
import type { AuditEvent } from '../types';

const ACTION_GROUPS: { label: string; match: string[]; tone: string }[] = [
  { label: 'All events', match: ['ALL'], tone: '' },
  {
    label: 'Detections',
    match: ['ANOMALY_DETECTED', 'SCENARIO_GENERATED'],
    tone: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-400'
  },
  {
    label: 'Guardrail',
    match: ['HARD_ACTION_BLOCKED', 'HARD_ACTION_ELIGIBLE', 'POLICY_THRESHOLD_UPDATED', 'PRECISION_OVERRIDE_SET'],
    tone: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400'
  },
  {
    label: 'Actions',
    match: ['SOFT_ACTION_APPLIED', 'CASE_ESCALATED', 'HUMAN_REVIEW_REQUESTED', 'APPEAL_WINDOW_OPENED'],
    tone: 'bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-400'
  },
  {
    label: 'Reviews & appeals',
    match: ['REVIEW_APPROVED', 'REVIEW_REJECTED', 'REVIEW_MODIFIED', 'MORE_EVIDENCE_REQUESTED', 'APPEAL_UPHELD', 'APPEAL_ACTION_REDUCED', 'APPEAL_REVERSED', 'APPEAL_INFO_REQUESTED'],
    tone: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400'
  },
  { label: 'System', match: ['DEMO_RESET', 'FAIRNESS_MITIGATION_APPLIED', 'INVESTIGATION_RUN'], tone: 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300' }
];

function toneFor(action: string): string {
  return ACTION_GROUPS.find((g) => g.match.includes(action))?.tone ?? 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300';
}

export default function AuditLog() {
  const [action, setAction] = useState('ALL');
  const [caseId, setCaseId] = useState('');
  const query = useMemo(() => {
    const p = new URLSearchParams();
    if (action !== 'ALL') p.set('action', action);
    if (caseId.trim()) p.set('caseId', caseId.trim());
    return `/audit?${p.toString()}`;
  }, [action, caseId]);
  const audit = useApi<AuditEvent[]>(query);

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(audit.data ?? [], null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `trustgraph-audit-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (audit.loading && !audit.data) return <Loading label="Loading audit trail…" />;
  if (audit.error && !audit.data) return <ErrorState message={audit.error} onRetry={audit.reload} />;

  return (
    <div className="space-y-4">
      <Card className="!p-4">
        <div className="flex flex-wrap items-center gap-2">
          {ACTION_GROUPS.map((g) => (
            <button
              key={g.label}
              onClick={() => setAction(g.match[0])}
              className={clsx(
                'rounded-full px-3 py-1.5 text-xs font-bold transition-all',
                action === g.match[0]
                  ? g.label === 'All events'
                    ? 'bg-brand-600 text-white shadow-sm'
                    : g.tone + ' ring-2 ring-offset-1 ring-current'
                  : 'bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700'
              )}
            >
              {g.label}
            </button>
          ))}
          <div className="relative ml-auto w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input className="input !py-1.5 !pl-8 text-xs" placeholder="Filter by case id (TG-…)" value={caseId} onChange={(e) => setCaseId(e.target.value)} />
          </div>
          <button onClick={exportJson} disabled={!audit.data?.length} className="btn-secondary !px-3 !py-1.5 text-xs">
            <Download className="h-3.5 w-3.5" /> Export JSON
          </button>
        </div>
      </Card>

      <Card>
        {(audit.data?.length ?? 0) === 0 && (
          <p className="py-10 text-center text-sm text-slate-400">No audit events match this filter.</p>
        )}
        <ol className="relative space-y-0">
          <div className="absolute bottom-4 left-[7px] top-4 w-px bg-slate-200 dark:bg-slate-800" />
          {(audit.data ?? []).map((e) => (
            <li key={e.id} className="relative flex gap-4 py-2.5">
              <span className={clsx('z-10 mt-1 h-[15px] w-[15px] shrink-0 rounded-full ring-4 ring-white dark:ring-slate-900', e.result.includes('blocked') || e.action.includes('BLOCKED') ? 'bg-rose-500' : e.result.includes('ok') || e.action.includes('APPROVED') ? 'bg-emerald-500' : 'bg-brand-500')} />
              <div className="min-w-0 flex-1 border-b border-slate-50 pb-2.5 last:border-0 dark:border-slate-800/60">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span className={clsx('rounded-md px-1.5 py-0.5 font-mono text-[10px] font-black tracking-wide', toneFor(e.action))}>
                    {e.action.replace(/_/g, ' ')}
                  </span>
                  {e.caseId && <span className="font-mono text-[11px] font-bold text-brand-600 dark:text-brand-400">{e.caseId}</span>}
                  <span className="ml-auto text-[11px] tabular-nums text-slate-400">{new Date(e.ts).toLocaleString()}</span>
                </div>
                <p className="mt-1 text-sm leading-snug text-slate-700 dark:text-slate-200">{e.reason ?? e.action}</p>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  actor <span className="font-mono font-semibold">{e.actor}</span> · result{' '}
                  <b className={e.result.toLowerCase().includes('block') ? 'text-rose-500' : 'text-emerald-600'}>{e.result}</b>
                </p>
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-3 flex items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-[11px] text-slate-400 dark:border-slate-800">
          <FileJson className="h-3.5 w-3.5" /> Append-only demo trail · {audit.data?.length ?? 0} events shown (max 200)
        </p>
      </Card>
    </div>
  );
}

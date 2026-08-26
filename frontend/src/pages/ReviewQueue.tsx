import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ClipboardList, Clock, FileQuestion, Gavel, Timer } from 'lucide-react';
import clsx from 'clsx';
import { useApi } from '../hooks/useApi';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { Card, EmptyState, Loading, Modal, RiskBadge, ErrorState } from '../components/ui';
import type { ReviewItem } from '../types';
import { slaRemaining } from '../utils/format';

const REVIEW_STATUS_CHIPS: Record<string, string> = {
  PENDING: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-400',
  APPROVED: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400',
  REJECTED: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400',
  MODIFIED: 'bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-400',
  MORE_EVIDENCE: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-400'
};

const DECISIONS = [
  { id: 'APPROVE', label: 'Approve & apply', desc: 'Apply the requested action and notify the actor.', icon: CheckCircle2, tone: 'emerald' },
  { id: 'MODIFY', label: 'Modify to lower impact', desc: 'Downgrade to Step-up Verification (L1 friction).', icon: Gavel, tone: 'violet' },
  { id: 'REQUEST_MORE_EVIDENCE', label: 'Request more evidence', desc: 'Send the case back to agents for deeper analysis.', icon: FileQuestion, tone: 'sky' },
  { id: 'REJECT', label: 'Reject action', desc: 'No action applied; case stays under review.', icon: Clock, tone: 'rose' }
] as const;

export default function ReviewQueue() {
  const toast = useToast();
  const reviews = useApi<ReviewItem[]>('/reviews');
  const [filter, setFilter] = useState<'PENDING' | 'DECIDED'>('PENDING');
  const [active, setActive] = useState<ReviewItem | null>(null);
  const [decision, setDecision] = useState<string>('APPROVE');
  const [reason, setReason] = useState('');
  const [modifiedAction, setModifiedAction] = useState('Step-up Verification');
  const [busy, setBusy] = useState(false);

  const data = reviews.data;

  const pending = useMemo(() => data?.filter((r) => r.status === 'PENDING') ?? [], [data]);
  const decided = useMemo(() => data?.filter((r) => r.status !== 'PENDING') ?? [], [data]);
  const rows = filter === 'PENDING' ? pending : decided;

  if (reviews.loading && !data) return <Loading label="Loading review queue…" />;
  if (reviews.error && !data) return <ErrorState message={reviews.error} onRetry={reviews.reload} />;

  const submit = async () => {
    if (!active) return;
    if (reason.trim().length < 8) {
      toast('error', 'A decision reason of at least 8 characters is required.');
      return;
    }
    setBusy(true);
    try {
      await api.post(`/reviews/${active.id}/decision`, {
        decision,
        reason: reason.trim(),
        modifiedAction: decision === 'MODIFY' ? modifiedAction : undefined
      });
      toast(
        'success',
        `${active.id}: ${decision === 'REQUEST_MORE_EVIDENCE' ? 'more evidence requested' : decision.toLowerCase()} recorded — audit trail updated.`
      );
      setActive(null);
      setReason('');
      void reviews.reload();
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Decision failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card className="!p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            <b>{pending.length}</b> item{pending.length === 1 ? '' : 's'} awaiting your decision · income-affecting actions always land here
          </p>
          <div className="flex gap-1 rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
            {(['PENDING', 'DECIDED'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={clsx(
                  'rounded-md px-3 py-1 text-xs font-bold transition-colors',
                  filter === f ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white' : 'text-slate-500'
                )}
              >
                {f === 'PENDING' ? `Pending (${pending.length})` : `Decided (${decided.length})`}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {rows.length === 0 && (
        <EmptyState title="Queue is clear" hint="Nothing waiting in this view." />
      )}

      <div className="space-y-3">
        {rows.map((r) => {
          const overdue = new Date(r.slaDeadline).getTime() < Date.now();
          const isPending = r.status === 'PENDING';
          return (
            <Card key={r.id} className="!p-4 transition-shadow hover:shadow-card-hover">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-brand-600 dark:text-brand-400">{r.id}</span>
                    <Link to={`/investigations/${r.caseId}`} className="text-xs font-bold text-slate-500 hover:text-brand-600 hover:underline dark:text-slate-400">
                      {r.caseId}
                    </Link>
                    <RiskBadge risk={r.riskScore} size="sm" />
                    <span className={clsx('rounded-md px-2 py-0.5 text-[11px] font-semibold', REVIEW_STATUS_CHIPS[r.status])}>
                      {r.status.replace(/_/g, ' ')}
                    </span>
                    {(r.incomeImpact === 'HIGH' || r.incomeImpact === 'MEDIUM') && (
                      <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-black uppercase tracking-wide text-amber-700 dark:bg-amber-500/15 dark:text-amber-400">
                        Income impact: {r.incomeImpact}
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 truncate font-bold text-slate-900 dark:text-white">{r.caseTitle || r.requestedAction}</p>
                  <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                    Requested: <b>{r.requestedAction}</b> · evidence strength {r.evidenceStrength}% · confidence {r.confidence.toFixed(1)}%
                    {r.severity && (
                      <span className="ml-2 inline-block align-middle">
                        <RiskBadge level={r.severity} size="sm" />
                      </span>
                    )}
                  </p>
                  {r.decisionReason && (
                    <p className="mt-1.5 rounded-lg bg-slate-50 px-3 py-2 text-xs italic text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
                      “{r.decisionReason}” — {r.reviewer ?? 'reviewer'}, {new Date(r.decidedAt ?? '').toLocaleString()}
                    </p>
                  )}
                </div>

                <div className="flex flex-col items-end gap-2">
                  <span className={clsx('inline-flex items-center gap-1 text-xs font-bold tabular-nums', overdue && isPending ? 'text-rose-500' : slaRemaining(r.slaDeadline).urgent && isPending ? 'text-amber-500' : 'text-slate-400')}>
                    <Timer className="h-3.5 w-3.5" />
                    {isPending ? slaRemaining(r.slaDeadline).text : `closed`}
                  </span>
                  {isPending && (
                    <button
                      onClick={() => {
                        setActive(r);
                        setDecision('APPROVE');
                        setReason('');
                      }}
                      className="btn-primary !px-3 !py-1.5 text-xs"
                    >
                      <ClipboardList className="h-3.5 w-3.5" /> Decide
                    </button>
                  )}
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <Modal open={!!active} onClose={() => setActive(null)} title={`Review ${active?.id ?? ''}`}>
        {active && (
          <div>
            <div className="rounded-xl bg-slate-50 p-3.5 text-sm dark:bg-slate-800/50">
              <p className="font-bold text-slate-900 dark:text-white">{active.caseTitle}</p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Case {active.caseId} · Risk {active.riskScore} · confidence {active.confidence.toFixed(1)}% · evidence strength{' '}
                {active.evidenceStrength}%{active.severity ? ` · severity ${active.severity}` : ''}
              </p>
            </div>

            <p className="label mt-4">Decision</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {DECISIONS.map((d) => (
                <button
                  key={d.id}
                  onClick={() => setDecision(d.id)}
                  className={clsx(
                    'rounded-xl border p-3 text-left transition-all',
                    decision === d.id
                      ? 'border-brand-500 bg-brand-50 ring-1 ring-brand-500 dark:bg-brand-500/10'
                      : 'border-slate-200 hover:border-brand-300 dark:border-slate-700'
                  )}
                >
                  <p className={clsx('flex items-center gap-1.5 text-sm font-bold', d.tone === 'emerald' && 'text-emerald-600', d.tone === 'violet' && 'text-violet-600', d.tone === 'sky' && 'text-sky-600', d.tone === 'rose' && 'text-rose-600')}>
                    <d.icon className="h-4 w-4" /> {d.label}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-slate-400">{d.desc}</p>
                </button>
              ))}
            </div>

            {decision === 'MODIFY' && (
              <>
                <label className="label mt-3">Modified action</label>
                <select className="input" value={modifiedAction} onChange={(e) => setModifiedAction(e.target.value)}>
                  <option>Step-up Verification</option>
                  <option>Restricted Activity</option>
                  <option>Monitor Only</option>
                </select>
              </>
            )}

            <label className="label mt-3">Reason (required, min 8 chars)</label>
            <textarea
              className="input min-h-24"
              placeholder="e.g. Evidence graph density corroborates coordination; approving payout hold."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
            <p className={clsx('mt-1 text-[11px]', reason.trim().length >= 8 ? 'text-emerald-500' : 'text-slate-400')}>
              {reason.trim().length}/8 characters minimum
            </p>

            <div className="mt-4 flex justify-end gap-2">
              <button className="btn-secondary" onClick={() => setActive(null)}>
                Cancel
              </button>
              <button className="btn-primary" onClick={() => void submit()} disabled={busy}>
                Record decision
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

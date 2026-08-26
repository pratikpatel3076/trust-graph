import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Gavel, Inbox, MessageSquareQuote, Scale, ShieldCheck } from 'lucide-react';
import clsx from 'clsx';
import { useApi } from '../hooks/useApi';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { ActorBadge, Card, EmptyState, Loading, Modal, PolicyFlag, StatusChip, ErrorState } from '../components/ui';
import type { AppealItem } from '../types';
import { slaRemaining, timeAgo } from '../utils/format';

const APPEAL_STATUS_CHIPS: Record<string, string> = {
  PENDING: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-400',
  UNDER_REVIEW: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-400',
  UPHELD: 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300',
  REDUCED: 'bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-400',
  REVERSED: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400',
  INFO_REQUESTED: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-400'
};

const OUTCOMES = [
  { id: 'UPHOLD', label: 'Uphold action', desc: 'Evidence supports the original decision.', tone: 'slate', icon: ShieldCheck },
  { id: 'REDUCE', label: 'Reduce action', desc: 'Partially successful — lower-impact action applies.', tone: 'violet', icon: Scale },
  { id: 'REVERSE', label: 'Reverse action', desc: 'Appeal succeeds; account fully restored.', tone: 'emerald', icon: Gavel },
  { id: 'REQUEST_MORE_EVIDENCE', label: 'Request information', desc: 'Pause the SLA clock and gather more evidence.', tone: 'sky', icon: MessageSquareQuote }
] as const;

interface AppealDetail extends AppealItem {
  originalDecision: {
    label: string;
    level: number;
    incomeAffecting: boolean;
    appealable: boolean;
    timeBound: boolean;
    humanReviewed: boolean;
  };
  caseTitle: string;
  policyFlags: string[];
}

export default function Appeals() {
  const toast = useToast();
  const appeals = useApi<AppealItem[]>('/appeals');
  const [openId, setOpenId] = useState<string | null>(null);
  const detail = useApi<AppealDetail>(openId ? `/appeals/${openId}` : null);
  const [outcome, setOutcome] = useState<string>('UPHOLD');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => setOutcome('UPHOLD'), [openId]);

  const data = appeals.data;
  if (appeals.loading && !data) return <Loading label="Loading appeals…" />;
  if (appeals.error && !data) return <ErrorState message={appeals.error} onRetry={appeals.reload} />;
  if (!data) return null;

  const open = data.filter((a) => ['PENDING', 'UNDER_REVIEW', 'INFO_REQUESTED'].includes(a.status));
  const closed = data.filter((a) => !['PENDING', 'UNDER_REVIEW', 'INFO_REQUESTED'].includes(a.status));

  const submitOutcome = async () => {
    if (!openId) return;
    if (reason.trim().length < 8) {
      toast('error', 'A resolution note of at least 8 characters is required.');
      return;
    }
    setBusy(true);
    try {
      await api.post(`/appeals/${openId}/decision`, { outcome, reason: reason.trim() });
      toast('success', `Appeal ${openId} resolved: ${outcome.toLowerCase().replace(/_/g, ' ')} — actor notified.`);
      setOpenId(null);
      setReason('');
      void appeals.reload();
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Failed');
    } finally {
      setBusy(false);
    }
  };

  const renderRow = (a: AppealItem, isClosed: boolean) => (
    <button
      key={a.id}
      onClick={() => setOpenId(a.id)}
      className="card card-hover w-full !p-4 text-left"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-bold text-brand-600 dark:text-brand-400">{a.id}</span>
            <ActorBadge type={a.actorType} />
            <span className={clsx('rounded-md px-2 py-0.5 text-[11px] font-semibold', APPEAL_STATUS_CHIPS[a.status])}>
              {a.status.replace(/_/g, ' ')}
            </span>
            <Link
              to={`/investigations/${a.caseId}`}
              onClick={(e) => e.stopPropagation()}
              className="text-[11px] font-bold text-slate-400 hover:text-brand-600 hover:underline"
            >
              case {a.caseId}
            </Link>
          </div>
          <h3 className="mt-1.5 font-bold text-slate-900 dark:text-white">{a.actorLabel}</h3>
          <p className="mt-0.5 line-clamp-2 text-sm text-slate-500 dark:text-slate-400">“{a.appealReason}”</p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-xs font-bold text-slate-600 dark:text-slate-300">{a.originalAction}</p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            {isClosed ? `resolved ${timeAgo(a.resolvedAt ?? a.submittedAt)}` : `SLA ${slaRemaining(a.slaDeadline).text}`}
          </p>
        </div>
      </div>
    </button>
  );

  return (
    <div className="space-y-5">
      <Card className="!p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Every income-affecting action ships with an appeal path. Resolutions are audited and the actor is notified automatically.
          </p>
          <div className="flex gap-2 text-xs font-bold">
            <span className="rounded-lg bg-amber-50 px-2.5 py-1 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400">{open.length} open</span>
            <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-slate-500 dark:bg-slate-800 dark:text-slate-400">{closed.length} resolved</span>
          </div>
        </div>
      </Card>

      {open.length === 0 && closed.length === 0 && (
        <EmptyState title="No appeals yet" hint="Apply an income-affecting action to generate appeal traffic." />
      )}

      {open.length > 0 && (
        <section>
          <h2 className="mb-2.5 flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-slate-400">
            <Inbox className="h-4 w-4" /> Open appeals
          </h2>
          <div className="space-y-3">{open.map((a) => renderRow(a, false))}</div>
        </section>
      )}

      {closed.length > 0 && (
        <section>
          <h2 className="mb-2.5 flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-slate-400">
            <FileText className="h-4 w-4" /> Resolved
          </h2>
          <div className="space-y-3 opacity-80">{closed.map((a) => renderRow(a, true))}</div>
        </section>
      )}

      <Modal open={!!openId} onClose={() => setOpenId(null)} title={`Appeal ${openId ?? ''}`} wide>
        {detail.loading && <Loading label="Loading appeal…" />}
        {detail.data && (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-base font-extrabold text-slate-900 dark:text-white">{detail.data.actorLabel}</h4>
                <p className="text-xs text-slate-400">
                  {detail.data.actorType.replace(/_/g, ' ')} · {detail.data.actorId} · case{' '}
                  <Link to={`/investigations/${detail.data.caseId}`} className="font-bold text-brand-600 hover:underline dark:text-brand-400">
                    {detail.data.caseId}
                  </Link>
                  {' '}· {detail.data.caseTitle}
                </p>
              </div>
              <StatusChip status={detail.data.status} />
            </div>

            <blockquote className="mt-3 rounded-xl border-l-4 border-brand-400 bg-brand-50/50 p-3.5 text-sm italic leading-relaxed text-slate-700 dark:bg-brand-500/5 dark:text-slate-300">
              “{detail.data.appealReason}”
            </blockquote>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/50">
                <p className="text-[10px] font-black uppercase tracking-wide text-slate-400">Original decision</p>
                <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">{detail.data.originalDecision.label}</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {detail.data.policyFlags.map((f) => (
                    <PolicyFlag key={f} ok>
                      {f}
                    </PolicyFlag>
                  ))}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/50">
                <p className="text-[10px] font-black uppercase tracking-wide text-slate-400">Supporting evidence</p>
                <ul className="mt-1 space-y-1.5">
                  {detail.data.supportingEvidence.map((se) => (
                    <li key={se.label} className="text-xs leading-snug">
                      <span className="font-bold text-slate-700 dark:text-slate-200">{se.label}</span>{' '}
                      <span className={se.supportsUser ? 'text-emerald-600' : 'text-rose-500'}>({se.supportsUser ? 'supports user' : 'supports action'})</span>
                      <span className="block text-slate-400">{se.detail}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {['UPHELD', 'REDUCED', 'REVERSED', 'INFO_REQUESTED'].includes(detail.data.status) ? (
              <p className="mt-4 rounded-xl bg-slate-100 p-3.5 text-sm italic text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                Resolution: “{detail.data.resolutionNote}”
              </p>
            ) : (
              <>
                <p className="label mt-4">Resolution</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {OUTCOMES.map((o) => (
                    <button
                      key={o.id}
                      onClick={() => setOutcome(o.id)}
                      className={clsx(
                        'rounded-xl border p-3 text-left transition-all',
                        outcome === o.id
                          ? 'border-brand-500 bg-brand-50 ring-1 ring-brand-500 dark:bg-brand-500/10'
                          : 'border-slate-200 hover:border-brand-300 dark:border-slate-700'
                      )}
                    >
                      <p className="flex items-center gap-1.5 text-sm font-bold text-slate-800 dark:text-slate-100">
                        <o.icon className="h-4 w-4" /> {o.label}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-snug text-slate-400">{o.desc}</p>
                    </button>
                  ))}
                </div>
                <label className="label mt-3">Resolution note (required, min 8 chars)</label>
                <textarea
                  className="input min-h-20"
                  placeholder="e.g. Delivery scans contradict the claim; action upheld with evidence attached."
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
                <div className="mt-4 flex justify-end gap-2">
                  <button className="btn-secondary" onClick={() => setOpenId(null)}>
                    Cancel
                  </button>
                  <button className="btn-primary" onClick={() => void submitOutcome()} disabled={busy}>
                    Record resolution & notify
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

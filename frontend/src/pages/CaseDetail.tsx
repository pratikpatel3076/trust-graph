import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  CircuitBoard,
  Clock,
  Eye,
  Gavel,
  IndianRupee,
  Network,
  Scale,
  ShieldAlert,
  Timer,
  Users
} from 'lucide-react';
import clsx from 'clsx';
import { useApi } from '../hooks/useApi';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import {
  Card,
  CheckItem,
  ConfidenceBadge,
  ErrorState,
  LevelPill,
  Loading,
  PolicyFlag,
  RiskBadge,
  StatusChip,
  Tabs,
  ActorBadge
} from '../components/ui';
import PolicyGuardrail from '../components/PolicyGuardrail';
import Timeline from '../components/Timeline';
import EvidencePanel from '../components/EvidencePanel';
import ForceGraph from '../components/graph/ForceGraph';
import type { CaseDetailData, GraphEdge, GraphNode } from '../types';
import type { EvidenceData } from '../components/EvidencePanel';
import { compactINR, timeAgo } from '../utils/format';

export default function CaseDetail({ initialTab = 'overview' }: { initialTab?: string }) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();
  const { data: caseData, loading, error, reload } = useApi<CaseDetailData>(`/cases/${id}`);
  const graph = useApi<{ nodes: GraphNode[]; edges: GraphEdge[] }>(id ? `/cases/${id}/graph` : null);
  const [tab, setTab] = useState(initialTab);
  const [selectedEntity, setSelectedEntity] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => setTab(initialTab), [initialTab]);

  const actors = useMemo(
    () =>
      (graph.data?.nodes ?? [])
        .filter((n) => ['customer', 'seller', 'delivery_partner'].includes(n.type))
        .sort((a, b) => b.risk - a.risk),
    [graph.data]
  );

  if (loading && !caseData) return <Loading label="Opening case…" />;
  if (error && !caseData) return <ErrorState message={error} onRetry={reload} />;
  if (!caseData || !id) return null;

  const c = caseData;

  const applyAction = async () => {
    setBusy(true);
    try {
      const result = await api.post<{ routedToReview?: boolean; evaluation: { actionLabel: string } }>(
        `/remediation/apply`,
        { caseId: id, requestedAction: c.recommendedAction.actionId }
      );
      toast(
        'success',
        result.routedToReview
          ? `${result.evaluation.actionLabel} requires sign-off — case routed to the review queue.`
          : `${result.evaluation.actionLabel} applied. Notification dispatched and appeal window opened.`
      );
      void reload();
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Failed to apply action');
    } finally {
      setBusy(false);
    }
  };

  const escalate = async () => {
    setBusy(true);
    try {
      await api.post('/remediation/escalate', { caseId: id });
      toast('success', `Case escalated to the investigator review queue.`);
      void reload();
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Escalation failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <Link to="/investigations" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-brand-600 dark:text-slate-400">
        <ArrowLeft className="h-4 w-4" /> All cases
      </Link>

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {c.id}
              </span>
              <StatusChip status={c.status} />
              <RiskBadge risk={c.risk} size="lg" />
            </div>
            <h1 className="mt-2 text-xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-2xl">{c.title}</h1>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
              {c.networkName} · detected {timeAgo(c.detectedAt)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => navigate(`/agents?case=${c.id}&auto=1`)} className="btn-primary">
              <CircuitBoard className="h-4 w-4" /> Run AI Investigation
            </button>
            <button onClick={() => navigate(`/graph?focus=${c.id}`)} className="btn-secondary">
              <Network className="h-4 w-4" /> Open in Graph Explorer
            </button>
          </div>
        </div>

        <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-5 sm:grid-cols-3 lg:grid-cols-6 dark:border-slate-800">
          <Stat icon={<ShieldAlert className="h-4 w-4" />} label="Risk Score" value={`${c.risk}`} tone="rose" sub={c.severity} />
          <Stat icon={<Eye className="h-4 w-4" />} label="Confidence" value={`${c.confidence}%`} tone="emerald" />
          <Stat icon={<IndianRupee className="h-4 w-4" />} label="Exposure" value={compactINR(c.exposure)} tone="amber" />
          <Stat icon={<Users className="h-4 w-4" />} label="Actors" value={`${c.actorsCount}`} tone="brand" />
          <Stat icon={<Gavel className="h-4 w-4" />} label="Transactions" value={`${c.transactions}`} tone="sky" />
          <Stat icon={<Timer className="h-4 w-4" />} label="Reviews linked" value={`${c.linkedReviews.length}`} tone="brand" sub={`${c.linkedAppeals.length} appeals`} />
        </dl>
      </Card>

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'overview', label: 'Overview' },
          { id: 'evidence', label: 'Evidence' },
          { id: 'timeline', label: 'Timeline', count: c.timeline.length },
          { id: 'actors', label: 'Actors', count: actors.length },
          { id: 'graph', label: 'Graph' }
        ]}
      />

      {tab === 'overview' && (
        <div className="grid gap-5 xl:grid-cols-2">
          <Card>
            <h3 className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
              <Scale className="text-violet-500" style={{ height: 18, width: 18 }} />
              Recommended action
            </h3>
            <div className="mt-3 rounded-xl border border-violet-200 bg-violet-50/50 p-4 dark:border-violet-500/30 dark:bg-violet-500/5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-lg font-black tracking-tight text-violet-700 dark:text-violet-300">
                  {c.recommendedAction.actionLabel.toUpperCase()}
                </p>
                <LevelPill level={c.recommendedAction.level} />
              </div>
              <p className="mt-1.5 text-sm leading-snug text-slate-600 dark:text-slate-300">
                <b>Reason:</b> {c.recommendedAction.reason}
              </p>
              <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                <KV k="Duration" v={c.recommendedAction.duration} />
                <KV k="Income affecting" v={c.recommendedAction.incomeAffecting ? 'YES' : 'NO'} warn={c.recommendedAction.incomeAffecting} />
                <KV k="Appeal required" v={c.recommendedAction.appealable ? 'YES' : 'NO'} warn={c.recommendedAction.appealable} />
                <KV k="Human review" v={c.recommendedAction.humanReviewRequired ? 'REQUIRED' : 'NOT REQUIRED'} warn={c.recommendedAction.humanReviewRequired} />
              </dl>
              <div className="mt-3 flex flex-wrap gap-2">
                <PolicyFlag ok>Appealable</PolicyFlag>
                <PolicyFlag ok>Time-bound</PolicyFlag>
                <PolicyFlag ok>Human-reviewed</PolicyFlag>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button onClick={applyAction} disabled={busy} className="btn-primary">
                <BadgeCheck className="h-4 w-4" /> Apply Soft Action
              </button>
              <button onClick={escalate} disabled={busy} className="btn-secondary">
                Escalate to Investigator
              </button>
              <button onClick={() => setTab('evidence')} className="btn-secondary">
                View Evidence
              </button>
            </div>
            {c.appliedActionId && (
              <p className="mt-3 rounded-lg bg-emerald-50 p-3 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
                Applied action on record: {c.appliedActionId.replace(/_/g, ' ')}
              </p>
            )}
          </Card>

          <div className="space-y-5">
            <PolicyGuardrail guardrail={c.guardrail} compact />
            <Card>
              <h3 className="font-bold text-slate-900 dark:text-white">Business Goal Self-Check</h3>
              <p className="mb-3 mt-0.5 text-xs text-slate-400">Evaluated by the Decision Orchestrator before recommending.</p>
              <ul className="space-y-2.5">
                {c.businessGoalCheck.map((g) => (
                  <CheckItem key={g.label} ok={g.ok}>
                    <span className="font-semibold">{g.label}</span>
                    <span className="block text-xs text-slate-400">{g.detail}</span>
                  </CheckItem>
                ))}
              </ul>
            </Card>
          </div>
        </div>
      )}

      {tab === 'evidence' && (
        <EvidenceLoader caseId={id} />
      )}

      {tab === 'timeline' && (
        <Card>
          <h3 className="mb-4 flex items-center gap-2 font-bold text-slate-900 dark:text-white">
            <Clock className="text-brand-500" style={{ height: 18, width: 18 }} />
            Investigation timeline
          </h3>
          <Timeline events={c.timeline} />
        </Card>
      )}

      {tab === 'actors' && (
        <Card>
          <h3 className="mb-3 font-bold text-slate-900 dark:text-white">Linked actors ({actors.length})</h3>
          <div className="-mx-5 overflow-x-auto px-5">
            <table className="w-full min-w-[640px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800">
                  <th className="th">ID</th>
                  <th className="th">Type</th>
                  <th className="th">Risk</th>
                  <th className="th">City</th>
                  <th className="th"></th>
                </tr>
              </thead>
              <tbody>
                {actors.map((a) => (
                  <tr key={a.id} className="border-b border-slate-100 last:border-0 dark:border-slate-800">
                    <td className="td font-mono text-xs font-bold">{a.id}</td>
                    <td className="td"><ActorBadge type={a.type} /></td>
                    <td className="td"><RiskBadge risk={a.risk} size="sm" /></td>
                    <td className="td text-xs text-slate-500">{a.city ?? '—'}</td>
                    <td className="td">
                      <button onClick={() => navigate(`/graph?focus=${c.id}&select=${a.id}`)} className="text-xs font-bold text-brand-600 hover:underline dark:text-brand-400">
                        Inspect →
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'graph' && (
        <div className="space-y-4">
          <ForceGraph
            nodes={graph.data?.nodes ?? []}
            edges={graph.data?.edges ?? []}
            selectedId={selectedEntity}
            onSelect={setSelectedEntity}
            className="h-[62vh] min-h-[480px]"
          />
          {selectedEntity && (
            <Card className="!py-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-bold">{selectedEntity}</span>
                  <ConfidenceBadge value={Math.min(99, (graph.data?.nodes.find((n) => n.id === selectedEntity)?.risk ?? 50))} />
                </div>
                <button onClick={() => navigate(`/graph?focus=${c.id}&select=${selectedEntity}`)} className="text-xs font-bold text-brand-600 hover:underline dark:text-brand-400">
                  Open in Graph Explorer →
                </button>
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

function EvidenceLoader({ caseId }: { caseId: string }) {
  const { data, loading, error, reload } = useApi<EvidenceData>(`/cases/${caseId}/evidence`);
  if (loading && !data) return <Loading label="Assembling evidence…" />;
  if (error && !data) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return null;
  return <EvidencePanel data={data} />;
}

function Stat({
  icon,
  label,
  value,
  sub,
  tone
}: {
  icon: ReactNode;
  label: string;
  value: string;
  sub?: string;
  tone: 'rose' | 'emerald' | 'amber' | 'brand' | 'sky';
}) {
  const tones: Record<string, string> = {
    rose: 'bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400',
    emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400',
    amber: 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400',
    brand: 'bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400',
    sky: 'bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400'
  };
  return (
    <div>
      <dt className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-400">
        <span className={clsx('flex h-6 w-6 items-center justify-center rounded-md', tones[tone])}>{icon}</span>
        {label}
      </dt>
      <dd className="mt-1 text-lg font-extrabold tabular-nums leading-none text-slate-900 dark:text-white">
        {value}
        {sub && <span className="ml-1.5 align-middle text-[10px] font-bold uppercase tracking-wide text-slate-400">{sub}</span>}
      </dd>
    </div>
  );
}

function KV({ k, v, warn }: { k: string; v: string; warn?: boolean }) {
  return (
    <div>
      <dt className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{k}</dt>
      <dd className={clsx('text-sm font-bold', warn ? 'text-amber-600 dark:text-amber-400' : 'text-slate-800 dark:text-slate-200')}>{v}</dd>
    </div>
  );
}

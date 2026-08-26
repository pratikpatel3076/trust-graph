import { useEffect, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FlaskConical, Play, RotateCcw, Sparkles } from 'lucide-react';
import clsx from 'clsx';
import { useApi } from '../hooks/useApi';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { Card, Loading, ConfirmDialog, PolicyFlag } from '../components/ui';
import type { GraphEdge, GraphNode } from '../types';

interface ScenarioDef {
  id: string;
  label: string;
  blurb: string;
}

interface ScenarioResult {
  caseId: string;
  title: string;
  networkName: string;
  entitiesAdded: number;
  edgesAdded: number;
  risk: number;
  severity: string;
}

export default function Simulation() {
  const [params] = useSearchParams();
  const toast = useToast();
  const scenarios = useApi<ScenarioDef[]>('/simulation/scenarios');
  const graph = useApi<{ nodes: GraphNode[]; edges: GraphEdge[] }>('/graph/full');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [result, setResult] = useState<ScenarioResult | null>(null);
  const [resetOpen, setResetOpen] = useState(false);

  const generate = async (scenarioId: string) => {
    setBusyId(scenarioId);
    setResult(null);
    try {
      const res = await api.post<ScenarioResult>('/simulation/scenario', { scenarioId });
      setResult(res);
      toast('success', `${res.caseId} injected — graph and dashboard updated live.`);
      void graph.reload();
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Scenario failed');
    } finally {
      setBusyId(null);
    }
  };

  const resetDemo = async () => {
    try {
      await api.post('/simulation/reset', {});
      setResult(null);
      toast('info', 'Demo state restored to the original seed. Fairness mitigation cleared.');
      void graph.reload();
    } catch (e) {
      toast('error', e instanceof Error ? e.message : 'Reset failed');
    }
  };

  useEffect(() => {
    const auto = params.get('auto');
    if (auto && scenarios.data && !busyId && !result) void generate(auto);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, scenarios.data]);

  return (
    <div className="space-y-5">
      <Card className="relative overflow-hidden">
        <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-violet-200 opacity-30 blur-3xl dark:bg-violet-500/10" />
        <h1 className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
          <FlaskConical className="h-5 w-5 text-violet-500" /> Simulation Console
        </h1>
        <p className="mt-1 max-w-3xl text-sm leading-snug text-slate-500 dark:text-slate-400">
          Inject a fraud scenario into the live demo environment. New entities, edges and a case are generated deterministically —
          then watch the dashboard, graph explorer and audit log react.
        </p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          <PolicyFlag ok>Deterministic generation</PolicyFlag>
          <PolicyFlag ok>Non-destructive (reset anytime)</PolicyFlag>
          <PolicyFlag ok>Audited</PolicyFlag>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        {(scenarios.data ?? []).map((sc) => (
          <Card key={sc.id} className="flex flex-col transition-shadow hover:shadow-card-hover">
            <p className="text-xs font-black uppercase tracking-widest text-violet-500">{sc.label.split('—')[0]}</p>
            <h3 className="mt-1 font-extrabold leading-snug tracking-tight text-slate-900 dark:text-white">{sc.label.split('—')[1]?.trim() ?? sc.label}</h3>
            <p className="mt-2 flex-1 text-sm leading-snug text-slate-500 dark:text-slate-400">{sc.blurb}</p>
            <button onClick={() => void generate(sc.id)} disabled={busyId !== null} className="btn-primary mt-4 w-full">
              {busyId === sc.id ? <Play className="h-4 w-4 animate-pulse" /> : <Sparkles className="h-4 w-4" />}
              {busyId === sc.id ? 'Injecting…' : 'Inject scenario'}
            </button>
          </Card>
        ))}
      </div>

      {busyId && (
        <Card>
          <Loading label={`Generating ${SCEN_LABELS[busyId] ?? busyId}…`} />
        </Card>
      )}

      {result && (
        <Card className="animate-fade-up !border-emerald-300 dark:!border-emerald-500/40">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-400">Scenario injected ✓</p>
              <h3 className="mt-1 text-base font-extrabold tracking-tight text-slate-900 dark:text-white">{result.title}</h3>
              <dl className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm">
                <Stat k="New case" v={<span className="font-mono font-bold text-brand-600 dark:text-brand-400">{result.caseId}</span>} />
                <Stat k="Entities added" v={`+${result.entitiesAdded}`} />
                <Stat k="Edges added" v={`+${result.edgesAdded}`} />
                <Stat k="Risk" v={`${result.risk} (${result.severity})`} />
                <Stat k="Graph now" v={`${(graph.data?.nodes.length ?? 0)} nodes · ${(graph.data?.edges.length ?? 0)} edges`} />
              </dl>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link to={`/investigations/${result.caseId}`} className="btn-primary">
                Open new case →
              </Link>
              <Link to={`/graph?focus=${result.caseId}`} className="btn-secondary">
                View in graph
              </Link>
              <Link to="/audit" className="btn-secondary">
                Audit trail
              </Link>
            </div>
          </div>
        </Card>
      )}

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Reset restores the original seed data, clears simulated cases and fairness mitigation.
          </p>
          <ConfirmDialog
            open={resetOpen}
            onClose={() => setResetOpen(false)}
            onConfirm={() => void resetDemo()}
            danger
            title="Reset demo environment?"
            confirmLabel="Reset everything"
            body={
              <>
                This removes all <b>simulated cases and entities</b>, restores baseline KPIs and clears the fairness mitigation.
                Baseline cases (like TG-2026-00421) are untouched because they are re-seeded deterministically.
              </>
            }
          />
          <button onClick={() => setResetOpen(true)} disabled={busyId !== null} className={clsx('btn-danger')}>
            <RotateCcw className="h-4 w-4" /> Reset demo environment
          </button>
        </div>
      </Card>
    </div>
  );
}

const SCEN_LABELS: Record<string, string> = {
  'return-abuse': 'Coordinated Return Abuse',
  'rating-ring': 'Seller Rating Manipulation',
  'fake-delivery': 'Fake Delivery Network',
  'device-ring': 'Shared Device Ring',
  mixed: 'Mixed Multi-Actor Fraud'
};

function Stat({ k, v }: { k: string; v: ReactNode }) {
  return (
    <div>
      <dt className="inline text-xs font-semibold uppercase tracking-wide text-slate-400">{k}: </dt>
      <dd className="inline font-extrabold tabular-nums text-slate-900 dark:text-white">{v}</dd>
    </div>
  );
}

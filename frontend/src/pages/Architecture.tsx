import { ArrowDown, Bot, Boxes, Database, FileCheck2, GitBranch, Layers, Scale, ShieldCheck, Workflow } from 'lucide-react';
import clsx from 'clsx';
import { useApi } from '../hooks/useApi';
import { Card } from '../components/ui';

interface AgentDef {
  id: string;
  name: string;
  role: string;
  responsibilities: string[];
  color: string;
}

const FLOW = [
  {
    icon: Database,
    title: 'Data & Sources',
    color: '#0ea5e9',
    items: [
      'Seeded demo datasets (deterministic RNG) + reference benchmarks (IEEE-CIS, Elliptic)',
      'Swappable provider interfaces: IP reputation, GSTIN verification, disposable email (mock adapters)',
      'DPDP-aware ingestion: sensitive fields masked; browsing/marketing data never ingested'
    ]
  },
  {
    icon: GitBranch,
    title: 'Graph Store',
    color: '#6366f1',
    items: [
      'Entities: customers, sellers, delivery partners, orders, products, devices, IPs, addresses, payments',
      'Typed edges: PURCHASED · RETURNED · REVIEWED · SHARED_DEVICE/IP/PAYMENT/ADDRESS · DELIVERED',
      'Community structure powers anomaly detection and the interactive explorer'
    ]
  },
  {
    icon: Bot,
    title: 'Multi-Agent Analysis',
    color: '#ec4899',
    items: [
      'Six specialist agents stream findings with per-signal risk contributions',
      'Every point of the score is attributable to a named signal family'
    ]
  },
  {
    icon: Workflow,
    title: 'Decision Orchestrator',
    color: '#f43f5e',
    items: [
      'Weighted aggregation → explainable risk score + confidence breakdown',
      'Selects graduated remediation L0–L5 proportionate to evidence',
      'Runs business-goal self-checks before recommending'
    ]
  },
  {
    icon: ShieldCheck,
    title: 'Policy Guardrail',
    color: '#e11d48',
    items: [
      'Hard actions require ≥95% validated precision — enforced in code, not prompts',
      'Below threshold: automatic downgrade to Human Review, audited as HARD_ACTION_BLOCKED',
      'Precision threshold is configurable and override-safe for demos'
    ]
  },
  {
    icon: Scale,
    title: 'Human Oversight',
    color: '#8b5cf6',
    items: [
      'Review queue with SLA timers for income-affecting actions',
      'Appeals board: uphold / reduce / reverse / request-info — actors notified automatically',
      'Fairness monitor watches action-rate parity across operational cohorts'
    ]
  },
  {
    icon: FileCheck2,
    title: 'Audit & Accountability',
    color: '#10b981',
    items: [
      'Append-only trail: detection → analysis → policy → action → review → appeal',
      'Filterable log with JSON export for judges and compliance teams'
    ]
  }
];

export default function Architecture() {
  const agents = useApi<AgentDef[]>('/agents');

  return (
    <div className="space-y-5">
      <Card className="relative overflow-hidden">
        <div className="pointer-events-none absolute -left-12 -top-12 h-48 w-48 rounded-full bg-brand-100 opacity-40 blur-3xl dark:bg-brand-500/10" />
        <h1 className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
          <Layers className="h-5 w-5 text-brand-600" /> System Architecture
        </h1>
        <p className="mt-1 max-w-3xl text-sm leading-snug text-slate-500 dark:text-slate-400">
          The full pipeline from raw events to accountable decisions. Each layer is real code in this MVP — click through the
          demo to see every arrow fire live.
        </p>
      </Card>

      <div className="mx-auto max-w-3xl space-y-0">
        {FLOW.map((layer, i) => (
          <div key={layer.title}>
            <Card className="transition-shadow hover:shadow-card-hover">
              <div className="flex items-start gap-4">
                <div
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
                  style={{ backgroundColor: `${layer.color}18`, color: layer.color }}
                >
                  <layer.icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-black uppercase tracking-widest" style={{ color: layer.color }}>
                    Layer {i + 1}
                  </p>
                  <h3 className="font-extrabold tracking-tight text-slate-900 dark:text-white">{layer.title}</h3>
                  <ul className="mt-1.5 space-y-1">
                    {layer.items.map((it) => (
                      <li key={it} className="flex items-start gap-1.5 text-[13px] leading-snug text-slate-600 dark:text-slate-300">
                        <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full" style={{ backgroundColor: layer.color }} />
                        {it}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </Card>
            {i < FLOW.length - 1 && (
              <div className="flex justify-center py-1">
                <ArrowDown className="h-5 w-5 animate-bounce text-slate-300 dark:text-slate-600" />
              </div>
            )}
          </div>
        ))}
      </div>

      <Card>
        <h2 className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
          <Bot className="h-5 w-5 text-brand-500" /> The agent team ({agents.data?.length ?? 7})
        </h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {(agents.data ?? []).map((a, i) => (
            <div key={a.id} className={clsx('rounded-xl border p-4', i === (agents.data?.length ?? 0) - 1 ? 'border-brand-300 bg-brand-50/40 md:col-span-2 xl:col-span-1 dark:border-brand-500/30 dark:bg-brand-500/5' : 'border-slate-200 dark:border-slate-800')}>
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-black text-white" style={{ backgroundColor: a.color }}>
                  {i + 1}
                </span>
                <h3 className="text-sm font-extrabold tracking-tight" style={{ color: a.color }}>
                  {a.name.replace(' Agent', '')}
                </h3>
                {i === (agents.data?.length ?? 0) - 1 && (
                  <span className="ml-auto rounded-md bg-rose-100 px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wide text-rose-700 dark:bg-rose-500/15 dark:text-rose-400">
                    Orchestrates all
                  </span>
                )}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{a.role}</p>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <h2 className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
          <Boxes className="h-5 w-5 text-violet-500" /> Tech stack (all running locally)
        </h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StackCol
            title="Frontend"
            color="#38bdf8"
            items={['React 18 + TypeScript', 'Vite', 'Tailwind CSS', 'Custom SVG force-graph', 'Recharts', 'React Router']}
          />
          <StackCol
            title="Backend"
            color="#34d399"
            items={['Node.js + Express', 'TypeScript', 'tsx dev runtime', 'In-memory deterministic store', 'REST API under /api']}
          />
          <StackCol
            title="Intelligence"
            color="#a78bfa"
            items={['Graph community signals', 'Multi-agent pipeline', 'Explainable contributions', 'Confidence calibration']}
          />
          <StackCol
            title="Governance"
            color="#fb7185"
            items={['Code-level precision guardrail', 'Graduated policy engine', 'SLA review + appeals', 'Fairness parity monitor', 'Append-only audit']}
          />
        </div>
        <p className="mt-4 rounded-xl bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
          <b>Why an in-memory store?</b> Determinism. Every judge who loads the demo sees identical numbers — seeded with a fixed
          RNG (mulberry32, seed 20260214). Resetting the environment reproduces the exact baseline, so the narrative on stage
          always matches the screen.
        </p>
      </Card>
    </div>
  );
}

function StackCol({ title, color, items }: { title: string; color: string; items: string[] }) {
  return (
    <div>
      <p className="mb-1.5 inline-flex rounded-md px-2 py-0.5 text-xs font-black uppercase tracking-wide" style={{ backgroundColor: `${color}1a`, color }}>
        {title}
      </p>
      <ul className="space-y-1">
        {items.map((i) => (
          <li key={i} className="text-xs text-slate-500 dark:text-slate-400">
            • {i}
          </li>
        ))}
      </ul>
    </div>
  );
}

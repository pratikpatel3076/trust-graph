import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  BadgeCheck,
  Eye,
  FileSearch,
  IndianRupee,
  Network,
  Scale,
  ShieldAlert
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as RTooltip,
  XAxis,
  YAxis
} from 'recharts';
import { useApi } from '../hooks/useApi';
import { compactINR, fmtINR } from '../utils/format';
import { Loading, ErrorState, MetricCard, RiskBadge, StatusChip, ConfidenceBadge, Card, SectionTitle, EmptyState } from '../components/ui';
import type { CaseSummary } from '../types';

interface DashData {
  kpis: {
    activeInvestigations: number;
    highRiskNetworks: number;
    suspiciousActors: number;
    preventedLoss: number;
    casesAwaitingReview: number;
    appealsPending: number;
  };
  trend: { day: string; suspicious: number; confirmed: number }[];
  actorSplit: { name: string; value: number }[];
  detectionMethods: { name: string; value: number }[];
  riskDistribution: { name: string; value: number; color: string }[];
  queue: {
    id: string;
    networkName: string;
    title: string;
    primaryActors: string[];
    risk: number;
    confidence: number;
    exposure: number;
    recommendedAction: string;
    status: string;
    severity: string;
  }[];
  businessImpact: {
    estimatedPreventedLoss: number;
    suspiciousTransactions: number;
    highRiskNetworks: number;
    potentialFalsePositivesAvoided: number;
    humanReviewCases30d: number;
    softInterventions30d: number;
    whyThisMatters: { traditional: string; trustgraph: string; result: string };
  };
  evaluation: { metrics: { label: string; value: number; unit: string }[]; disclaimer: string };
  comparison: { name: string; detectionRate: number; precision: number }[];
  guardrail: { validatedPrecision: number; requiredPrecision: number };
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useApi<DashData>('/dashboard');
  const [riskMin, setRiskMin] = useState(0);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [query, setQuery] = useState('');

  const filteredQueue = useMemo(() => {
    if (!data) return [];
    return data.queue.filter(
      (q) =>
        q.risk >= riskMin &&
        (statusFilter === 'ALL' || q.status === statusFilter) &&
        (query === '' ||
          `${q.id} ${q.title} ${q.networkName} ${q.primaryActors.join(' ')}`.toLowerCase().includes(query.toLowerCase()))
    );
  }, [data, riskMin, statusFilter, query]);

  if (loading && !data) return <Loading label="Loading command center…" />;
  if (error && !data) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return null;

  const k = data.kpis;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        <MetricCard label="Active Investigations" value={k.activeInvestigations} icon={<FileSearch className="h-5 w-5" />} tone="brand" />
        <MetricCard label="High-Risk Networks" value={k.highRiskNetworks} icon={<Network className="h-5 w-5" />} tone="rose" sub="Risk ≥ 75" />
        <MetricCard label="Suspicious Actors" value={k.suspiciousActors} icon={<ShieldAlert className="h-5 w-5" />} tone="amber" sub="Across all networks" />
        <MetricCard label="Prevented Loss" value={compactINR(k.preventedLoss)} icon={<IndianRupee className="h-5 w-5" />} tone="emerald" sub="Cumulative, simulated" />
        <MetricCard label="Awaiting Review" value={k.casesAwaitingReview} icon={<BadgeCheck className="h-5 w-5" />} tone="sky" sub={<Link to="/review" className="text-brand-600 hover:underline dark:text-brand-400">Open queue →</Link>} />
        <MetricCard label="Appeals Pending" value={k.appealsPending} icon={<Scale className="h-5 w-5" />} tone="brand" sub={<Link to="/appeals" className="text-brand-600 hover:underline dark:text-brand-400">Appeals center →</Link>} />
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <SectionTitle title="Fraud trend — last 30 days" subtitle="Suspicious events detected vs confirmed coordinated activity" right={
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-400">
              <Activity className="h-3 w-3" /> Live simulation feed
            </span>
          } />
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.trend} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="gSus" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6366f1" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#6366f1" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="gConf" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#e11d48" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#e11d48" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b833" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 10, fill: '#94a3b8' }} interval={4} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <RTooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Area type="monotone" dataKey="suspicious" name="Suspicious events" stroke="#6366f1" strokeWidth={2} fill="url(#gSus)" />
                <Area type="monotone" dataKey="confirmed" name="Confirmed networks" stroke="#e11d48" strokeWidth={2} fill="url(#gConf)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <SectionTitle title="Risk distribution" subtitle="All monitored entities" />
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.riskDistribution}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={3}
                  strokeWidth={0}
                >
                  {data.riskDistribution.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <RTooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <p className="text-center text-xs text-slate-400">
            Flagged actors concentrate in HIGH/CRITICAL bands after graph scoring.
          </p>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <SectionTitle title="Fraud by actor" subtitle="Share of flagged actors by type" />
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart layout="vertical" data={data.actorSplit} margin={{ left: 24, right: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b833" horizontal={false} />
                <XAxis type="number" unit="%" domain={[0, 70]} tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <RTooltip formatter={(v) => `${v}%`} contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                <Bar dataKey="value" radius={[0, 6, 6, 0]} barSize={22}>
                  {data.actorSplit.map((_, i) => (
                    <Cell key={i} fill={['#6366f1', '#8b5cf6', '#0ea5e9'][i]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <SectionTitle title="Detection methods" subtitle="How flagged networks were caught" />
          <div className="space-y-2.5">
            {data.detectionMethods.map((m, i) => (
              <div key={m.name}>
                <div className="mb-1 flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <span>{m.name}</span>
                  <span className="tabular-nums">{m.value}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${m.value * 2.4}%`, backgroundColor: ['#6366f1', '#0ea5e9', '#14b8a6', '#f59e0b', '#ec4899', '#ef4444'][i] }}
                  />
                </div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs italic text-slate-400">Graph anomaly methods lead — the network view is doing the heavy lifting.</p>
        </Card>
      </div>

      <Card>
        <SectionTitle
          title="Live Investigation Queue"
          subtitle="Highest-risk active cases across all detected networks"
          right={
            <div className="flex flex-wrap items-center gap-2">
              <input
                className="input !w-44"
                placeholder="Search cases…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <select className="input !w-36" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="ALL">All statuses</option>
                <option value="NEW">New</option>
                <option value="TRIAGE">Triage</option>
                <option value="UNDER_REVIEW">Under review</option>
                <option value="ESCALATED">Escalated</option>
                <option value="ACTION_TAKEN">Action taken</option>
              </select>
              <select className="input !w-32" value={riskMin} onChange={(e) => setRiskMin(Number(e.target.value))}>
                <option value={0}>Any risk</option>
                <option value={60}>High ≥ 60</option>
                <option value={80}>Critical ≥ 80</option>
              </select>
            </div>
          }
        />
        {filteredQueue.length === 0 ? (
          <EmptyState title="No cases match filters" hint="Adjust the search or filters to see investigation rows." />
        ) : (
          <div className="-mx-5 overflow-x-auto px-5">
            <table className="w-full min-w-[900px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800">
                  <th className="th">Case ID</th>
                  <th className="th">Network</th>
                  <th className="th">Primary Actors</th>
                  <th className="th">Risk</th>
                  <th className="th">Confidence</th>
                  <th className="th">Est. Loss</th>
                  <th className="th">Recommended Action</th>
                  <th className="th">Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredQueue.map((q) => (
                  <tr
                    key={q.id}
                    onClick={() => navigate(`/investigations/${q.id}`)}
                    className="cursor-pointer border-b border-slate-100 transition-colors last:border-0 hover:bg-brand-50/40 dark:border-slate-800 dark:hover:bg-brand-500/5"
                  >
                    <td className="td font-mono text-xs font-bold text-brand-600 dark:text-brand-400">{q.id}</td>
                    <td className="td max-w-56">
                      <p className="truncate font-semibold text-slate-800 dark:text-slate-100">{q.title}</p>
                      <p className="truncate text-xs text-slate-400">{q.networkName}</p>
                    </td>
                    <td className="td">
                      <div className="flex gap-1">
                        {q.primaryActors.map((a) => (
                          <span key={a} className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            {a}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="td"><RiskBadge risk={q.risk} /></td>
                    <td className="td"><ConfidenceBadge value={q.confidence} /></td>
                    <td className="td tabular-nums font-semibold">{compactINR(q.exposure)}</td>
                    <td className="td max-w-44"><span className="truncate rounded-md bg-violet-50 px-2 py-0.5 text-[11px] font-bold text-violet-700 dark:bg-violet-500/10 dark:text-violet-300">{q.recommendedAction}</span></td>
                    <td className="td"><StatusChip status={q.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="grid gap-5 xl:grid-cols-3">
        <Card>
          <SectionTitle title="Business impact" subtitle="Why this matters" />
          <div className="space-y-2.5 text-sm">
            <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/50">
              <p className="font-semibold text-slate-500 dark:text-slate-400">Traditional transaction-level detection:</p>
              <p className="text-slate-700 dark:text-slate-200">{data.businessImpact.whyThisMatters.traditional}</p>
            </div>
            <div className="rounded-lg bg-brand-50 p-3 dark:bg-brand-500/10">
              <p className="font-semibold text-brand-700 dark:text-brand-300">TrustGraph:</p>
              <p className="text-slate-700 dark:text-slate-200">{data.businessImpact.whyThisMatters.trustgraph}</p>
            </div>
            <div className="rounded-lg bg-emerald-50 p-3 dark:bg-emerald-500/10">
              <p className="font-semibold text-emerald-700 dark:text-emerald-300">Result:</p>
              <p className="text-slate-700 dark:text-slate-200">{data.businessImpact.whyThisMatters.result}</p>
            </div>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
            {[
              ['Est. prevented loss', fmtINR(data.businessImpact.estimatedPreventedLoss)],
              ['Suspicious transactions', String(data.businessImpact.suspiciousTransactions)],
              ['Potential FPs avoided', String(data.businessImpact.potentialFalsePositivesAvoided)],
              ['Human review cases (30d)', String(data.businessImpact.humanReviewCases30d)],
              ['Soft interventions (30d)', String(data.businessImpact.softInterventions30d)]
            ].map(([l, v]) => (
              <div key={l} className="rounded-lg border border-slate-200 p-2.5 dark:border-slate-800">
                <dt className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{l}</dt>
                <dd className="text-lg font-extrabold tabular-nums text-slate-900 dark:text-white">{v}</dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card>
          <SectionTitle title="Model evaluation" subtitle={data.evaluation.disclaimer} />
          <div className="grid grid-cols-2 gap-3">
            {data.evaluation.metrics.map((m) => (
              <div key={m.label} className="rounded-xl bg-slate-50 p-4 text-center dark:bg-slate-800/50">
                <p className="text-2xl font-black tabular-nums text-slate-900 dark:text-white">
                  {m.value.toFixed(1)}
                  <span className="text-sm text-slate-400">{m.unit}</span>
                </p>
                <p className="mt-0.5 text-[11px] font-bold uppercase tracking-wide text-slate-400">{m.label}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs leading-relaxed text-slate-400">
            Precision 93.4% sits below the 95% hard-action threshold — which is exactly why automated suspensions are
            blocked in this demo.
          </p>
        </Card>

        <Card>
          <SectionTitle title="Detection benchmark" subtitle="Demo benchmark / illustrative evaluation" />
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.comparison} margin={{ top: 4, right: 8, left: -22 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b833" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 9.5, fill: '#94a3b8' }} axisLine={false} tickLine={false} interval={0} />
                <YAxis unit="%" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} domain={[0, 100]} />
                <RTooltip formatter={(v) => `${v}%`} contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="detectionRate" name="Coordinated-fraud detection" fill="#6366f1" radius={[5, 5, 0, 0]} barSize={26} />
                <Bar dataKey="precision" name="Precision" fill="#14b8a6" radius={[5, 5, 0, 0]} barSize={26} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card className="flex flex-wrap items-center justify-between gap-4 border-brand-200 dark:border-brand-500/30">
        <div className="flex items-start gap-3">
          <Eye className="mt-1 h-5 w-5 shrink-0 text-brand-500" />
          <div>
            <p className="font-bold text-slate-900 dark:text-white">Next step for judges</p>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Open the Graph Explorer to see the relationship network behind these cases.
            </p>
          </div>
        </div>
        <Link to="/graph" className="btn-primary">
          Open Graph Explorer <Network className="h-4 w-4" />
        </Link>
      </Card>
    </div>
  );
}

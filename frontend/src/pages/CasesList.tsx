import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, FileSearch } from 'lucide-react';
import { useApi } from '../hooks/useApi';
import { Loading, ErrorState, RiskBadge, StatusChip, Card } from '../components/ui';
import { compactINR, timeAgo } from '../utils/format';
import type { CaseSummary } from '../types';

export default function CasesList() {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useApi<CaseSummary[]>('/cases');

  if (loading && !data) return <Loading label="Loading cases…" />;
  if (error && !data) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return null;

  const active = data.filter((c) => !['RESOLVED', 'CLOSED'].includes(c.status));
  const archived = data.filter((c) => ['RESOLVED', 'CLOSED'].includes(c.status));

  return (
    <div className="space-y-6">
      <Card className="!p-4">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          <b className="text-slate-800 dark:text-slate-100">{active.length} open investigations</b> ·{' '}
          {archived.length} archived · sorted by detection time
        </p>
      </Card>

      <div>
        <h2 className="mb-3 text-sm font-bold uppercase tracking-widest text-slate-400">Open</h2>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {active.map((c) => (
            <button key={c.id} onClick={() => navigate(`/investigations/${c.id}`)} className="card card-hover group p-5 text-left">
              <div className="flex items-start justify-between gap-2">
                <span className="font-mono text-xs font-bold text-brand-600 dark:text-brand-400">{c.id}</span>
                <RiskBadge risk={c.risk} />
              </div>
              <h3 className="mt-2 font-bold leading-snug text-slate-900 group-hover:text-brand-700 dark:text-white dark:group-hover:text-brand-300">
                {c.title}
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">{c.networkName}</p>
              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                <Mini label="Confidence" value={`${c.confidence.toFixed(1)}%`} />
                <Mini label="Exposure" value={compactINR(c.exposure)} />
                <Mini label="Actors" value={String(c.actorsCount)} />
              </div>
              <div className="mt-4 flex items-center justify-between">
                <StatusChip status={c.status} />
                <span className="text-[11px] text-slate-400">{timeAgo(c.detectedAt)}</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div>
        <h2 className="mb-3 text-sm font-bold uppercase tracking-widest text-slate-400">Archived</h2>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {archived.map((c) => (
            <Link key={c.id} to={`/investigations/${c.id}`} className="card card-hover group flex items-start justify-between gap-3 !p-4 opacity-75 hover:opacity-100">
              <div className="min-w-0">
                <span className="font-mono text-xs font-bold text-slate-400">{c.id}</span>
                <h3 className="mt-0.5 truncate text-sm font-bold text-slate-800 dark:text-slate-200">{c.title}</h3>
                <p className="text-xs text-slate-400">Resolved · risk was {c.risk}</p>
              </div>
              <FileSearch className="mt-1 h-4 w-4 shrink-0 text-slate-300 transition-colors group-hover:text-brand-500" />
            </Link>
          ))}
        </div>
      </div>

      <Link to="/dashboard" className="btn-secondary inline-flex">
        <ArrowLeft className="h-4 w-4" /> Back to Command Center
      </Link>
    </div>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-slate-50 py-2 dark:bg-slate-800/50">
      <p className="text-sm font-extrabold tabular-nums text-slate-900 dark:text-white">{value}</p>
      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{label}</p>
    </div>
  );
}

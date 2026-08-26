import { AlertOctagon, Clock, Database, Eye, Lock, Scale, ScrollText, ShieldCheck } from 'lucide-react';
import { useApi } from '../hooks/useApi';
import { Card, Loading, PolicyFlag, ErrorState } from '../components/ui';
import type { ComplianceData } from '../types';

const ICONS: Record<string, typeof Lock> = {
  minimize: Database,
  target: Eye,
  lock: Lock,
  clock: Clock,
  scroll: ScrollText,
  scale: Scale
};

export default function Compliance() {
  const { data, loading, error, reload } = useApi<ComplianceData>('/compliance');

  if (loading && !data) return <Loading label="Loading compliance posture…" />;
  if (error && !data) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return null;

  return (
    <div className="space-y-5">
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
              <ShieldCheck className="h-5 w-5 text-emerald-500" /> {data.framework}
            </h1>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <PolicyFlag ok>Purpose-limited processing</PolicyFlag>
              <PolicyFlag ok>Data minimization enforced</PolicyFlag>
              <PolicyFlag ok>Access logged</PolicyFlag>
              <PolicyFlag ok>Retention policy attached</PolicyFlag>
            </div>
          </div>
          <div className="flex max-w-sm items-start gap-2 rounded-xl bg-slate-100 p-3.5 dark:bg-slate-800/60">
            <AlertOctagon className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
            <p className="text-xs italic leading-relaxed text-slate-500 dark:text-slate-400">{data.disclaimer}</p>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {data.sections.map((s) => {
          const Icon = ICONS[s.icon] ?? ShieldCheck;
          return (
            <Card key={s.id} className="transition-shadow hover:shadow-card-hover">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-3 font-extrabold tracking-tight text-slate-900 dark:text-white">{s.title}</h3>
              <p className="mt-1.5 text-sm font-medium leading-snug text-slate-700 dark:text-slate-200">{s.statement}</p>
              <p className="mt-1.5 border-t border-slate-100 pt-2 text-xs leading-relaxed text-slate-400 dark:border-slate-800">{s.detail}</p>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <Card>
          <h3 className="font-bold text-slate-900 dark:text-white">Data used — required</h3>
          <ul className="mt-3 space-y-2">
            {data.dataUsed.required.map((f) => (
              <li key={f.field} className="text-sm">
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">✓ {f.field}</span>
                <span className="block pl-4 text-xs text-slate-400">{f.why}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <h3 className="font-bold text-slate-900 dark:text-white">Restricted / sensitive</h3>
          <ul className="mt-3 space-y-2">
            {data.dataUsed.sensitive.map((f) => (
              <li key={f.field} className="text-sm">
                <span className="font-semibold text-amber-600 dark:text-amber-400">⚠ {f.field}</span>
                <span className="block pl-4 text-xs text-slate-400">{f.why}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 rounded-lg bg-amber-50 p-2.5 text-[11px] font-semibold leading-snug text-amber-700 dark:bg-amber-500/10 dark:text-amber-400">
            Sensitive fields are masked at ingestion and access-restricted to the investigation role.
          </p>
        </Card>
        <Card>
          <h3 className="font-bold text-slate-900 dark:text-white">Never used</h3>
          <ul className="mt-3 space-y-1.5">
            {data.dataUsed.excluded.map((x) => (
              <li key={x} className="rounded-lg bg-rose-50 px-3 py-1.5 text-sm font-medium text-rose-600 line-through decoration-rose-300 dark:bg-rose-500/10 dark:text-rose-400">
                {x}
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <h3 className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
            <Clock className="h-4 w-4 text-brand-500" /> Retention
          </h3>
          <dl className="mt-3 space-y-2.5 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="font-semibold text-slate-600 dark:text-slate-300">Evidence retention</dt>
              <dd className="font-black tabular-nums">{data.retention.evidenceRetentionDays} days</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="font-semibold text-slate-600 dark:text-slate-300">Audit retention</dt>
              <dd className="font-black tabular-nums">{data.retention.auditRetentionDays} days</dd>
            </div>
          </dl>
          <p className="mt-3 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
            {data.retention.policy}
          </p>
        </Card>
        <Card>
          <h3 className="font-bold text-slate-900 dark:text-white">Recent access log</h3>
          <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
            {data.accessLog.map((a, i) => (
              <li key={i} className="py-2.5 first:pt-0 last:pb-0">
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{a.what}</p>
                <p className="text-[11px] text-slate-400">
                  <span className="font-mono font-bold">{a.who}</span> · {a.when}
                </p>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}

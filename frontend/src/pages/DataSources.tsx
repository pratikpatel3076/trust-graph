import { Database, KeyRound, Plug, Radio } from 'lucide-react';
import { useApi } from '../hooks/useApi';
import { Card, Loading, PolicyFlag, ErrorState } from '../components/ui';
import type { DataSourceDef, ProviderDef } from '../types';
import clsx from 'clsx';

export default function DataSources() {
  const sources = useApi<DataSourceDef[]>('/sources');
  const providers = useApi<ProviderDef[]>('/providers');

  if ((sources.loading && !sources.data) || (providers.loading && !providers.data)) return <Loading label="Loading data inventory…" />;
  if (sources.error && !sources.data) return <ErrorState message={sources.error} onRetry={sources.reload} />;

  return (
    <div className="space-y-5">
      <Card className="!p-4">
        <p className="text-sm leading-snug text-slate-600 dark:text-slate-300">
          TrustGraph runs fully offline on seeded demo datasets. External providers are wired through swappable interfaces
          with mock adapters — drop in an API key and the same code path goes live.
        </p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          <PolicyFlag ok>Reference & demo datasets</PolicyFlag>
          <PolicyFlag ok>Mock adapters active</PolicyFlag>
          <PolicyFlag ok>Key-ready interfaces</PolicyFlag>
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {(sources.data ?? []).map((s) => (
          <Card key={s.id} className="flex flex-col transition-shadow hover:shadow-card-hover">
            <div className="flex items-start justify-between gap-2">
              <div className={clsx('flex h-9 w-9 items-center justify-center rounded-lg', s.live ? 'bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400' : 'bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300')}>
                {s.live ? <Radio className="h-4.5 w-4.5" style={{ height: 18, width: 18 }} /> : <Database className="h-[18px] w-[18px]" />}
              </div>
              <span
                className={clsx(
                  'rounded-md px-2 py-0.5 text-[10px] font-black uppercase tracking-wide',
                  s.live
                    ? 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-400'
                    : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400'
                )}
              >
                {s.status}
              </span>
            </div>
            <h3 className="mt-3 font-extrabold tracking-tight text-slate-900 dark:text-white">{s.name}</h3>
            <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-slate-400">{s.kind}</p>
            <p className="mt-2 flex-1 text-sm leading-snug text-slate-500 dark:text-slate-400">{s.purpose}</p>
            <dl className="mt-3 border-t border-slate-100 pt-2.5 text-xs dark:border-slate-800">
              <div className="flex justify-between gap-2 py-0.5">
                <dt className="text-slate-400">Records</dt>
                <dd className="font-bold text-slate-700 dark:text-slate-200">{s.records}</dd>
              </div>
              <div className="flex justify-between gap-2 py-0.5">
                <dt className="text-slate-400">Updated</dt>
                <dd className="font-semibold text-slate-500 dark:text-slate-400">{s.lastUpdated}</dd>
              </div>
            </dl>
          </Card>
        ))}
      </div>

      <Card>
        <h2 className="font-bold text-slate-900 dark:text-white">Provider interfaces (dependency-injected)</h2>
        <p className="mt-1 text-xs text-slate-400">
          Interfaces live behind env-gated adapters — production keys activate real providers without code changes.
        </p>
        <div className="-mx-5 mt-4 overflow-x-auto px-5">
          <table className="w-full min-w-[640px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800">
                <th className="th">Interface</th>
                <th className="th">Active implementation</th>
                <th className="th">Env key</th>
                <th className="th">Mode</th>
                <th className="th">Purpose</th>
              </tr>
            </thead>
            <tbody>
              {(providers.data ?? []).map((p) => (
                <tr key={p.interface} className="border-b border-slate-100 last:border-0 dark:border-slate-800">
                  <td className="td font-mono text-xs font-bold text-slate-800 dark:text-slate-100">{p.interface}</td>
                  <td className="td font-mono text-xs text-brand-600 dark:text-brand-400">{p.impl}</td>
                  <td className="td">
                    <span className={clsx('inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[11px] font-bold', p.envVar === '—' ? 'bg-slate-100 text-slate-400 dark:bg-slate-800' : 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400')}>
                      {p.envVar !== '—' && <KeyRound className="h-3 w-3" />} {p.envVar}
                    </span>
                  </td>
                  <td className="td">
                    <span className={clsx('inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold', p.mode?.startsWith('Live') ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400' : 'bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-400')}>
                      <Plug className="h-3 w-3" /> {p.mode ?? 'Demo Adapter'}
                    </span>
                  </td>
                  <td className="td text-xs text-slate-500 dark:text-slate-400">{p.purpose}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

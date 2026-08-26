import type { TimelineEvent } from '../types';
import { fmtTime, fmtDateTime } from '../utils/format';
import clsx from 'clsx';

const KIND_STYLES: Record<TimelineEvent['kind'], { dot: string; label: string }> = {
  detection: { dot: 'bg-rose-500', label: 'Detection' },
  analysis: { dot: 'bg-brand-500', label: 'Analysis' },
  policy: { dot: 'bg-amber-500', label: 'Policy' },
  action: { dot: 'bg-emerald-500', label: 'Action' },
  review: { dot: 'bg-violet-500', label: 'Review' }
};

export default function Timeline({ events }: { events: TimelineEvent[] }) {
  return (
    <ol className="relative space-y-1 pl-1">
      {events.map((ev, i) => {
        const style = KIND_STYLES[ev.kind];
        return (
          <li key={i} className="relative flex gap-4 pb-5 last:pb-0">
            {i < events.length - 1 && (
              <div className="absolute left-[7px] top-5 h-full w-px bg-slate-200 dark:bg-slate-700" />
            )}
            <div className="relative z-10 mt-1 shrink-0">
              <span className={clsx('block h-[15px] w-[15px] rounded-full ring-4 ring-white dark:ring-slate-900', style.dot)} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                <p className="text-sm font-bold text-slate-900 dark:text-white">{ev.label}</p>
                <time className="text-xs font-semibold tabular-nums text-slate-400">{fmtTime(ev.time)}</time>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 opacity-70">{style.label}</span>
              </div>
              {ev.detail && <p className="mt-0.5 text-sm leading-snug text-slate-500 dark:text-slate-400">{ev.detail}</p>}
              <p className="mt-0.5 text-[10px] text-slate-400">{fmtDateTime(ev.time)}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

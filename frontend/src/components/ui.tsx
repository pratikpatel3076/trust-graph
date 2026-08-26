import { useEffect, type ReactNode } from 'react';
import { AlertTriangle, Loader2, RefreshCw, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import clsx from 'clsx';
import type { EntityType } from '../types';
import { RISK_CHIP_CLASSES, RISK_TEXT_CLASSES, STATUS_CHIPS, TYPE_META, riskLevelOf } from '../utils/riskui';

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={clsx('card p-5', className)}>{children}</div>;
}

export function SectionTitle({
  title,
  subtitle,
  right
}: {
  title: string;
  subtitle?: string;
  right?: ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">{title}</h2>
        {subtitle && <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
      </div>
      {right}
    </div>
  );
}

export function RiskBadge({ risk, level, size = 'md' }: { risk?: number; level?: string; size?: 'sm' | 'md' | 'lg' }) {
  const lv = level ?? riskLevelOf(risk ?? 0);
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1 rounded-full font-bold ring-1',
        RISK_CHIP_CLASSES[lv],
        size === 'sm' && 'px-1.5 py-0.5 text-[10px]',
        size === 'md' && 'px-2 py-0.5 text-xs',
        size === 'lg' && 'px-2.5 py-1 text-sm'
      )}
    >
      {risk !== undefined ? `${Math.round(risk)}` : ''} {lv}
    </span>
  );
}

export function ConfidenceBadge({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
        <div
          className={clsx('h-full rounded-full', value >= 90 ? 'bg-emerald-500' : value >= 70 ? 'bg-amber-500' : 'bg-sky-500')}
          style={{ width: `${value}%` }}
        />
      </div>
      <span className="text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-300">{value.toFixed(1)}%</span>
    </span>
  );
}

export function ActorBadge({ type }: { type: EntityType | string }) {
  const meta = TYPE_META[type as EntityType];
  if (!meta) return <span className="text-xs">{type}</span>;
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold"
      style={{ backgroundColor: `${meta.color}18`, color: meta.color }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: meta.color }} />
      {meta.label}
    </span>
  );
}

export function StatusChip({ status }: { status: string }) {
  return (
    <span className={clsx('inline-flex rounded-md px-2 py-0.5 text-[11px] font-semibold', STATUS_CHIPS[status] ?? STATUS_CHIPS.CLOSED)}>
      {status.replace(/_/g, ' ')}
    </span>
  );
}

export function MetricCard({
  label,
  value,
  sub,
  icon,
  tone = 'brand'
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  icon: ReactNode;
  tone?: 'brand' | 'rose' | 'amber' | 'emerald' | 'sky';
}) {
  const tones: Record<string, string> = {
    brand: 'bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300',
    rose: 'bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400',
    amber: 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400',
    emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400',
    sky: 'bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400'
  };
  return (
    <div className="card card-hover flex items-start gap-3.5 p-4">
      <div className={clsx('flex h-10 w-10 shrink-0 items-center justify-center rounded-lg', tones[tone])}>{icon}</div>
      <div className="min-w-0">
        <p className="truncate text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</p>
        <p className="mt-0.5 truncate text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">{value}</p>
        {sub && <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">{sub}</p>}
      </div>
    </div>
  );
}

export function PolicyFlag({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1',
        ok
          ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-500/30'
          : 'bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-400 dark:ring-amber-500/30'
      )}
    >
      {ok ? <ShieldCheck className="h-3.5 w-3.5" /> : <ShieldAlert className="h-3.5 w-3.5" />}
      {children}
    </span>
  );
}

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-slate-500 dark:text-slate-400">
      <Loader2 className="h-5 w-5 animate-spin" />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}

export function SkeletonBlock({ className }: { className?: string }) {
  return <div className={clsx('skeleton', className)} />;
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="card flex flex-col items-center gap-3 p-10 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-500 dark:bg-rose-500/10">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <div>
        <p className="font-semibold text-slate-900 dark:text-white">Something went wrong</p>
        <p className="mx-auto mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">{message}</p>
      </div>
      {onRetry && (
        <button onClick={onRetry} className="btn-secondary mt-1">
          <RefreshCw className="h-4 w-4" /> Retry
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 py-14 text-center">
      <div className="text-3xl">🗂️</div>
      <p className="font-semibold text-slate-800 dark:text-slate-200">{title}</p>
      {hint && <p className="max-w-sm text-sm text-slate-500 dark:text-slate-400">{hint}</p>}
      {action}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  wide
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    if (open) window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm" onClick={onClose} />
      <div
        className={clsx(
          'card relative max-h-[88vh] w-full animate-fade-up overflow-y-auto p-6 shadow-pop',
          wide ? 'max-w-3xl' : 'max-w-xl'
        )}
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">{title}</h3>
          <button onClick={onClose} className="btn-ghost -mr-2 !p-2" aria-label="Close">
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  body,
  confirmLabel = 'Confirm',
  danger
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  body: ReactNode;
  confirmLabel?: string;
  danger?: boolean;
}) {
  if (!open) return null;
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <div className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">{body}</div>
      <div className="mt-6 flex justify-end gap-2">
        <button className="btn-secondary" onClick={onClose}>
          Cancel
        </button>
        <button
          className={danger ? 'btn-danger' : 'btn-primary'}
          onClick={() => {
            onConfirm();
            onClose();
          }}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

export function Tabs({
  tabs,
  active,
  onChange
}: {
  tabs: { id: string; label: string; count?: number }[];
  active: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
      {tabs.map((t) => (
        <button
          key={t.id}
          onClick={() => onChange(t.id)}
          className={clsx(
            'rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors',
            active === t.id
              ? 'bg-brand-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
          )}
        >
          {t.label}
          {t.count !== undefined && (
            <span className={clsx('ml-1.5 text-xs', active === t.id ? 'text-brand-100' : 'text-slate-400')}>{t.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}

export function ContributionBar({ value, max, color }: { value: number; max: number; color?: string }) {
  const width = Math.max(2, Math.round((Math.abs(value) / Math.max(1, max)) * 100));
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
      <div
        className="h-full rounded-full transition-all"
        style={{ width: `${width}%`, backgroundColor: color ?? '#6366f1', opacity: value < 0 ? 0.45 : 1 }}
      />
    </div>
  );
}

export function CheckItem({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <li className="flex items-start gap-2.5 text-sm">
      <span
        className={clsx(
          'mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full text-[10px] font-black text-white',
          ok ? 'bg-emerald-500' : 'bg-rose-500'
        )}
        style={{ height: 18, width: 18 }}
      >
        {ok ? '✓' : '✕'}
      </span>
      <span className={clsx(ok ? 'text-slate-700 dark:text-slate-300' : 'text-rose-600 dark:text-rose-400')}>{children}</span>
    </li>
  );
}

export function LevelPill({ level }: { level: number }) {
  const colors = [
    'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
    'bg-sky-100 text-sky-700 dark:bg-sky-500/10 dark:text-sky-400',
    'bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400',
    'bg-orange-100 text-orange-700 dark:bg-orange-500/10 dark:text-orange-400',
    'bg-violet-100 text-violet-700 dark:bg-violet-500/10 dark:text-violet-400',
    'bg-rose-100 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400'
  ];
  return (
    <span className={clsx('inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold', colors[Math.min(level, 5)])}>
      L{level}
    </span>
  );
}

export { RISK_TEXT_CLASSES };

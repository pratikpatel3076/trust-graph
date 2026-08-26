import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import {
  Activity,
  BadgeCheck,
  Bell,
  ChevronRight,
  CircuitBoard,
  Database,
  FileSearch,
  GanttChartSquare,
  GitBranch,
  HelpCircle,
  LayoutDashboard,
  Moon,
  Network,
  ScrollText,
  Settings as SettingsIcon,
  Share2,
  ShieldAlert,
  Sun,
  Scale,
  Zap
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { api } from '../../services/api';
import { timeAgo } from '../../utils/format';
import type { AppNotification } from '../../types';

const NAV: { group: string; items: { to: string; label: string; icon: ReactNode; end?: boolean }[] }[] = [
  {
    group: 'Overview',
    items: [
      { to: '/dashboard', label: 'Command Center', icon: <LayoutDashboard className="h-4 w-4" /> }
    ]
  },
  {
    group: 'Investigations',
    items: [
      { to: '/investigations', label: 'Fraud Cases', icon: <FileSearch className="h-4 w-4" />, end: true },
      { to: '/graph', label: 'Graph Explorer', icon: <Network className="h-4 w-4" /> },
      { to: '/review', label: 'Review Queue', icon: <BadgeCheck className="h-4 w-4" /> },
      { to: '/appeals', label: 'Appeals', icon: <Scale className="h-4 w-4" /> }
    ]
  },
  {
    group: 'Intelligence',
    items: [
      { to: '/agents', label: 'AI Agents', icon: <CircuitBoard className="h-4 w-4" /> },
      { to: '/data', label: 'Data & Signals', icon: <Database className="h-4 w-4" /> },
      { to: '/simulation', label: 'Simulation', icon: <Zap className="h-4 w-4" /> }
    ]
  },
  {
    group: 'Governance',
    items: [
      { to: '/remediation', label: 'Remediation', icon: <ShieldAlert className="h-4 w-4" /> },
      { to: '/fairness', label: 'Fairness', icon: <GanttChartSquare className="h-4 w-4" /> },
      { to: '/compliance', label: 'Compliance', icon: <ScrollText className="h-4 w-4" /> },
      { to: '/audit', label: 'Audit Log', icon: <Activity className="h-4 w-4" /> }
    ]
  },
  {
    group: 'System',
    items: [
      { to: '/architecture', label: 'Architecture', icon: <GitBranch className="h-4 w-4" /> },
      { to: '/settings', label: 'Settings', icon: <SettingsIcon className="h-4 w-4" /> }
    ]
  }
];

const TITLES: Record<string, { title: string; sub: string }> = {
  '/dashboard': { title: 'Trust & Safety Command Center', sub: 'Live fraud intelligence across the marketplace network' },
  '/investigations': { title: 'Fraud Cases', sub: 'All detected networks and investigations' },
  '/graph': { title: 'Fraud Network Explorer', sub: 'Interactive entity-relationship investigation' },
  '/review': { title: 'Human Review Queue', sub: 'Investigator decisions with full audit trail' },
  '/appeals': { title: 'Appeals Center', sub: 'Every income-affecting action stays appealable' },
  '/agents': { title: 'Multi-Agent AI Investigation', sub: 'Seven specialized cooperating agents' },
  '/data': { title: 'Data & Signals', sub: 'Datasets and provider adapters powering detection' },
  '/simulation': { title: 'Data Ingestion / Simulation', sub: 'Generate live fraud scenarios for the demo' },
  '/remediation': { title: 'Remediation Center', sub: 'Graduated interventions under policy guardrails' },
  '/fairness': { title: 'Fairness & Cohort Monitoring', sub: 'Active parity monitoring on operational cohorts' },
  '/compliance': { title: 'DPDP / Privacy Center', sub: 'Demo representation of privacy-aware controls' },
  '/audit': { title: 'Audit Log', sub: 'Append-only record of every material action' },
  '/architecture': { title: 'System Architecture', sub: 'How TrustGraph thinks end-to-end' },
  '/settings': { title: 'Settings', sub: 'Console preferences and demo controls' }
};

export default function AppLayout() {
  const { theme, toggle } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [guideOpen, setGuideOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const notifRef = useRef<HTMLDivElement>(null);

  const loadNotifications = useCallback(async () => {
    try {
      setNotifications(await api.get<AppNotification[]>('/notifications'));
    } catch {
      /* silent */
    }
  }, []);

  useEffect(() => {
    void loadNotifications();
    const t = setInterval(loadNotifications, 45000);
    return () => clearInterval(t);
  }, [loadNotifications]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const meta =
    Object.entries(TITLES).find(([p]) => location.pathname.startsWith(p))?.[1] ??
    { title: 'Investigation Case', sub: 'Case detail' };

  const unread = notifications.filter((n) => !n.read).length;

  const markAllRead = async () => {
    try {
      await api.post('/notifications/read-all');
      void loadNotifications();
    } catch {
      /* silent */
    }
  };

  return (
    <div className="flex min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-200 px-5 dark:border-slate-800">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 shadow-sm">
            <Share2 className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="text-[15px] font-extrabold leading-tight tracking-tight text-slate-900 dark:text-white">TrustGraph AI</p>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-brand-600 dark:text-brand-400">Trust & Safety OS</p>
          </div>
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
          {NAV.map((section) => (
            <div key={section.group}>
              <p className="mb-1 px-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">{section.group}</p>
              {section.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    clsx(
                      'mb-0.5 flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-brand-50 font-semibold text-brand-700 dark:bg-brand-500/10 dark:text-brand-300'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                    )
                  }
                >
                  {item.icon}
                  {item.label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="border-t border-slate-200 p-4 dark:border-slate-800">
          <div className="rounded-lg bg-gradient-to-br from-brand-600 to-violet-600 p-3 text-white">
            <p className="text-xs font-bold uppercase tracking-wide opacity-80">Demo Environment</p>
            <p className="mt-0.5 text-sm font-extrabold">AI Build 2026 · Track 5</p>
            <p className="mt-1 text-[11px] leading-snug opacity-85">Seeded data · simulated intelligence · no real PII</p>
          </div>
        </div>
      </aside>

      <div className="flex min-h-screen flex-1 flex-col lg:pl-60">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90 sm:px-6">
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-base font-bold tracking-tight text-slate-900 dark:text-white sm:text-lg">{meta.title}</h1>
            <p className="hidden truncate text-xs text-slate-500 dark:text-slate-400 sm:block">{meta.sub}</p>
          </div>

          <button
            onClick={() => navigate('/simulation?auto=mixed')}
            className="btn-primary hidden md:inline-flex"
            title="Inject the flagship mixed multi-actor fraud scenario"
          >
            <Zap className="h-4 w-4" /> Load Demo Scenario
          </button>

          <div className="group relative">
            <span className="inline-flex cursor-help items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-emerald-700 ring-1 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-500/30">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              Demo Mode
            </span>
            <div className="pointer-events-none absolute right-0 top-full z-50 mt-2 w-72 rounded-lg border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-600 opacity-0 shadow-pop transition-opacity group-hover:opacity-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
              This MVP uses seeded demonstration data and simulated intelligence components where external services are unavailable.
            </div>
          </div>

          <div ref={notifRef} className="relative">
            <button
              onClick={() => setNotifOpen((o) => !o)}
              className="btn-ghost relative !p-2"
              title="Notifications"
            >
              <Bell className="h-[18px] w-[18px]" />
              {unread > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-black text-white">
                  {unread}
                </span>
              )}
            </button>
            {notifOpen && (
              <div className="card absolute right-0 top-full z-50 mt-2 w-96 max-w-[calc(100vw-2rem)] animate-fade-up !p-0 shadow-pop">
                <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">Notifications</p>
                  <button onClick={markAllRead} className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400">
                    Mark all read
                  </button>
                </div>
                <div className="max-h-96 overflow-y-auto">
                  {notifications.length === 0 && <p className="px-4 py-6 text-center text-sm text-slate-400">No notifications</p>}
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className={clsx(
                        'border-b border-slate-100 px-4 py-3 last:border-0 dark:border-slate-800',
                        !n.read && 'bg-brand-50/50 dark:bg-brand-500/5'
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[13px] font-bold text-slate-800 dark:text-slate-100">{n.title}</p>
                        <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-black uppercase text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                          {n.channel}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs leading-snug text-slate-500 dark:text-slate-400">{n.body}</p>
                      <p className="mt-1 text-[10px] text-slate-400">{timeAgo(n.ts)}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button onClick={() => setGuideOpen(true)} className="btn-ghost !p-2" title="8-minute judge demo guide">
            <HelpCircle className="h-[18px] w-[18px]" />
          </button>

          <button onClick={toggle} className="btn-ghost !p-2" title={theme === 'light' ? 'Switch to dark' : 'Switch to light'}>
            {theme === 'light' ? <Moon className="h-[18px] w-[18px]" /> : <Sun className="h-[18px] w-[18px]" />}
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <Outlet />
        </main>

        <footer className="border-t border-slate-200 px-6 py-3 text-center text-[11px] text-slate-400 dark:border-slate-800">
          TrustGraph AI — “See the network. Stop the fraud. Protect the good.” · Demo build for AI Build 2026 · Not a production system
        </footer>
      </div>

      {guideOpen && <DemoGuide onClose={() => setGuideOpen(false)} onNavigate={(to) => { navigate(to); setGuideOpen(false); }} />}
    </div>
  );
}

function DemoGuide({ onClose, onNavigate }: { onClose: () => void; onNavigate: (to: string) => void }) {
  const steps = [
    { n: 1, name: 'Command Center', desc: 'KPIs, fraud trend and the live investigation queue', to: '/dashboard' },
    { n: 2, name: 'Graph Explorer', desc: 'The relationship network no transaction rule can see', to: '/graph' },
    { n: 3, name: 'Run AI Investigation', desc: 'Seven cooperating agents analyze the network live', to: '/agents?case=TG-2026-00421&auto=1' },
    { n: 4, name: 'Evidence', desc: 'Why the network was flagged — signal by signal', to: '/investigations/TG-2026-00421/evidence' },
    { n: 5, name: 'Remediation Guardrail', desc: 'Hard action blocked below ≥95% validated precision', to: '/remediation' },
    { n: 6, name: 'Human Review', desc: 'Approve, modify or reject the AI recommendation', to: '/review' },
    { n: 7, name: 'Appeal', desc: 'The affected actor appeals; board resolves it', to: '/appeals' },
    { n: 8, name: 'Fairness', desc: 'Cohort parity monitored continuously', to: '/fairness' },
    { n: 9, name: 'Audit Trail', desc: 'Every material action recorded immutably', to: '/audit' }
  ];
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-sm" onClick={onClose} />
      <div className="card relative max-h-[88vh] w-full max-w-2xl animate-fade-up overflow-y-auto p-6 shadow-pop">
        <div className="mb-1 flex items-center justify-between">
          <h3 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">8-Minute Judge Demo</h3>
          <button onClick={onClose} className="btn-ghost !p-2">
            ✕
          </button>
        </div>
        <p className="mb-5 text-sm text-slate-500 dark:text-slate-400">
          Click any step to jump straight there. The whole story takes ~8 minutes.
        </p>
        <ol className="space-y-2">
          {steps.map((s) => (
            <li key={s.n}>
              <button
                onClick={() => onNavigate(s.to)}
                className="group flex w-full items-center gap-3 rounded-xl border border-slate-200 p-3 text-left transition-colors hover:border-brand-400 hover:bg-brand-50/40 dark:border-slate-800 dark:hover:border-brand-500/50 dark:hover:bg-brand-500/5"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-600 text-xs font-black text-white">
                  {s.n}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-slate-900 dark:text-white">{s.name}</span>
                  <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{s.desc}</span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-500" />
              </button>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}


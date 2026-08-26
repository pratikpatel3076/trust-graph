import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Boxes,
  Eye,
  FileSearch,
  Fingerprint,
  Gavel,
  Network,
  Radar,
  Scale,
  ShieldCheck,
  Share2,
  Sun,
  Moon,
  Zap
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export default function Landing() {
  const { theme, toggle } = useTheme();
  return (
    <div className="min-h-screen bg-white dark:bg-slate-950">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600">
            <Share2 className="h-5 w-5 text-white" />
          </div>
          <span className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">TrustGraph AI</span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={toggle} className="btn-ghost !p-2" title="Toggle theme">
            {theme === 'light' ? <Moon className="h-[18px] w-[18px]" /> : <Sun className="h-[18px] w-[18px]" />}
          </button>
          <Link to="/dashboard" className="btn-primary">
            Launch Investigation Console <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </header>

      <section className="relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 opacity-70 dark:opacity-40"
          style={{
            background:
              'radial-gradient(600px 300px at 15% 10%, rgba(99,102,241,0.12), transparent), radial-gradient(700px 350px at 85% 20%, rgba(244,63,94,0.08), transparent)'
          }}
        />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-6 pb-16 pt-12 lg:grid-cols-2 lg:pb-24 lg:pt-20">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-bold uppercase tracking-wide text-brand-700 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300">
              AI Build 2026 · Track 5 · Trust, Safety & Risk
            </span>
            <h1 className="mt-5 text-4xl font-black leading-tight tracking-tight text-slate-900 dark:text-white sm:text-5xl">
              TrustGraph AI
              <span className="mt-2 block bg-gradient-to-r from-brand-600 to-violet-600 bg-clip-text text-2xl font-extrabold text-transparent sm:text-3xl">
                Multi-Actor Fraud Detection & Remediation
              </span>
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-600 dark:text-slate-300">
              Detect coordinated fraud networks that transaction-level rules cannot see. TrustGraph connects customers,
              sellers, delivery partners and infrastructure into one intelligence graph — then explains exactly why a
              network is dangerous.
            </p>
            <p className="mt-3 text-sm font-semibold uppercase tracking-widest text-brand-600 dark:text-brand-400">
              See the network. Stop the fraud. Protect the good.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/dashboard" className="btn-primary !px-5 !py-2.5 text-base">
                Launch Investigation Console <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/investigations/TG-2026-00421/evidence" className="btn-secondary !px-5 !py-2.5 text-base">
                <FileSearch className="h-4 w-4" /> Explore Demo Case
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-8 gap-y-2 text-sm font-medium text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5"><Network className="h-4 w-4 text-brand-500" /> Graph intelligence</span>
              <span className="inline-flex items-center gap-1.5"><Eye className="h-4 w-4 text-brand-500" /> Explainable AI</span>
              <span className="inline-flex items-center gap-1.5"><Gavel className="h-4 w-4 text-brand-500" /> Human-in-the-loop</span>
              <span className="inline-flex items-center gap-1.5"><Scale className="h-4 w-4 text-brand-500" /> Fairness monitoring</span>
              <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-brand-500" /> DPDP-aware processing</span>
            </div>
          </div>

          <HeroGraph />
        </div>
      </section>

      <TransactionVsNetwork />

      <section className="border-y border-slate-100 bg-slate-50 py-16 dark:border-slate-800 dark:bg-slate-900/40">
        <div className="mx-auto max-w-7xl px-6">
          <h2 className="text-center text-3xl font-black tracking-tight text-slate-900 dark:text-white">
            Built for the full trust decision
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-center text-slate-500 dark:text-slate-400">
            Detection is only the beginning. TrustGraph carries every case through evidence, graduated remediation,
            human review, appeals, fairness monitoring and audit.
          </p>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {[
              {
                icon: <Radar className="h-6 w-6" />,
                title: 'Detect',
                body: 'Identify coordinated fraud across customers, sellers and delivery partners using community detection on the entity graph.'
              },
              {
                icon: <Eye className="h-6 w-6" />,
                title: 'Explain',
                body: 'Show investigators the exact signals and risk contributions behind every score — no black boxes.'
              },
              {
                icon: <ShieldCheck className="h-6 w-6" />,
                title: 'Protect',
                body: 'Apply graduated interventions while preserving human review, appeals and hard-action precision guardrails.'
              }
            ].map((b) => (
              <div key={b.title} className="card card-hover p-6">
                <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
                  {b.icon}
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">{b.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{b.body}</p>
              </div>
            ))}
          </div>

          <div className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { icon: <Network className="h-5 w-5" />, label: 'Graph Intelligence' },
              { icon: <Eye className="h-5 w-5" />, label: 'Explainable AI' },
              { icon: <Gavel className="h-5 w-5" />, label: 'Human Review' },
              { icon: <Boxes className="h-5 w-5" />, label: 'Graduated Remediation' },
              { icon: <Scale className="h-5 w-5" />, label: 'Fairness Monitoring' },
              { icon: <Fingerprint className="h-5 w-5" />, label: 'DPDP-Aware Processing' }
            ].map((f) => (
              <div
                key={f.label}
                className="card flex flex-col items-center gap-2 p-4 text-center"
              >
                <span className="text-brand-600 dark:text-brand-400">{f.icon}</span>
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{f.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-6 py-8 text-sm text-slate-400">
        <span>© 2026 TrustGraph AI — competition MVP. Seeded demo data; simulated intelligence components.</span>
        <Link to="/dashboard" className="font-semibold text-brand-600 hover:underline dark:text-brand-400">
          Open Console →
        </Link>
      </footer>
    </div>
  );
}

function HeroGraph() {
  const nodes: { x: number; y: number; r: number; c: string; pulse?: boolean; label?: string }[] = [
    { x: 260, y: 150, r: 26, c: '#8b5cf6', label: 'S-1042', pulse: true },
    { x: 120, y: 60, r: 13, c: '#6366f1' },
    { x: 90, y: 170, r: 13, c: '#6366f1' },
    { x: 150, y: 265, r: 13, c: '#6366f1' },
    { x: 285, y: 275, r: 13, c: '#6366f1' },
    { x: 395, y: 210, r: 13, c: '#6366f1' },
    { x: 420, y: 80, r: 15, c: '#0ea5e9' },
    { x: 205, y: 25, r: 9, c: '#ec4899' },
    { x: 30, y: 110, r: 9, c: '#f59e0b' },
    { x: 480, y: 140, r: 9, c: '#ef4444' }
  ];
  const edges: [number, number, boolean][] = [
    [0, 1, false], [0, 2, true], [0, 3, true], [0, 4, false], [0, 5, false], [0, 6, true],
    [1, 7, true], [2, 8, true], [5, 9, true], [3, 2, true]
  ];
  return (
    <div className="card relative overflow-hidden !rounded-3xl p-2 shadow-pop">
      <svg viewBox="0 0 520 320" className="w-full">
        {edges.map(([a, b, sus], i) => (
          <line
            key={i}
            x1={nodes[a].x} y1={nodes[a].y} x2={nodes[b].x} y2={nodes[b].y}
            stroke={sus ? '#f43f5e' : '#a5b4fc'}
            strokeWidth={sus ? 2 : 1.4}
            strokeDasharray={sus ? '6 5' : undefined}
            className={sus ? 'animate-dash-flow' : ''}
            opacity={sus ? 0.85 : 0.5}
            style={{ strokeDashoffset: 0 }}
          />
        ))}
        {nodes.map((n, i) => (
          <g key={i}>
            {n.pulse && (
              <circle cx={n.x} cy={n.y} r={n.r} fill="none" stroke="#e11d48" strokeWidth={2}>
                <animate attributeName="r" values={`${n.r};${n.r * 1.9}`} dur="1.8s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="0.7;0" dur="1.8s" repeatCount="indefinite" />
              </circle>
            )}
            <circle cx={n.x} cy={n.y} r={n.r} fill={n.c} stroke="#ffffff" strokeWidth={2.5} />
            {n.label && (
              <text x={n.x} y={n.y - n.r - 10} textAnchor="middle" fontSize="13" fontWeight="800" fill="#e11d48">
                {n.label}
              </text>
            )}
          </g>
        ))}
        <g transform="translate(330 292)">
          <circle cx="0" cy="-6" r="5" fill="#e11d48" />
          <text x="12" y="-2" fontSize="12" fontWeight="700" fill="#64748b">Network Risk: CRITICAL</text>
        </g>
      </svg>
      <div className="absolute left-4 top-4 rounded-full bg-emerald-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-emerald-600 ring-1 ring-emerald-500/30 dark:text-emerald-400">
        ● Live demo graph · seeded data
      </div>
    </div>
  );
}

function TransactionVsNetwork() {
  return (
    <section className="mx-auto max-w-7xl px-6 py-16">
      <div className="grid items-stretch gap-6 lg:grid-cols-[1fr_auto_1fr]">
        <div className="card p-6">
          <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Traditional detection</p>
          <h3 className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">Transaction-level view</h3>
          <div className="mt-5 space-y-3">
            {[
              { t: 'Transaction A', v: 'LOW', c: '#10b981' },
              { t: 'Transaction B', v: 'LOW', c: '#10b981' },
              { t: 'Transaction C', v: 'MEDIUM', c: '#f59e0b' }
            ].map((row) => (
              <div key={row.t} className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3 dark:border-slate-800">
                <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">{row.t}</span>
                <span className="rounded-full px-2.5 py-0.5 text-xs font-black" style={{ backgroundColor: `${row.c}1a`, color: row.c }}>
                  suspicious: {row.v}
                </span>
              </div>
            ))}
          </div>
          <p className="mt-4 text-sm italic text-slate-400">Each event passes independently. The ring slips through.</p>
        </div>

        <div className="hidden items-center justify-center lg:flex">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-600 shadow-pop">
            <ArrowRight className="h-6 w-6 text-white" />
          </div>
        </div>

        <div className="card relative overflow-hidden border-brand-200 p-6 ring-1 ring-brand-100 dark:border-brand-500/30 dark:ring-brand-500/20">
          <p className="text-xs font-bold uppercase tracking-widest text-brand-500">TrustGraph</p>
          <h3 className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">Graph-level view</h3>
          <svg viewBox="0 0 360 190" className="mt-4 w-full">
            <line x1="90" y1="55" x2="180" y2="95" stroke="#6366f1" strokeWidth="1.6" />
            <line x1="90" y1="135" x2="180" y2="95" stroke="#6366f1" strokeWidth="1.6" />
            <line x1="270" y1="55" x2="180" y2="95" stroke="#8b5cf6" strokeWidth="1.6" />
            <line x1="270" y1="135" x2="180" y2="95" stroke="#8b5cf6" strokeWidth="1.6" />
            <line x1="90" y1="55" x2="45" y2="165" stroke="#ec4899" strokeWidth="1.6" strokeDasharray="5 4" className="animate-dash-flow" />
            <line x1="270" y1="55" x2="315" y2="165" stroke="#f59e0b" strokeWidth="1.6" strokeDasharray="5 4" className="animate-dash-flow" />
            <line x1="45" y1="165" x2="315" y2="165" stroke="#ef4444" strokeWidth="1.6" strokeDasharray="5 4" opacity="0.7" />
            {[
              { x: 90, y: 55, c: '#6366f1', l: 'A' },
              { x: 90, y: 135, c: '#6366f1', l: 'B' },
              { x: 270, y: 55, c: '#6366f1', l: 'C' },
              { x: 270, y: 135, c: '#0ea5e9', l: 'D' },
              { x: 180, y: 95, c: '#8b5cf6', l: 'Seller' },
              { x: 45, y: 165, c: '#ec4899', l: '' },
              { x: 315, y: 165, c: '#f59e0b', l: '' }
            ].map((n, i) => (
              <g key={i}>
                <circle cx={n.x} cy={n.y} r="13" fill={n.c} stroke="#fff" strokeWidth="2" />
                {n.l && (
                  <text x={n.x} y={n.y - 19} textAnchor="middle" fontSize="11" fontWeight="700" fill="#64748b">
                    {n.l}
                  </text>
                )}
              </g>
            ))}
            <text x="45" y="185" textAnchor="middle" fontSize="10" fontWeight="700" fill="#94a3b8">Device</text>
            <text x="315" y="185" textAnchor="middle" fontSize="10" fontWeight="700" fill="#94a3b8">Address</text>
          </svg>
          <div className="mt-2 inline-flex items-center gap-2 rounded-lg bg-rose-50 px-3 py-1.5 text-sm font-black text-rose-600 ring-1 ring-rose-500/20 dark:bg-rose-500/10 dark:text-rose-400">
            <Zap className="h-4 w-4" /> Network Risk: CRITICAL
          </div>
          <p className="mt-3 text-sm italic text-slate-500 dark:text-slate-400">
            Same events — connected. Shared device, address and delivery partner expose the ring.
          </p>
        </div>
      </div>
    </section>
  );
}

import { Quote, ShieldCheck } from 'lucide-react';
import type { SignalFinding } from '../types';
import { Card, ContributionBar } from './ui';

export interface EvidenceData {
  caseId: string;
  question: string;
  categories: {
    category: string;
    label: string;
    findings: SignalFinding[];
    contribution: number;
  }[];
  baseScore: number;
  totalContribution: number;
  plainExplanation: string;
  confidenceBreakdown: { label: string; value: number }[];
}

const CATEGORY_COLORS: Record<string, string> = {
  network: '#6366f1',
  identity: '#ec4899',
  transaction: '#0ea5e9',
  rating: '#14b8a6',
  delivery: '#f59e0b',
  velocity: '#8b5cf6'
};

export default function EvidencePanel({ data }: { data: EvidenceData }) {
  const maxContrib = Math.max(...data.categories.map((c) => c.contribution), 1);

  return (
    <div className="space-y-5">
      <Card>
        <h2 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">{data.question}</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Every point of the risk score is attributable to a named signal. Nothing is a black box.
        </p>

        <div className="mt-5 grid gap-4 lg:grid-cols-3">
          {data.categories.map((cat) => (
            <div key={cat.category} className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span
                  className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide"
                  style={{ color: CATEGORY_COLORS[cat.category] }}
                >
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: CATEGORY_COLORS[cat.category] }} />
                  {cat.label}
                </span>
                <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-xs font-black tabular-nums text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  +{cat.contribution}
                </span>
              </div>
              <ul className="space-y-2">
                {cat.findings.map((f, i) => (
                  <li key={i} className="text-sm leading-snug text-slate-600 dark:text-slate-300">
                    <span className="font-semibold text-slate-800 dark:text-slate-100">• {f.title}</span>
                    <br />
                    <span className="text-[13px] text-slate-500 dark:text-slate-400">{f.detail}</span>
                    <div className="mt-1.5">
                      <ContributionBar value={f.contribution} max={30} color={CATEGORY_COLORS[cat.category]} />
                      <span className="mt-0.5 block text-[10px] font-bold uppercase tracking-wide text-slate-400">
                        Risk contribution: +{f.contribution}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-5 rounded-xl bg-slate-50 p-4 dark:bg-slate-800/50">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Score composition</p>
          <div className="mt-2 flex h-4 w-full overflow-hidden rounded-full ring-1 ring-slate-200 dark:ring-slate-700">
            {data.categories.map((cat) => (
              <div
                key={cat.category}
                title={`${cat.label}: +${cat.contribution}`}
                style={{
                  width: `${(cat.contribution / Math.max(data.totalContribution, 1)) * 88}%`,
                  backgroundColor: CATEGORY_COLORS[cat.category]
                }}
                className="h-full"
              />
            ))}
            <div className="h-full flex-1 bg-slate-300 dark:bg-slate-600" title={`Base score: ${data.baseScore}`} />
          </div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {data.categories.map((cat) => (
              <span key={cat.category} className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: CATEGORY_COLORS[cat.category] }} />
                {cat.label} +{cat.contribution}
              </span>
            ))}
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-sm bg-slate-300 dark:bg-slate-600" /> Base {data.baseScore}
            </span>
            <span className="ml-auto font-bold text-slate-700 dark:text-slate-200">Total risk = sum → normalized /100</span>
          </div>
        </div>
      </Card>

      <Card>
        <div className="flex items-start gap-3">
          <Quote className="mt-1 h-6 w-6 shrink-0 text-brand-300" />
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white">AI explanation (evidence-based)</h3>
            <p className="mt-1.5 text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">{data.plainExplanation}</p>
          </div>
        </div>
      </Card>

      <Card>
        <h3 className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
          <ShieldCheck className="text-emerald-500" style={{ height: 18, width: 18 }} />
          Evidence confidence
        </h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {data.confidenceBreakdown.map((c) => (
            <div key={c.label}>
              <div className="mb-1 flex items-baseline justify-between">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">{c.label}</span>
                <span className="text-sm font-extrabold tabular-nums text-slate-900 dark:text-white">{c.value}%</span>
              </div>
              <ContributionBar value={c.value} max={100} color={c.value >= 90 ? '#10b981' : c.value >= 80 ? '#f59e0b' : '#0ea5e9'} />
            </div>
          ))}
        </div>
        <p className="mt-4 text-[11px] text-slate-400">
          Confidence reflects agreement strength across independent signal families for this demo dataset.
        </p>
      </Card>
    </div>
  );
}

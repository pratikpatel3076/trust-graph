import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Bot, CheckCircle2, CircleDashed, Cpu, Loader2, Play, ShieldAlert, ShieldCheck } from 'lucide-react';
import clsx from 'clsx';
import { useApi } from '../hooks/useApi';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { Card, CheckItem, LevelPill, PolicyFlag } from '../components/ui';
import type { BusinessGoalCheck, CaseSummary } from '../types';

interface AgentDef {
  id: string;
  name: string;
  role: string;
  responsibilities: string[];
  color: string;
}

interface AgentRunStep {
  agentId: string;
  agentName: string;
  color: string;
  status: 'done';
  durationMs: number;
  findings: string[];
}

interface AgentRunResult {
  caseId: string;
  steps: AgentRunStep[];
  riskScore: number;
  confidence: number;
  recommendation: string;
  recommendationLevel: number;
  guardrailBlocked: boolean;
  businessGoalCheck: BusinessGoalCheck[];
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function Agents() {
  const [params] = useSearchParams();
  const toast = useToast();
  const cases = useApi<CaseSummary[]>('/cases');
  const agents = useApi<AgentDef[]>('/agents');

  const [caseId, setCaseId] = useState(params.get('case') ?? '');
  const [result, setResult] = useState<AgentRunResult | null>(null);
  const [revealed, setRevealed] = useState(0);
  const [running, setRunning] = useState(false);
  const runToken = useRef(0);

  useEffect(() => {
    const pCase = params.get('case');
    if (pCase) setCaseId(pCase);
  }, [params]);

  const run = useCallback(
    async (target?: string) => {
      const cid = target ?? caseId;
      if (!cid || running) return;
      const token = ++runToken.current;
      setRunning(true);
      setResult(null);
      setRevealed(0);
      try {
        const res = await api.post<AgentRunResult>(`/cases/${cid}/investigate`, {});
        if (token !== runToken.current) return;
        setResult(res);
        for (let i = 1; i <= res.steps.length; i++) {
          await sleep(Math.max(260, res.steps[i - 1].durationMs / 3));
          if (token !== runToken.current) return;
          setRevealed(i);
        }
      } catch (e) {
        if (token === runToken.current) toast('error', e instanceof Error ? e.message : 'Investigation failed');
      } finally {
        if (token === runToken.current) setRunning(false);
      }
    },
    [caseId, running, toast]
  );

  useEffect(() => {
    if (params.get('auto') === '1' && caseId && !running && !result && cases.data) {
      void run(caseId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, caseId, cases.data]);

  const agentList = agents.data ?? [];

  return (
    <div className="grid gap-5 xl:grid-cols-[340px_1fr]">
      <div className="space-y-4">
        <Card>
          <h2 className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
            <Bot className="h-5 w-5 text-brand-500" /> Multi-Agent Investigation
          </h2>
          <p className="mt-1 text-sm leading-snug text-slate-500 dark:text-slate-400">
            Six specialist agents analyze one case in sequence; the orchestrator fuses their findings into a decision.
          </p>
          <label className="label mt-4">Select case</label>
          <select className="input" value={caseId} onChange={(e) => setCaseId(e.target.value)}>
            <option value="">Choose a case…</option>
            {cases.data?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.id} · Risk {c.risk} · {c.title.slice(0, 42)}…
              </option>
            ))}
          </select>
          <button onClick={() => void run()} disabled={!caseId || running} className="btn-primary mt-3 w-full">
            {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            {running ? 'Agents working…' : 'Run Investigation'}
          </button>
        </Card>

        {result && revealed >= result.steps.length && (
          <Card>
            <h3 className="mb-3 font-bold text-slate-900 dark:text-white">Orchestrated outcome</h3>
            <div className="rounded-xl bg-gradient-to-br from-brand-50 to-violet-50 p-4 dark:from-brand-500/10 dark:to-violet-500/10">
              <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Recommended action</p>
              <div className="mt-1 flex items-center justify-between gap-2">
                <p className="text-lg font-black tracking-tight text-brand-700 dark:text-brand-300">{result.recommendation}</p>
                <LevelPill level={result.recommendationLevel} />
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-3">
                <div>
                  <dt className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Risk</dt>
                  <dd className="text-xl font-extrabold tabular-nums text-rose-600 dark:text-rose-400">{result.riskScore}</dd>
                </div>
                <div>
                  <dt className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Confidence</dt>
                  <dd className="text-xl font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">{result.confidence.toFixed(1)}%</dd>
                </div>
              </dl>
            </div>
            <div className={clsx('mt-3 flex items-center gap-2 rounded-lg p-3 text-xs font-semibold', result.guardrailBlocked ? 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400' : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400')}>
              {result.guardrailBlocked ? <ShieldAlert className="h-4 w-4 shrink-0" /> : <ShieldCheck className="h-4 w-4 shrink-0" />}
              {result.guardrailBlocked
                ? 'Hard action blocked by ≥95% precision guardrail → routed to human review.'
                : 'Policy checks passed. Hard actions still require human sign-off.'}
            </div>
            <ul className="mt-4 space-y-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
              {result.businessGoalCheck.map((g) => (
                <CheckItem key={g.label} ok={g.ok}>
                  <span className="font-semibold">{g.label}</span>
                  <span className="block text-xs text-slate-400">{g.detail}</span>
                </CheckItem>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
              <PolicyFlag ok>Evidence-based</PolicyFlag>
              <PolicyFlag ok>Audited</PolicyFlag>
              <PolicyFlag ok>Explainable</PolicyFlag>
            </div>
          </Card>
        )}

        <Card>
          <h3 className="mb-3 text-xs font-bold uppercase tracking-widest text-slate-400">Agent roster ({agentList.length})</h3>
          <ul className="space-y-2.5">
            {agentList.map((a) => (
              <li key={a.id} className="flex items-start gap-2.5">
                <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: a.color }} />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-200">{a.name}</p>
                  <p className="text-[11px] leading-snug text-slate-400">{a.role}</p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card className="min-h-[60vh]">
        {!result && !running && (
          <div className="flex h-full flex-col items-center justify-center py-16 text-center">
            <Cpu className="h-10 w-10 text-slate-200 dark:text-slate-700" />
            <p className="mt-4 max-w-md text-sm text-slate-500 dark:text-slate-400">
              Select a case and press <b>Run Investigation</b>. Watch each agent stream its findings — the same pipeline that
              produced every risk score in this demo.
            </p>
            <button onClick={() => caseId && void run()} disabled={!caseId} className="btn-primary mt-5">
              <Play className="h-4 w-4" /> Run Investigation
            </button>
          </div>
        )}
        {(running || result) && (
          <ol className="relative space-y-0">
            <div className="absolute bottom-6 left-[19px] top-6 w-px bg-slate-200 dark:bg-slate-800" />
            {(result?.steps ?? []).slice(0, Math.max(revealed, running ? 0 : 0)).map((step, i) => {
              const isLast = i === (result?.steps.length ?? 0) - 1;
              const active = i === revealed && running;
              return (
                <li key={step.agentId} className={clsx('relative flex gap-4 py-3', active && 'animate-fade-up')}>
                  <span
                    className="z-10 mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full ring-4 ring-white dark:ring-slate-900"
                    style={{ backgroundColor: `${step.color}18`, color: step.color }}
                  >
                    {i < revealed || !running ? <CheckCircle2 className="h-5 w-5" /> : <Loader2 className="h-5 w-5 animate-spin" />}
                  </span>
                  <div className="min-w-0 flex-1 rounded-xl border border-slate-100 bg-slate-50/60 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-extrabold tracking-tight" style={{ color: step.color }}>
                        {step.agentName}
                      </p>
                      <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                        {isLast ? 'orchestrator' : `step ${i + 1}`} · {(step.durationMs / 1000).toFixed(1)}s
                      </span>
                    </div>
                    <ul className="mt-2 space-y-1">
                      {step.findings.map((f, j) => (
                        <li key={j} className="flex items-start gap-1.5 text-[13px] leading-snug text-slate-600 dark:text-slate-300">
                          <CircleDashed className="mt-0.5 h-3 w-3 shrink-0 opacity-50" style={{ color: step.color }} />
                          {f}
                        </li>
                      ))}
                    </ul>
                  </div>
                </li>
              );
            })}
            {running && (
              <li className="relative flex items-center gap-4 py-3 text-sm font-medium text-slate-400">
                <Loader2 className="ml-3 h-5 w-5 animate-spin text-brand-500" />
                Agents analyzing…
              </li>
            )}
          </ol>
        )}
      </Card>
    </div>
  );
}

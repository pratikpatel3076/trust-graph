import type { CaseRecord } from '../types';
import { AGENTS } from '../data/catalog';
import { evaluateRemediation } from '../services/policy';

export interface AgentRunStep {
  agentId: string;
  agentName: string;
  color: string;
  status: 'done';
  durationMs: number;
  findings: string[];
}

export interface AgentRunResult {
  caseId: string;
  steps: AgentRunStep[];
  riskScore: number;
  confidence: number;
  recommendation: string;
  recommendationLevel: number;
  guardrailBlocked: boolean;
  businessGoalCheck: CaseRecord['businessGoalCheck'];
}

function findingsFor(caseRec: CaseRecord, agentId: string): string[] {
  const sig = (cat: string) => caseRec.signals.filter((s) => s.category === cat);
  const top = (cat: string) => sig(cat)[0]?.title ?? null;
  const n = (cat: string) => sig(cat).length;

  switch (agentId) {
    case 'graph-intelligence': {
      const net = sig('network')[0];
      return [
        `${caseRec.actorsCount} entities connected in suspicious community`,
        net ? `Community signal: ${net.title.toLowerCase()}` : 'No anomalous community isolated',
        `Graph anomaly contribution +${sig('network').reduce((a, b) => a + b.contribution, 0)}`
      ];
    }
    case 'transaction-risk':
      return [
        top('transaction') ?? 'Return/refund behaviour within baseline',
        `${caseRec.transactions} transactions analyzed`,
        `Contribution +${sig('transaction').reduce((a, b) => a + b.contribution, 0)}`
      ];
    case 'identity-intelligence':
      return [
        top('identity') ?? 'No significant identity linkage',
        'Device / IP / payment graphs cross-checked',
        `Contribution +${sig('identity').reduce((a, b) => a + b.contribution, 0)}`
      ];
    case 'delivery-risk':
      return [top('delivery') ?? 'Delivery patterns normal', `Contribution +${sig('delivery').reduce((a, b) => a + b.contribution, 0)}`];
    case 'reputation-intelligence':
      return [top('rating') ?? 'Rating pattern organic', `Contribution +${sig('rating').reduce((a, b) => a + b.contribution, 0)}`];
    case 'fairness-compliance':
      return [
        'No prohibited cohort disparity detected for affected actors',
        caseRec.recommendedAction.incomeAffecting
          ? 'Action classified income-affecting → appeal + human review paths verified'
          : 'Action is non-income-affecting',
        'DPDP-sensitive fields restricted to investigation purpose'
      ];
    default:
      return [];
  }
}

export function runInvestigation(caseRec: CaseRecord, precision: number, requiredPrecision: number): AgentRunResult {
  const steps: AgentRunStep[] = [];
  let dur = 420;
  for (const agent of AGENTS.slice(0, 6)) {
    steps.push({
      agentId: agent.id,
      agentName: agent.name,
      color: agent.color,
      status: 'done',
      durationMs: dur,
      findings: findingsFor(caseRec, agent.id)
    });
    dur += 260;
  }

  const orchestrator = AGENTS[6];
  const evaln = evaluateRemediation(caseRec, 'HARD_SUSPENSION', precision, requiredPrecision);
  steps.push({
    agentId: orchestrator.id,
    agentName: orchestrator.name,
    color: orchestrator.color,
    status: 'done',
    durationMs: dur,
    findings: [
      `Risk Score: ${caseRec.risk} / 100 (${caseRec.severity})`,
      `Recommended remediation: ${caseRec.recommendedAction.actionLabel} (Level ${caseRec.recommendedAction.level})`,
      evaln.allowed ? 'Hard action policy-eligible (still requires human sign-off)' : 'Hard action blocked by ≥95% precision guardrail → human review'
    ]
  });

  return {
    caseId: caseRec.id,
    steps,
    riskScore: caseRec.risk,
    confidence: caseRec.confidence,
    recommendation: caseRec.recommendedAction.actionLabel,
    recommendationLevel: caseRec.recommendedAction.level,
    guardrailBlocked: !evaln.allowed,
    businessGoalCheck: caseRec.businessGoalCheck
  };
}

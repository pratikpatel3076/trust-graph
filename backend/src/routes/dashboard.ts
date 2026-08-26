import { Router } from 'express';
import { store } from '../services/store';

export const dashboardRouter = Router();

dashboardRouter.get('/', (_req, res) => {
  const s = store.state;
  const activeStatuses = ['NEW', 'TRIAGE', 'UNDER_REVIEW', 'ESCALATED', 'ACTION_TAKEN'];
  const active = s.cases.filter((c) => activeStatuses.includes(c.status));
  const highRiskNetworks = active.filter((c) => c.risk >= 75).length;
  const actorTypes = ['customer', 'seller', 'delivery_partner'];
  const suspiciousActors = [...s.entities.values()].filter(
    (e) => actorTypes.includes(e.type) && e.risk >= 60
  ).length;

  const riskCounts = { LOW: 0, MEDIUM: 0, HIGH: 0, CRITICAL: 0 };
  for (const e of s.entities.values()) riskCounts[e.level] += 1;

  const flagged = [...s.entities.values()].filter((e) => actorTypes.includes(e.type) && e.risk >= 60);
  const byType = (t: string) => flagged.filter((e) => e.type === t).length;
  const totalFlagged = Math.max(1, flagged.length);
  const actorSplit = [
    { name: 'Customers', value: Math.round((byType('customer') / totalFlagged) * 100) },
    { name: 'Sellers', value: Math.round((byType('seller') / totalFlagged) * 100) },
    { name: 'Delivery Partners', value: Math.round((byType('delivery_partner') / totalFlagged) * 100) }
  ];

  const queue = active
    .slice()
    .sort((a, b) => b.risk - a.risk)
    .slice(0, 10)
    .map((c) => ({
      id: c.id,
      networkName: c.networkName,
      title: c.title,
      primaryActors: primaryActorsOf(c),
      risk: c.risk,
      confidence: c.confidence,
      exposure: c.exposure,
      recommendedAction: c.recommendedAction.actionLabel,
      status: c.status,
      severity: c.severity
    }));

  res.json({
    kpis: {
      activeInvestigations: active.length,
      highRiskNetworks,
      suspiciousActors,
      preventedLoss: 4260000,
      casesAwaitingReview: s.reviews.filter((r) => r.status === 'PENDING').length,
      appealsPending: s.appeals.filter((a) => a.status === 'PENDING' || a.status === 'UNDER_REVIEW').length
    },
    trend: s.trend,
    actorSplit,
    detectionMethods: [
      { name: 'Graph anomaly', value: 38 },
      { name: 'Return abuse', value: 22 },
      { name: 'Rating manipulation', value: 14 },
      { name: 'Delivery anomaly', value: 11 },
      { name: 'Account linkage', value: 9 },
      { name: 'IP/device linkage', value: 6 }
    ],
    riskDistribution: [
      { name: 'Low', value: riskCounts.LOW, color: '#10b981' },
      { name: 'Medium', value: riskCounts.MEDIUM, color: '#f59e0b' },
      { name: 'High', value: riskCounts.HIGH, color: '#f97316' },
      { name: 'Critical', value: riskCounts.CRITICAL, color: '#e11d48' }
    ],
    queue,
    businessImpact: {
      estimatedPreventedLoss: 870000,
      suspiciousTransactions: 148,
      highRiskNetworks,
      potentialFalsePositivesAvoided: 32,
      humanReviewCases30d: s.reviews.length + 8,
      softInterventions30d: 27,
      whyThisMatters: {
        traditional: 'Traditional transaction-level detection misses coordinated networks.',
        trustgraph: 'TrustGraph finds relationships across actors.',
        result: 'Earlier intervention with fewer unnecessary hard actions.'
      }
    },
    evaluation: evaluationSummary(s),
    comparison: [
      { name: 'Traditional Rules', detectionRate: 41.2, precision: 86.9 },
      { name: 'Transaction Model', detectionRate: 63.5, precision: 90.2 },
      { name: 'TrustGraph', detectionRate: 88.7, precision: 93.4 }
    ],
    guardrail: {
      validatedPrecision: store.effectivePrecision(),
      requiredPrecision: s.requiredPrecision
    }
  });
});

function primaryActorsOf(c: { entityIds: string[] }): string[] {
  const out: string[] = [];
  for (const id of c.entityIds) {
    const e = store.state.entities.get(id);
    if (!e) continue;
    if ((e.type === 'seller' || e.type === 'delivery_partner') && e.risk >= 60) out.push(id);
  }
  if (out.length === 0 && c.entityIds.length > 0) return [c.entityIds[0]];
  return out.slice(0, 3);
}

function evaluationSummary(s: ReturnType<typeof storeState>) {
  const { tp, fp, fn, tn } = s.evaluation;
  const precision = tp / (tp + fp);
  const recall = tp / (tp + fn);
  const f1 = (2 * precision * recall) / (precision + recall);
  const fpr = fp / (fp + tn);
  return {
    confusion: { tp, fp, fn, tn },
    metrics: [
      { label: 'Precision', value: round1(precision * 100), unit: '%' },
      { label: 'Recall', value: round1(recall * 100), unit: '%' },
      { label: 'F1 Score', value: round1(f1 * 100), unit: '%' },
      { label: 'False Positive Rate', value: round1(fpr * 100), unit: '%' }
    ],
    disclaimer: 'Demo benchmark / illustrative evaluation computed from the seeded demo evaluation set.'
  };
}

function storeState() {
  return store.state;
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

import { Router, type Request, type Response } from 'express';
import { store } from '../services/store';
import { runInvestigation } from '../agents/run';
import { guardrailFor } from '../services/policy';

export const casesRouter = Router();

function findCase(id: string) {
  return store.state.cases.find((c) => c.id === id);
}

casesRouter.get('/', (_req, res) => {
  const list = store.state.cases
    .slice()
    .sort((a, b) => b.detectedAt.localeCompare(a.detectedAt))
    .map((c) => ({
      id: c.id,
      title: c.title,
      networkName: c.networkName,
      severity: c.severity,
      status: c.status,
      risk: c.risk,
      confidence: c.confidence,
      exposure: c.exposure,
      actorsCount: c.actorsCount,
      transactions: c.transactions,
      detectedAt: c.detectedAt,
      recommendedAction: c.recommendedAction.actionLabel,
      appliedActionId: c.appliedActionId ?? null
    }));
  res.json(list);
});

casesRouter.get('/:id', (req: Request, res: Response) => {
  const rec = findCase(req.params.id);
  if (!rec) return res.status(404).json({ error: `Case ${req.params.id} not found` });
  const guardrail = guardrailFor(rec, store.effectivePrecision(), store.state.requiredPrecision);
  const linkedReviews = store.state.reviews.filter((r) => r.caseId === rec.id);
  const linkedAppeals = store.state.appeals.filter((a) => a.caseId === rec.id);
  res.json({ ...rec, guardrail, linkedReviews, linkedAppeals });
});

casesRouter.get('/:id/graph', (req: Request, res: Response) => {
  const rec = findCase(req.params.id);
  if (!rec) return res.status(404).json({ error: `Case ${req.params.id} not found` });

  const s = store.state;
  const idSet = new Set(rec.entityIds);
  if (rec.entityIds.length === 0) {
    return res.json({ nodes: [], edges: [] });
  }
  const entities = rec.entityIds.map((id) => s.entities.get(id)).filter((e): e is NonNullable<typeof e> => !!e);
  const edges = s.edges.filter((e) => idSet.has(e.source) && idSet.has(e.target));
  res.json({
    nodes: entities.map((e) => ({
      id: e.id,
      label: e.label,
      type: e.type,
      risk: e.risk,
      level: e.level,
      city: e.city ?? null,
      meta: e.meta
    })),
    edges: edges.map((e) => ({ id: e.id, source: e.source, target: e.target, type: e.type, suspicious: e.suspicious }))
  });
});

casesRouter.get('/:id/evidence', (req: Request, res: Response) => {
  const rec = findCase(req.params.id);
  if (!rec) return res.status(404).json({ error: `Case ${req.params.id} not found` });

  const categories: Record<string, string> = {
    network: 'Network Signals',
    identity: 'Identity Signals',
    transaction: 'Transaction Signals',
    rating: 'Rating Signals',
    delivery: 'Delivery Signals',
    velocity: 'Velocity Signals'
  };

  const evidenceCategories = ['network', 'identity', 'transaction', 'rating', 'delivery', 'velocity']
    .map((cat) => ({
      category: cat,
      label: categories[cat],
      findings: rec.signals.filter((s) => s.category === cat),
      contribution: rec.signals.filter((s) => s.category === cat).reduce((a, b) => a + b.contribution, 0)
    }))
    .filter((g) => g.findings.length > 0);

  const totalContribution = evidenceCategories.reduce(
    (acc, g) => acc + g.contribution,
    0
  );
  const baseScore = Math.max(0, rec.risk - totalContribution);

  res.json({
    caseId: rec.id,
    question: 'Why was this network flagged?',
    categories: evidenceCategories,
    baseScore,
    totalContribution,
    plainExplanation: rec.plainExplanation,
    confidenceBreakdown: rec.confidenceBreakdown
  });
});

casesRouter.post('/:id/investigate', (req: Request, res: Response) => {
  const rec = findCase(req.params.id);
  if (!rec) return res.status(404).json({ error: `Case ${req.params.id} not found` });

  const result = runInvestigation(rec, store.effectivePrecision(), store.state.requiredPrecision);

  store.audit('system:multi-agent', 'INVESTIGATION_RUN', `Risk ${result.riskScore}; recommendation ${result.recommendation}`, rec.id, 'Multi-agent investigation executed');
  if (!result.guardrailBlocked && rec.recommendedAction.actionId === 'HARD_SUSPENSION') {
    store.audit('system:policy-engine', 'HARD_ACTION_ELIGIBLE', 'Precision threshold satisfied; human sign-off still required', rec.id);
  }

  res.json(result);
});

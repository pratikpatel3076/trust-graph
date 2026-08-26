import { Router, type Request, type Response } from 'express';
import { store } from '../services/store';
import { AGENTS, REMEDIATION_LEVELS } from '../data/catalog';
import { evaluateRemediation } from '../services/policy';
import type { CaseRecord, RemediationActionId } from '../types';

export const remediationRouter = Router();

remediationRouter.get('/', (_req, res) => {
  const s = store.state;
  res.json({
    levels: REMEDIATION_LEVELS,
    guardrail: {
      validatedPrecision: store.effectivePrecision(),
      requiredPrecision: s.requiredPrecision,
      overrideActive: s.precisionOverride !== null,
      policyText:
        'Hard actions require ≥95% validated precision. Otherwise, the case is automatically routed to human review.'
    },
    cases: s.cases
      .filter((c) => !['CLOSED', 'RESOLVED'].includes(c.status))
      .sort((a, b) => b.risk - a.risk)
      .map((c) => ({
        id: c.id,
        title: c.title,
        risk: c.risk,
        confidence: c.confidence,
        recommendedAction: c.recommendedAction,
        appliedActionId: c.appliedActionId ?? null
      }))
  });
});

function validateBody(req: Request): { caseRec: CaseRecord; requested: RemediationActionId } | null {
  const body = req.body as { caseId?: string; action?: string; requestedAction?: string };
  const requested = (body.requestedAction ?? body.action) as RemediationActionId;
  const caseRec = store.state.cases.find((c) => c.id === body.caseId);
  const validIds = REMEDIATION_LEVELS.map((l) => l.id);
  if (!caseRec || !requested || !validIds.includes(requested)) return null;
  return { caseRec, requested };
}

remediationRouter.post('/evaluate', (req: Request, res: Response) => {
  const parsed = validateBody(req);
  if (!parsed) return res.status(400).json({ error: 'Provide a valid caseId and action' });
  const evaluation = evaluateRemediation(parsed.caseRec, parsed.requested, store.effectivePrecision(), store.state.requiredPrecision);
  res.json(evaluation);
});

remediationRouter.post('/apply', (req: Request, res: Response) => {
  const parsed = validateBody(req);
  if (!parsed) return res.status(400).json({ error: 'Provide a valid caseId and action' });

  const { caseRec, requested } = parsed;
  const evaluation = evaluateRemediation(caseRec, requested, store.effectivePrecision(), store.state.requiredPrecision);

  if (!evaluation.allowed) {
    store.audit(
      'system:policy-engine',
      'HARD_ACTION_BLOCKED',
      `Blocked ${requested}; downgraded to HUMAN_REVIEW`,
      caseRec.id,
      `Validated precision ${(evaluation.guardrail.validatedPrecision * 100).toFixed(1)}% < required ${Math.round(store.state.requiredPrecision * 100)}%`
    );
    return res.status(409).json({
      error: 'HARD_ACTION_BLOCKED',
      message: 'Automatic hard suspension is blocked by the precision guardrail. The case has been routed to human review.',
      evaluation
    });
  }

  if (evaluation.requiresHumanReview) {
    createReviewItem(caseRec.id, `${evaluation.actionLabel} (policy-routed)`, evaluation.incomeAffecting ? 'HIGH' : 'MEDIUM');
    caseRec.status = 'ESCALATED';
    store.audit('system:orchestrator', 'HUMAN_REVIEW_REQUESTED', 'Routed by policy before application', caseRec.id, evaluation.reason);
    return res.json({ ok: true, routedToReview: true, evaluation, notification: null });
  }

  applyAction(caseRec, requested, evaluation.actionLabel);
  const channel = caseRec.recommendedAction.incomeAffecting ? 'EMAIL' : 'IN_APP';
  const audience = audienceFor(caseRec);
  store.notify(channel, audience, `${evaluation.actionLabel} notice`, `Action ${evaluation.actionLabel} applied in case ${caseRec.id}. You may appeal within the stated window.`, 'seller');
  store.audit('system:orchestrator', 'SOFT_ACTION_APPLIED', `${evaluation.actionLabel} applied`, caseRec.id, evaluation.reason);
  if (evaluation.incomeAffecting) {
    store.audit('system:notifications', 'APPEAL_WINDOW_OPENED', 'Appeal instructions dispatched with time-bound window', caseRec.id);
  }

  res.json({ ok: true, routedToReview: false, evaluation });
});

remediationRouter.post('/escalate', (req: Request, res: Response) => {
  const body = req.body as { caseId?: string };
  const caseRec = store.state.cases.find((c) => c.id === body.caseId);
  if (!caseRec) return res.status(404).json({ error: 'Case not found' });

  const item = createReviewItem(caseRec.id, caseRec.recommendedAction.actionLabel, caseRec.recommendedAction.incomeAffecting ? 'HIGH' : 'MEDIUM');
  caseRec.status = 'ESCALATED';
  store.audit('investigator:you', 'CASE_ESCALATED', 'Escalated to investigator review queue', caseRec.id);
  store.notify('IN_APP', 'trust-safety-team', 'Case escalated for review', `${caseRec.id} escalated — ${caseRec.title}`, 'alert');
  res.json({ ok: true, review: item });
});

function audienceFor(c: CaseRecord): string {
  const actor = c.entityIds.find((id) => id.startsWith('S-'));
  return actor ? `seller:${actor}` : 'affected-actors';
}

function createReviewItem(caseId: string, requestedAction: string, incomeImpact: 'HIGH' | 'MEDIUM') {
  const caseRec = store.state.cases.find((c) => c.id === caseId)!;
  store.state.seq.review += 1;
  const item = {
    id: `RVW-${3405 + store.state.seq.review}`,
    caseId,
    requestedAction,
    incomeImpact,
    evidenceStrength: Math.round(caseRec.confidence),
    riskScore: caseRec.risk,
    confidence: caseRec.confidence,
    slaDeadline: new Date(Date.now() + 6 * 3600000).toISOString(),
    status: 'PENDING' as const,
    createdAt: new Date().toISOString()
  };
  store.state.reviews.unshift(item);
  return item;
}

export function applyAction(caseRec: CaseRecord, actionId: RemediationActionId, label: string): void {
  caseRec.appliedActionId = actionId;
  caseRec.appliedActionAt = new Date().toISOString();
  caseRec.status = actionId === 'MONITOR' ? 'UNDER_REVIEW' : 'ACTION_TAKEN';
  caseRec.timeline.push({
    time: new Date().toISOString(),
    label: `${label} applied`,
    detail: 'Graduated remediation applied with audit trail.',
    kind: 'action'
  });
}

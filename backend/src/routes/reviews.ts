import { Router, type Request, type Response } from 'express';
import { store } from '../services/store';
import { applyAction } from './remediation';

export const reviewsRouter = Router();

reviewsRouter.get('/', (_req, res) => {
  const list = store.state.reviews.map((r) => {
    const c = store.state.cases.find((x) => x.id === r.caseId);
    return { ...r, caseTitle: c?.title ?? '', severity: c?.severity ?? 'MEDIUM' };
  });
  res.json(list);
});

const DECISIONS = ['APPROVE', 'REJECT', 'MODIFY', 'REQUEST_MORE_EVIDENCE'] as const;
type Decision = (typeof DECISIONS)[number];

reviewsRouter.post('/:id/decision', (req: Request, res: Response) => {
  const review = store.state.reviews.find((r) => r.id === req.params.id);
  if (!review) return res.status(404).json({ error: 'Review item not found' });

  const body = req.body as { decision?: string; reason?: string; modifiedAction?: string };
  const decision = body.decision as Decision | undefined;
  if (!decision || !DECISIONS.includes(decision)) {
    return res.status(400).json({ error: 'decision must be APPROVE, REJECT, MODIFY or REQUEST_MORE_EVIDENCE' });
  }
  if (!body.reason || body.reason.trim().length < 8) {
    return res.status(400).json({ error: 'A decision reason of at least 8 characters is required' });
  }

  review.decisionReason = body.reason.trim();
  review.decidedAt = new Date().toISOString();
  review.reviewer = 'you';

  const caseRec = store.state.cases.find((c) => c.id === review.caseId);

  switch (decision) {
    case 'APPROVE':
      review.status = 'APPROVED';
      store.audit('investigator:you', 'REVIEW_APPROVED', `${review.requestedAction} approved`, review.caseId, review.decisionReason);
      if (caseRec) applyAction(caseRec, mapToActionId(review.requestedAction), review.requestedAction);
      break;
    case 'REJECT':
      review.status = 'REJECTED';
      store.audit('investigator:you', 'REVIEW_REJECTED', 'Requested action rejected — no action applied', review.caseId, review.decisionReason);
      if (caseRec) {
        caseRec.status = 'UNDER_REVIEW';
        caseRec.timeline.push({ time: new Date().toISOString(), label: 'Action rejected by investigator', detail: review.decisionReason, kind: 'review' });
      }
      break;
    case 'MODIFY':
      review.status = 'MODIFIED';
      store.audit('investigator:you', 'REVIEW_MODIFIED', `Action modified to ${body.modifiedAction ?? 'lower-impact action'}`, review.caseId, review.decisionReason);
      if (caseRec) applyAction(caseRec, 'FRICTION', body.modifiedAction ?? 'Step-up Verification');
      break;
    default:
      review.status = 'MORE_EVIDENCE';
      store.audit('investigator:you', 'MORE_EVIDENCE_REQUESTED', 'Additional evidence requested from agents', review.caseId, review.decisionReason);
      if (caseRec) caseRec.status = 'TRIAGE';
  }

  res.json({ ok: true, review });
});

function mapToActionId(requested: string): 'TEMPORARY_HOLD' | 'RESTRICTED_ACTIVITY' | 'FRICTION' | 'MONITOR' {
  const lower = requested.toLowerCase();
  if (lower.includes('suspension')) return 'RESTRICTED_ACTIVITY';
  if (lower.includes('restrict') || lower.includes('cod')) return 'RESTRICTED_ACTIVITY';
  if (lower.includes('hold')) return 'TEMPORARY_HOLD';
  if (lower.includes('verification') || lower.includes('friction')) return 'FRICTION';
  return 'MONITOR';
}

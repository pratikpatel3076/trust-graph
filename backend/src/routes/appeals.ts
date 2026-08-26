import { Router, type Request, type Response } from 'express';
import { store } from '../services/store';

export const appealsRouter = Router();

appealsRouter.get('/', (_req, res) => {
  res.json(store.state.appeals);
});

appealsRouter.get('/:id', (req: Request, res: Response) => {
  const appeal = store.state.appeals.find((a) => a.id === req.params.id);
  if (!appeal) return res.status(404).json({ error: 'Appeal not found' });

  const caseRec = store.state.cases.find((c) => c.id === appeal.caseId);
  res.json({
    ...appeal,
    originalDecision: {
      label: appeal.originalAction,
      level: appeal.originalActionLevel,
      incomeAffecting: true,
      appealable: true,
      timeBound: true,
      humanReviewed: true
    },
    caseTitle: caseRec?.title ?? '',
    policyFlags: ['Human-reviewed', 'Appealable', 'Time-bound', 'Income-affecting action']
  });
});

const OUTCOMES = ['UPHOLD', 'REDUCE', 'REVERSE', 'REQUEST_MORE_EVIDENCE'] as const;
type Outcome = (typeof OUTCOMES)[number];

appealsRouter.post('/:id/decision', (req: Request, res: Response) => {
  const appeal = store.state.appeals.find((a) => a.id === req.params.id);
  if (!appeal) return res.status(404).json({ error: 'Appeal not found' });

  const body = req.body as { outcome?: string; reason?: string };
  const outcome = body.outcome as Outcome | undefined;
  if (!outcome || !OUTCOMES.includes(outcome)) {
    return res.status(400).json({ error: 'outcome must be UPHOLD, REDUCE, REVERSE or REQUEST_MORE_EVIDENCE' });
  }
  if (!body.reason || body.reason.trim().length < 8) {
    return res.status(400).json({ error: 'A resolution note of at least 8 characters is required' });
  }

  const statusMap: Record<Outcome, 'UPHELD' | 'REDUCED' | 'REVERSED' | 'INFO_REQUESTED'> = {
    UPHOLD: 'UPHELD',
    REDUCE: 'REDUCED',
    REVERSE: 'REVERSED',
    REQUEST_MORE_EVIDENCE: 'INFO_REQUESTED'
  };

  appeal.status = statusMap[outcome];
  appeal.resolutionNote = body.reason.trim();
  appeal.resolvedAt = new Date().toISOString();

  const actionLabel =
    outcome === 'UPHOLD'
      ? 'APPEAL_UPHELD'
      : outcome === 'REDUCE'
        ? 'APPEAL_ACTION_REDUCED'
        : outcome === 'REVERSE'
          ? 'APPEAL_REVERSED'
          : 'APPEAL_INFO_REQUESTED';

  store.audit('appeals-board:you', actionLabel, `${outcome} — ${appeal.actorId} (${appeal.id})`, appeal.caseId, appeal.resolutionNote);

  if (outcome === 'REVERSE') {
    const caseRec = store.state.cases.find((c) => c.id === appeal.caseId);
    if (caseRec && caseRec.appliedActionId) {
      caseRec.appliedActionId = undefined;
      caseRec.status = 'UNDER_REVIEW';
      caseRec.timeline.push({
        time: new Date().toISOString(),
        label: 'Action reversed on appeal',
        detail: appeal.resolutionNote,
        kind: 'review'
      });
    }
    store.notify('EMAIL', `actor:${appeal.actorId}`, 'Action reversed', `Your appeal ${appeal.id} was successful. The action has been reversed and your account restored.`, 'appeal');
  } else if (outcome === 'UPHOLD') {
    store.notify('EMAIL', `actor:${appeal.actorId}`, 'Appeal decision', `Your appeal ${appeal.id} was reviewed. The original action stands. The window closes automatically per policy.`, 'appeal');
  } else if (outcome === 'REDUCE') {
    store.notify('WHATSAPP', `actor:${appeal.actorId}`, 'Action reduced', `Your appeal ${appeal.id} was partially successful — a lower-impact action now applies.`, 'appeal');
  } else {
    store.notify('EMAIL', `actor:${appeal.actorId}`, 'More information needed', `Regarding appeal ${appeal.id}: additional evidence has been requested. SLA clock paused.`, 'appeal');
  }

  res.json({ ok: true, appeal });
});

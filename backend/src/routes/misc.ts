import { Router } from 'express';
import { store } from '../services/store';
import { AGENTS, DATA_SOURCES, PROVIDERS, REMEDIATION_LEVELS } from '../data/catalog';
import { currentSnapshot as fairnessSnapshot, applyMitigation, resetFairnessMitigation } from '../fairness/fairness';
import { complianceSnapshot } from '../compliance/compliance';

export const miscRouter = Router();

miscRouter.get('/agents', (_req, res) => {
  res.json(AGENTS);
});

miscRouter.get('/remediation-levels', (_req, res) => {
  res.json(REMEDIATION_LEVELS);
});

miscRouter.get('/sources', (_req, res) => {
  res.json(DATA_SOURCES);
});

miscRouter.get('/providers', (_req, res) => {
  const rows = PROVIDERS.map((p) => ({
    ...p,
    mode: p.envVar !== '—' && process.env[p.envVar] ? 'Live API (key configured)' : 'Demo Adapter',
    status: 'Available'
  }));
  res.json(rows);
});

miscRouter.get('/fairness', (_req, res) => {
  res.json(fairnessSnapshot());
});

miscRouter.post('/fairness/mitigate', (_req, res) => {
  const snap = applyMitigation();
  store.audit('system:fairness-monitor', 'FAIRNESS_MITIGATION_APPLIED', 'Affected-cohort decisions routed to additional human review', undefined, 'East-region action-rate disparity');
  store.notify('IN_APP', 'trust-safety-team', 'Fairness mitigation applied', 'Region–East cohort decisions now require additional human review.', 'alert');
  res.json({ ok: true, snapshot: snap });
});

miscRouter.get('/compliance', (_req, res) => {
  res.json(complianceSnapshot());
});

miscRouter.get('/audit', (req, res) => {
  let list = store.state.audit.slice().sort((a, b) => b.ts.localeCompare(a.ts));
  const action = req.query.action as string | undefined;
  const caseId = req.query.caseId as string | undefined;
  if (action && action !== 'ALL') list = list.filter((e) => e.action === action);
  if (caseId) list = list.filter((e) => e.caseId === caseId);
  const limit = Math.min(Number(req.query.limit ?? 200), 500);
  res.json(list.slice(0, limit));
});

miscRouter.get('/notifications', (_req, res) => {
  res.json(store.state.notifications.slice().sort((a, b) => b.ts.localeCompare(a.ts)));
});

miscRouter.post('/notifications/read-all', (_req, res) => {
  for (const n of store.state.notifications) n.read = true;
  res.json({ ok: true });
});

miscRouter.get('/settings', (_req, res) => {
  res.json({
    requiredPrecision: store.state.requiredPrecision,
    validatedPrecision: store.state.validatedPrecision,
    overrideActive: store.state.precisionOverride !== null,
    demoMode: true
  });
});

miscRouter.put('/settings', (req, res) => {
  const body = req.body as { requiredPrecision?: number; precisionOverride?: number | null };
  if (typeof body.requiredPrecision === 'number') {
    if (body.requiredPrecision < 0.5 || body.requiredPrecision > 0.999) {
      return res.status(400).json({ error: 'requiredPrecision must be between 0.5 and 0.999' });
    }
    store.state.requiredPrecision = body.requiredPrecision;
    store.audit('investigator:you', 'POLICY_THRESHOLD_UPDATED', `Hard-action precision threshold set to ${Math.round(body.requiredPrecision * 100)}%`);
  }
  if (body.precisionOverride !== undefined) {
    store.state.precisionOverride =
      body.precisionOverride === null ? null : Math.max(0.5, Math.min(0.999, body.precisionOverride));
    store.audit(
      'investigator:you',
      'PRECISION_OVERRIDE_SET',
      store.state.precisionOverride === null ? 'Validated precision override cleared' : `Simulated validated precision ${(store.state.precisionOverride * 100).toFixed(1)}%`
    );
  }
  res.json({
    requiredPrecision: store.state.requiredPrecision,
    validatedPrecision: store.effectivePrecision(),
    overrideActive: store.state.precisionOverride !== null
  });
});

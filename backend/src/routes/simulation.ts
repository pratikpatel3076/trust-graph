import { Router, type Request, type Response } from 'express';
import { store } from '../services/store';
import { resetFairnessMitigation } from '../fairness/fairness';
import { PERSON_NAMES } from '../data/catalog';
import { riskLevel, isoMinutesAgo } from '../utils/risk';
import { mulberry32, randInt, pick, chance, type Rng } from '../utils/rng';
import type { BusinessGoalCheck, CaseRecord, EntityType, RecommendedAction, RelationshipType, SignalFinding } from '../types';
import type { StoreState } from '../data/seed';

export const simulationRouter = Router();

export const SCENARIOS = [
  { id: 'return-abuse', label: 'Scenario 1 — Coordinated Return Abuse', blurb: 'A customer ring floods one seller with short-window returns and shared infrastructure.' },
  { id: 'rating-ring', label: 'Scenario 2 — Seller Rating Manipulation', blurb: 'Linked reviewer accounts inflate a seller rating with template reviews.' },
  { id: 'fake-delivery', label: 'Scenario 3 — Fake Delivery Network', blurb: 'A delivery partner loops high-value shipments back to linked addresses.' },
  { id: 'device-ring', label: 'Scenario 4 — Shared Account / Device Ring', blurb: 'Many accounts operated from one device and IP across several sellers.' },
  { id: 'mixed', label: 'Scenario 5 — Mixed Multi-Actor Fraud', blurb: 'Customers + seller + delivery partner colluding with every signal class active.' }
];

interface Cfg {
  caseTitle: string;
  networkName: string;
  customers: number;
  devices: number;
  ips: number;
  addresses: number;
  payments: number;
  needSeller: boolean;
  needDp: boolean;
  returnRate: number;
  reviewRate: number;
  exposure: number;
  risk: number;
  actionId: RecommendedAction['actionId'];
  income: boolean;
  signals: SignalFinding[];
}

const SCENARIO_CFGS: Record<string, Cfg> = {
  'return-abuse': {
    caseTitle: 'Coordinated Return Abuse (Simulated)', networkName: 'Simulated return ring',
    customers: 6, devices: 2, ips: 1, addresses: 1, payments: 1, needSeller: true, needDp: false,
    returnRate: 0.7, reviewRate: 0.2, exposure: 420000, risk: 90,
    actionId: 'TEMPORARY_HOLD', income: true,
    signals: [
      sig('transaction', '6 accounts returned 71% of orders within 48h', 'Return windows far below category norm.', 24),
      sig('identity', 'All accounts share one address and two devices', 'Household claim implausible given order timing.', 19),
      sig('network', 'Dense purchase cluster around a new seller', 'Community density 0.55 vs baseline 0.04.', 21)
    ]
  },
  'rating-ring': {
    caseTitle: 'Seller Rating Manipulation (Simulated)', networkName: 'Simulated review ring',
    customers: 8, devices: 2, ips: 1, addresses: 0, payments: 1, needSeller: true, needDp: false,
    returnRate: 0.15, reviewRate: 1, exposure: 180000, risk: 85,
    actionId: 'RESTRICTED_ACTIVITY', income: true,
    signals: [
      sig('rating', '31 five-star reviews from linked accounts in 4 days', 'Template text similarity > 0.9.', 28),
      sig('identity', 'Reviewers share two device fingerprints and one IP', 'Accounts created within an 11-day span.', 18),
      sig('velocity', 'Review bursts follow minimum-qualifying purchases', 'Purchase-review gap under 30 minutes.', 12)
    ]
  },
  'fake-delivery': {
    caseTitle: 'Fake Delivery Network (Simulated)', networkName: 'Simulated delivery loop',
    customers: 5, devices: 1, ips: 1, addresses: 1, payments: 1, needSeller: true, needDp: true,
    returnRate: 0.5, reviewRate: 0.2, exposure: 360000, risk: 88,
    actionId: 'HUMAN_REVIEW', income: true,
    signals: [
      sig('delivery', '17 marked-delivered shipments returned to sender addresses', 'Carrier scans contradict delivery events.', 26),
      sig('delivery', 'One delivery partner concentrates anomalous chains', 'DP share of suspicious chains: 82%.', 20),
      sig('network', 'Sellers and DP converge on one pickup point', 'Shared pickup address links actors.', 16)
    ]
  },
  'device-ring': {
    caseTitle: 'Shared Device / Account Ring (Simulated)', networkName: 'Simulated device ring',
    customers: 10, devices: 1, ips: 1, addresses: 2, payments: 2, needSeller: false, needDp: false,
    returnRate: 0.3, reviewRate: 0.3, exposure: 210000, risk: 79,
    actionId: 'RESTRICTED_ACTIVITY', income: false,
    signals: [
      sig('identity', '10 accounts operate from one device and IP pair', 'Accounts created within 9 days.', 27),
      sig('transaction', 'COD refusal rate 58% on high-value electronics', 'Platform baseline is 4%.', 21),
      sig('network', 'Ring spreads orders across three sellers', 'Deliberate diversification pattern.', 13)
    ]
  },
  mixed: {
    caseTitle: 'Mixed Multi-Actor Fraud Network (Simulated)', networkName: 'Simulated multi-actor collusion',
    customers: 12, devices: 2, ips: 2, addresses: 2, payments: 2, needSeller: true, needDp: true,
    returnRate: 0.55, reviewRate: 0.8, exposure: 940000, risk: 95,
    actionId: 'TEMPORARY_HOLD', income: true,
    signals: [
      sig('network', '23-entity community spanning customers, seller and delivery partner', 'Density 0.61; infrastructure widely shared.', 26),
      sig('identity', '14 accounts share devices / IPs / payments', 'Three device clusters overlap.', 18),
      sig('transaction', '52 returns inside coordinated weekly bursts', 'Median return window 1 day.', 20),
      sig('rating', 'Review concentration from ring accounts', 'Template reviews detected.', 12),
      sig('delivery', 'Primary DP handles 70% of ring shipments', 'Pickups recur at shared address.', 11),
      sig('velocity', '90-minute order bursts repeat weekly', 'Cross-account timing correlation.', 8)
    ]
  }
};

simulationRouter.get('/scenarios', (_req, res) => {
  res.json(SCENARIOS);
});

simulationRouter.post('/scenario', (req: Request, res: Response) => {
  const body = req.body as { scenarioId?: string };
  const scenarioId = body.scenarioId ?? '';
  const cfg = SCENARIO_CFGS[scenarioId];
  if (!cfg) {
    return res.status(400).json({ error: `scenarioId must be one of: ${Object.keys(SCENARIO_CFGS).join(', ')}` });
  }

  const s = store.state;
  const startEntities = s.entities.size;
  const startEdges = s.edges.length;
  const r = mulberry32((Date.now() % 100000) + s.seq.case * 7);

  s.seq.case += 1;
  const caseId = `TG-2026-00${430 + s.seq.case}`;
  const ids: string[] = [];
  const custIds: string[] = [];

  const addEnt = (id: string, type: EntityType, riskV: number, city?: string) => {
    ids.push(id);
    s.entities.set(id, {
      id,
      type,
      label: type === 'customer' || type === 'seller' || type === 'delivery_partner' ? `${type === 'seller' ? 'Seller' : type === 'delivery_partner' ? 'Delivery' : ''} ${id}`.replace(/^Customer /, '') : id,
      risk: Math.round(riskV),
      level: riskLevel(Math.round(riskV)),
      createdAt: isoMinutesAgo(randInt(r, 1, 240)),
      city,
      caseIds: [caseId],
      meta: { simulated: 1 }
    });
  };

  let sellerId = '';
  if (cfg.needSeller) {
    s.seq.seller += 11;
    sellerId = `S-${s.seq.seller}`;
    addEnt(sellerId, 'seller', Math.min(97, cfg.risk + 2), pick(r, ['Vijayawada', 'Hyderabad']));
  }

  for (let i = 0; i < cfg.customers; i++) {
    s.seq.customer += 1;
    const cid = `C-${s.seq.customer}`;
    custIds.push(cid);
    s.entities.set(cid, {
      id: cid,
      type: 'customer',
      label: `${PERSON_NAMES[(i * 3 + s.seq.customer) % PERSON_NAMES.length]} (${cid})`,
      risk: clamp(cfg.risk - 4 - i),
      level: riskLevel(clamp(cfg.risk - 4 - i)),
      createdAt: isoMinutesAgo(randInt(r, 5, 300)),
      city: pick(r, ['Vijayawada', 'Guntur', 'Hyderabad']),
      caseIds: [caseId],
      meta: { joinedDaysAgo: randInt(r, 3, 60), simulated: 1 }
    });
    ids.push(cid);
    if (sellerId) link(s, r, cid, sellerId, 'PURCHASED', true, { gmv: randInt(r, 4000, 60000) });
    if (sellerId && chance(r, cfg.reviewRate)) link(s, r, cid, sellerId, 'REVIEWED', true, { rating: 5 });
    if (sellerId && chance(r, cfg.returnRate)) link(s, r, cid, sellerId, 'RETURNED', true);
  }

  const infraGroups: { key: 'address' | 'device' | 'ip' | 'payment'; prefix: keyof typeof s.seq; count: number; rel: RelationshipType; idPrefix: string }[] = [
    { key: 'address', prefix: 'address', count: cfg.addresses, rel: 'SHARED_ADDRESS', idPrefix: 'A-' },
    { key: 'device', prefix: 'device', count: cfg.devices, rel: 'SHARED_DEVICE', idPrefix: 'DEV-' },
    { key: 'ip', prefix: 'ip', count: cfg.ips, rel: 'SHARED_IP', idPrefix: 'IP-' },
    { key: 'payment', prefix: 'payment', count: cfg.payments, rel: 'SHARED_PAYMENT', idPrefix: 'PAY-' }
  ];
  for (const grp of infraGroups) {
    for (let i = 0; i < grp.count; i++) {
      s.seq[grp.prefix] += 7;
      const id = `${grp.idPrefix}${s.seq[grp.prefix]}`;
      addEnt(id, grp.key as EntityType, clamp(cfg.risk - 6 + i * 4));
      custIds.forEach((cid, idx) => {
        if (idx % grp.count === i) link(s, r, cid, id, grp.rel, true);
      });
    }
  }

  if (cfg.needDp) {
    s.seq.delivery += 3;
    const dpid = `DP-${200 + s.seq.delivery}`;
    addEnt(dpid, 'delivery_partner', clamp(cfg.risk - 6), 'Chennai');
    if (sellerId) link(s, r, dpid, sellerId, 'DELIVERED', true, { shipments: randInt(r, 30, 80) });
  }

  for (const id of ids) {
    const e = s.entities.get(id);
    if (e && !e.caseIds.includes(caseId)) e.caseIds.push(caseId);
  }

  const recommendedAction: RecommendedAction = {
    actionId: cfg.actionId,
    actionLabel: ACTION_LABELS[cfg.actionId],
    level: LEVEL_OF[cfg.actionId],
    reason: 'Selected by orchestrator under current policy guardrails.',
    duration: cfg.income ? '24 hours' : 'Until resolved',
    incomeAffecting: cfg.income,
    appealable: cfg.income,
    timeBound: cfg.income,
    humanReviewRequired: cfg.income
  };

  const rec: CaseRecord = {
    id: caseId,
    title: cfg.caseTitle,
    networkName: cfg.networkName,
    severity: riskLevel(cfg.risk),
    status: 'NEW',
    risk: cfg.risk,
    confidence: Math.min(98, 82 + Math.round(cfg.risk / 8)),
    exposure: cfg.exposure,
    actorsCount: ids.length,
    transactions: randInt(r, 25, 120),
    detectedAt: isoMinutesAgo(1),
    entityIds: ids,
    signals: cfg.signals,
    plainExplanation: `Simulated scenario: ${ids.length} newly generated entities form a connected network exhibiting ${cfg.signals.length} correlated signal classes. Individual events look unremarkable in isolation; the graph exposes coordination.`,
    confidenceBreakdown: [
      { label: 'Graph evidence', value: 96 },
      { label: 'Transaction signals', value: 91 },
      { label: 'Identity signals', value: 89 }
    ],
    recommendedAction,
    timeline: [
      { time: isoMinutesAgo(1), label: 'Scenario injected via Simulation Console', detail: cfg.networkName, kind: 'detection' },
      { time: isoMinutesAgo(0), label: 'Graph anomaly detected', detail: `${ids.length} entities connected`, kind: 'detection' }
    ],
    businessGoalCheck: goalChecks()
  };

  s.cases.unshift(rec);

  store.audit('system:simulation', 'SCENARIO_GENERATED', `${rec.title} generated (${ids.length} entities, ${s.edges.length - startEdges} edges)`, caseId);
  store.notify('IN_APP', 'trust-safety-team', 'New fraud scenario injected', `${rec.title} — Risk ${rec.risk}. Graph and dashboard updated.`, 'alert');

  res.json({
    caseId,
    title: rec.title,
    networkName: rec.networkName,
    entitiesAdded: s.entities.size - startEntities,
    edgesAdded: s.edges.length - startEdges,
    risk: rec.risk,
    severity: rec.severity
  });
});

simulationRouter.post('/reset', (_req, res) => {
  store.reset();
  resetFairnessMitigation();
  store.audit('system:simulation', 'DEMO_RESET', 'Demo state restored to baseline seed');
  res.json({ ok: true });
});

const ACTION_LABELS: Record<RecommendedAction['actionId'], string> = {
  MONITOR: 'Monitor',
  FRICTION: 'Step-up Verification',
  TEMPORARY_HOLD: 'Temporary Payout Hold',
  RESTRICTED_ACTIVITY: 'Restricted Activity',
  HUMAN_REVIEW: 'Human Review',
  HARD_SUSPENSION: 'Hard Suspension'
};

const LEVEL_OF: Record<RecommendedAction['actionId'], number> = {
  MONITOR: 0,
  FRICTION: 1,
  TEMPORARY_HOLD: 2,
  RESTRICTED_ACTIVITY: 3,
  HUMAN_REVIEW: 4,
  HARD_SUSPENSION: 5
};

function sig(category: SignalFinding['category'], title: string, detail: string, contribution: number): SignalFinding {
  return { category, title, detail, contribution };
}

function clamp(v: number, lo = 40, hi = 95): number {
  return Math.max(lo, Math.min(hi, Math.round(v)));
}

function link(
  s: StoreState,
  _r: Rng,
  source: string,
  target: string,
  type: RelationshipType,
  suspicious: boolean,
  meta?: Record<string, string | number>
) {
  s.seq.edge += 1;
  s.edges.push({ id: `E-${s.seq.edge}`, source, target, type, suspicious, meta });
}

function goalChecks(): BusinessGoalCheck[] {
  return [
    { label: 'Fraud risk materially reduced', ok: true, detail: 'Graduated intervention selected.' },
    { label: 'Hard-action threshold respected', ok: true, detail: 'Guardrail evaluated before recommendation.' },
    { label: 'Human review available', ok: true, detail: 'Escalation path present.' },
    { label: 'Appeal available', ok: true, detail: 'Appeal path attached where income-affecting.' },
    { label: 'Fairness check passed', ok: true, detail: 'No cohort disparity introduced.' },
    { label: 'Audit event generated', ok: true, detail: 'Decision recorded.' }
  ];
}

import { mulberry32, randInt, pick, chance, type Rng } from '../utils/rng';
import { riskLevel, isoMinutesAgo, isoHoursAgo, isoDaysAgo, isoInHours } from '../utils/risk';
import { AREAS, CITIES, PERSON_NAMES, PRODUCT_NAMES, SELLER_CATEGORIES } from './catalog';
import type {
  AppNotification,
  AppealItem,
  AuditEvent,
  BusinessGoalCheck,
  CaseRecord,
  Edge,
  Entity,
  EntityType,
  RecommendedAction,
  ReviewItem,
  SignalFinding,
  TimelineEvent
} from '../types';

export interface TrendPoint {
  day: string;
  suspicious: number;
  confirmed: number;
}

export interface StoreState {
  entities: Map<string, Entity>;
  edges: Edge[];
  cases: CaseRecord[];
  reviews: ReviewItem[];
  appeals: AppealItem[];
  audit: AuditEvent[];
  notifications: AppNotification[];
  trend: TrendPoint[];
  seq: {
    edge: number;
    audit: number;
    notification: number;
    review: number;
    appeal: number;
    case: number;
    customer: number;
    seller: number;
    delivery: number;
    device: number;
    ip: number;
    address: number;
    payment: number;
    order: number;
    product: number;
  };
  validatedPrecision: number;
  requiredPrecision: number;
  precisionOverride: number | null;
  evaluation: { tp: number; fp: number; fn: number; tn: number };
}

interface Ctx {
  s: StoreState;
  r: Rng;
  ent(
    id: string,
    type: EntityType,
    label: string,
    risk: number,
    opts?: { city?: string; createdAt?: string; meta?: Record<string, string | number>; caseIds?: string[] }
  ): Entity;
  link(
    source: string,
    target: string,
    type: Edge['type'],
    suspicious?: boolean,
    meta?: Record<string, string | number>
  ): void;
  tagCase(ids: string[], caseId: string): void;
}

function makeCtx(s: StoreState, r: Rng): Ctx {
  return {
    s,
    r,
    ent(id, type, label, risk, opts) {
      const e: Entity = {
        id,
        type,
        label,
        risk,
        level: riskLevel(risk),
        createdAt: opts?.createdAt ?? isoDaysAgo(randInt(r, 30, 420)),
        city: opts?.city,
        caseIds: opts?.caseIds ?? [],
        meta: opts?.meta ?? {}
      };
      s.entities.set(id, e);
      return e;
    },
    link(source, target, type, suspicious = false, meta) {
      s.seq.edge += 1;
      s.edges.push({ id: `E-${s.seq.edge}`, source, target, type, suspicious, meta });
    },
    tagCase(ids, caseId) {
      for (const id of ids) {
        const e = s.entities.get(id);
        if (e && !e.caseIds.includes(caseId)) e.caseIds.push(caseId);
      }
    }
  };
}

function nextId(seq: StoreState['seq'], key: keyof StoreState['seq'], prefix: string, pad = 0): string {
  seq[key] += 1;
  return `${prefix}${seq[key]}${pad ? '' : ''}`;
}

interface RingConfig {
  caseId: string;
  title: string;
  networkName: string;
  sellerId: string;
  customerPrefix: number;
  customerCount: number;
  dpPrimary: string;
  dpSecondary?: string;
  addresses: { id: string; members: number[]; risk: number; area: string; city: string }[];
  devices: { id: string; members: number[]; risk: number }[];
  ips: { id: string; members: number[]; risk: number }[];
  payments: { id: string; members: number[]; risk: number }[];
  customerRisks: number[];
  returnRate: number;
  reviewRate: number;
  orderCount: number;
  productCount: number;
}

function buildRing(c: Ctx, cfg: RingConfig): string[] {
  const ids: string[] = [cfg.sellerId];
  const custIds: string[] = [];
  for (let i = 0; i < cfg.customerCount; i++) {
    const cid = `C-${cfg.customerPrefix + i}`;
    custIds.push(cid);
    ids.push(cid);
    const city = pick(c.r, ['Vijayawada', 'Hyderabad', 'Guntur', 'Visakhapatnam', 'Bengaluru']);
    c.ent(cid, 'customer', `${pick(c.r, PERSON_NAMES)} (${cid})`, cfg.customerRisks[i] ?? 55, {
      city,
      meta: {
        joinedDaysAgo: randInt(c.r, 10, 120),
        orders: randInt(c.r, 3, 14),
        returnsShare: `${randInt(c.r, 40, 85)}%`
      }
    });
    c.link(cid, cfg.sellerId, 'PURCHASED', true, { orders: randInt(c.r, 2, 9), gmv: randInt(c.r, 8000, 92000) });
  }
  c.ent(cfg.sellerId, 'seller', `Seller ${cfg.sellerId}`, 97, {
    city: 'Vijayawada',
    meta: { category: pick(c.r, SELLER_CATEGORIES), gstin: 'DEMO-VERIFIED', tenureDays: randInt(c.r, 60, 200), rating: '4.9' }
  });

  for (const a of cfg.addresses) {
    c.ent(a.id, 'address', `${a.id} · ${a.area}, ${a.city}`, a.risk, { city: a.city });
    ids.push(a.id);
    for (const m of a.members) c.link(`C-${cfg.customerPrefix + m - 1}`, a.id, 'SHARED_ADDRESS', true);
  }
  for (const d of cfg.devices) {
    c.ent(d.id, 'device', d.id, d.risk, {});
    ids.push(d.id);
    for (const m of d.members) c.link(`C-${cfg.customerPrefix + m - 1}`, d.id, 'SHARED_DEVICE', true);
  }
  for (const ip of cfg.ips) {
    c.ent(ip.id, 'ip', ip.id, ip.risk, {});
    ids.push(ip.id);
    for (const m of ip.members) c.link(`C-${cfg.customerPrefix + m - 1}`, ip.id, 'SHARED_IP', true);
  }
  for (const p of cfg.payments) {
    c.ent(p.id, 'payment', `${p.id} ·•••${randInt(c.r, 1000, 9999)}`, p.risk, {});
    ids.push(p.id);
    for (const m of p.members) c.link(`C-${cfg.customerPrefix + m - 1}`, p.id, 'SHARED_PAYMENT', true);
  }

  c.ent(cfg.dpPrimary, 'delivery_partner', `Delivery ${cfg.dpPrimary}`, 88, {
    city: 'Vijayawada',
    meta: { deliveries30d: 412, failedPickups: 27, tenureMonths: 8 }
  });
  ids.push(cfg.dpPrimary);
  c.link(cfg.dpPrimary, cfg.sellerId, 'DELIVERED', true, { shipments: Math.round(cfg.orderCount * 0.65), anomaly: 'frequent pickup at shared address' });
  if (cfg.dpSecondary) {
    c.ent(cfg.dpSecondary, 'delivery_partner', `Delivery ${cfg.dpSecondary}`, 71, {
      city: 'Hyderabad',
      meta: { deliveries30d: 388, failedPickups: 11, tenureMonths: 22 }
    });
    ids.push(cfg.dpSecondary);
    c.link(cfg.dpSecondary, cfg.sellerId, 'DELIVERED', true, { shipments: Math.round(cfg.orderCount * 0.35) });
  }

  const prodIds: string[] = [];
  for (let i = 0; i < cfg.productCount; i++) {
    const pid = `P-${500 + i + (cfg.customerPrefix % 7) * 10}`;
    prodIds.push(pid);
    c.ent(pid, 'product', pick(c.r, PRODUCT_NAMES), randInt(c.r, 52, 78), {
      meta: { price: randInt(c.r, 499, 14999), returnRate: `${randInt(c.r, 34, 61)}%` }
    });
    c.link(cfg.sellerId, pid, 'SOLD', true);
  }

  for (let i = 0; i < cfg.orderCount; i++) {
    const oid = `O-${900000 + i + (cfg.customerPrefix % 13) * 100}`;
    const cust = custIds[i % custIds.length];
    c.ent(oid, 'order', oid, clamp(cfg.customerRisks[i % custIds.length] ?? 60, 45, 92), {
      createdAt: isoHoursAgo(randInt(c.r, 2, 480)),
      meta: { amount: randInt(c.r, 1299, 18999), status: chance(c.r, cfg.returnRate) ? 'RETURNED' : 'DELIVERED' }
    });
    c.link(cust, oid, 'PURCHASED', false);
    c.link(oid, cfg.sellerId, 'SOLD', true);
    c.link(cfg.dpPrimary, oid, 'DELIVERED', true);
    if (chance(c.r, cfg.returnRate)) c.link(cust, oid, 'RETURNED', true, { window: `${randInt(c.r, 1, 4)} days after delivery` });
    if (i < custIds.length * cfg.reviewRate) {
      c.link(cust, cfg.sellerId, 'REVIEWED', true, { rating: pick(c.r, [5, 5, 5, 4]), text: 'Excellent product, fast delivery!' });
    }
  }

  for (let i = 0; i < custIds.length; i++) {
    if (i > 0 && chance(c.r, 0.25)) {
      c.link(`C-${cfg.customerPrefix + i}`, cfg.sellerId, 'REFERRED', true, { referredDaysAgo: randInt(c.r, 5, 60) });
    }
  }
  c.tagCase(ids, cfg.caseId);
  return ids;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function buildNormalNetwork(c: Ctx): void {
  const sellers = ['S-1001', 'S-1004', 'S-1009'];
  sellers.forEach((sid, idx) => {
    c.ent(sid, 'seller', `Seller ${sid}`, randInt(c.r, 8, 24), {
      city: pick(c.r, ['Hyderabad', 'Chennai', 'Pune']),
      meta: { category: pick(c.r, SELLER_CATEGORIES), gstin: 'DEMO-VERIFIED', tenureDays: randInt(c.r, 400, 1400), rating: '4.' + randInt(c.r, 2, 7) }
    });
    const dp = ['DP-201', 'DP-210', 'DP-230'][idx];
    c.link(dp, sid, 'DELIVERED', false, { shipments: randInt(c.r, 800, 2400) });
    for (let p = 0; p < 3; p++) {
      const pid = `P-${600 + idx * 10 + p}`;
      c.ent(pid, 'product', pick(c.r, PRODUCT_NAMES), randInt(c.r, 3, 18), { meta: { price: randInt(c.r, 299, 4999) } });
      c.link(sid, pid, 'SOLD', false);
    }
  });

  for (let i = 1; i <= 12; i++) {
    const cid = `C-${2000 + i}`;
    c.ent(cid, 'customer', `${PERSON_NAMES[(i * 3) % PERSON_NAMES.length]} (${cid})`, randInt(c.r, 6, 26), {
      city: pick(c.r, CITIES),
      meta: { joinedDaysAgo: randInt(c.r, 200, 900), orders: randInt(c.r, 4, 31), returnsShare: `${randInt(c.r, 2, 14)}%` }
    });
    c.link(cid, sellers[i % 3], 'PURCHASED', false, { orders: randInt(c.r, 1, 6) });
    if (chance(c.r, 0.5)) {
      const dev = `DEV-${100 + (i % 5)}`;
      if (!c.s.entities.has(dev)) c.ent(dev, 'device', dev, randInt(c.r, 4, 15), { meta: { note: 'household device' } });
      c.link(cid, dev, 'SHARED_DEVICE', false);
    }
    if (chance(c.r, 0.4)) {
      const addr = `A-${100 + (i % 4)}`;
      if (!c.s.entities.has(addr)) c.ent(addr, 'address', `${addr} · ${pick(c.r, AREAS)}, ${pick(c.r, CITIES)}`, randInt(c.r, 3, 14), {});
      c.link(cid, addr, 'SHARED_ADDRESS', false);
    }
  }

  for (let i = 13; i <= 44; i++) {
    const cid = `C-${2000 + i}`;
    const risk = i >= 38 ? randInt(c.r, 42, 58) : randInt(c.r, 8, 36);
    c.ent(cid, 'customer', `${PERSON_NAMES[(i * 7) % PERSON_NAMES.length]} (${cid})`, risk, {
      city: pick(c.r, CITIES),
      meta: { joinedDaysAgo: randInt(c.r, 60, 700), orders: randInt(c.r, 1, 22), returnsShare: `${randInt(c.r, 3, 22)}%` }
    });
    const sid = pick(c.r, ['S-1012', 'S-1017', 'S-1021', 'S-1024', 'S-1031', 'S-1036', 'S-1047', 'S-1051', 'S-1058']);
    if (!c.s.entities.has(sid)) {
      c.ent(sid, 'seller', `Seller ${sid}`, randInt(c.r, 9, 30), {
        city: pick(c.r, CITIES),
        meta: { category: pick(c.r, SELLER_CATEGORIES), gstin: 'DEMO-VERIFIED', tenureDays: randInt(c.r, 300, 1500) }
      });
    }
    c.link(cid, sid, 'PURCHASED', false, { orders: randInt(c.r, 1, 8) });
    if (risk > 40 && chance(c.r, 0.6)) {
      const ip = `IP-${250 + (i % 4)}`;
      if (!c.s.entities.has(ip)) c.ent(ip, 'ip', ip, randInt(c.r, 20, 34), {});
      c.link(cid, ip, 'SHARED_IP', false);
    }
  }

  const dps = ['DP-201', 'DP-204', 'DP-207', 'DP-210', 'DP-213', 'DP-216', 'DP-221', 'DP-224', 'DP-227', 'DP-230'];
  dps.forEach((dp, i) => {
    if (!c.s.entities.has(dp)) {
      c.ent(dp, 'delivery_partner', `Delivery ${dp}`, i === 1 ? 71 : randInt(c.r, 6, 28), {
        city: pick(c.r, CITIES),
        meta: { deliveries30d: randInt(c.r, 300, 900), failedPickups: randInt(c.r, 2, 18), tenureMonths: randInt(c.r, 6, 48) }
      });
    }
  });
}

export function buildSeed(): StoreState {
  const s: StoreState = {
    entities: new Map(),
    edges: [],
    cases: [],
    reviews: [],
    appeals: [],
    audit: [],
    notifications: [],
    trend: [],
    seq: {
      edge: 0, audit: 0, notification: 0, review: 0, appeal: 0, case: 0, customer: 2044,
      seller: 1115, delivery: 230, device: 112, ip: 258, address: 108, payment: 356, order: 900099, product: 649
    },
    validatedPrecision: 0.934,
    requiredPrecision: 0.95,
    precisionOverride: null,
    evaluation: { tp: 253, fp: 18, fn: 32, tn: 455 }
  };

  const r = mulberry32(20260214);
  const c = makeCtx(s, r);

  buildNormalNetwork(c);

  const flagshipEntities = buildRing(c, {
    caseId: 'TG-2026-00421',
    title: 'Coordinated Return & Rating Fraud Network',
    networkName: 'Ring S-1042 · Vijayawada cluster',
    sellerId: 'S-1042',
    customerPrefix: 1001,
    customerCount: 18,
    dpPrimary: 'DP-221',
    dpSecondary: 'DP-204',
    addresses: [
      { id: 'A-88', members: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], risk: 82, area: 'Benz Circle', city: 'Vijayawada' },
      { id: 'A-91', members: [11, 12, 13, 14, 15], risk: 68, area: 'Gunadala', city: 'Vijayawada' },
      { id: 'A-95', members: [16, 17, 18], risk: 46, area: 'Kukatpally', city: 'Hyderabad' }
    ],
    devices: [
      { id: 'DEV-72', members: [1, 2, 3, 4, 5, 6, 7], risk: 85 },
      { id: 'DEV-73', members: [8, 9, 10, 11], risk: 74 },
      { id: 'DEV-77', members: [12, 13, 14], risk: 61 }
    ],
    ips: [
      { id: 'IP-221', members: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], risk: 87 },
      { id: 'IP-228', members: [13, 14, 15, 16, 17, 18], risk: 63 }
    ],
    payments: [
      { id: 'PAY-310', members: [1, 2, 3, 4, 5], risk: 79 },
      { id: 'PAY-311', members: [6, 7, 8, 9], risk: 66 }
    ],
    customerRisks: [91, 88, 86, 84, 83, 81, 79, 77, 76, 74, 72, 69, 67, 64, 62, 58, 55, 53],
    returnRate: 0.58,
    reviewRate: 0.8,
    orderCount: 26,
    productCount: 8
  });

  const ratingRingEntities = buildRatingRing(c);

  const deliveryNetEntities = buildDeliveryNetwork(c);

  const deviceRingEntities = buildDeviceRing(c);

  buildRefundVelocityCase(c);
  buildPaymentMuleCase(c);
  buildSerialRefunderCase(c);
  buildAddressReuseCase(c);
  buildReviewBurstCase(c);
  buildSellerLoginAnomalyCase(c);

  const flagshipSignals: SignalFinding[] = [
    { category: 'network', title: '18 customers connected to the same seller', detail: 'Dense purchase community around S-1042 with community density 0.62 versus platform baseline of 0.04.', contribution: 24 },
    { category: 'identity', title: '7 accounts share device fingerprints', detail: 'DEV-72 links 7 accounts; DEV-73 and DEV-77 extend linkage to 14 of 18 accounts. IP-221 covers 12 accounts.', contribution: 17 },
    { category: 'transaction', title: '41 returns within unusually short windows', detail: 'Return rate 58% vs category baseline 9%. Median return-to-delivery window is 1.2 days.', contribution: 19 },
    { category: 'rating', title: 'Review activity concentrated around linked accounts', detail: '61 of 74 recent reviews originate from graph-linked accounts with near-identical text templates.', contribution: 12 },
    { category: 'delivery', title: 'Same delivery partner associated with abnormal delivery/return sequence', detail: 'DP-221 handled 65% of ring shipments with repeated pickup at shared address A-88 and 27 failed pickups.', contribution: 11 },
    { category: 'velocity', title: 'Multiple transactions occurred within a coordinated time window', detail: '14 orders placed across 6 accounts within a single 90-minute burst, repeating weekly.', contribution: 8 }
  ];

  const flagshipExplanation =
    'This case was flagged because 23 entities form a tightly connected network with repeated shared addresses, devices and delivery relationships. The network also shows unusually high return activity and concentrated seller ratings. Each transaction alone looks moderately risky, but these relationships are unlikely to occur independently and together indicate coordinated abuse rather than organic behaviour.';

  const flagshipCheck: BusinessGoalCheck[] = [
    { label: 'Fraud risk materially reduced', ok: true, detail: 'Estimated exposure ₹8.7L contained by proposed intervention.' },
    { label: 'Hard-action threshold respected', ok: true, detail: 'Validated precision 93.4% < 95% → automatic hard suspension blocked.' },
    { label: 'Human review available', ok: true, detail: 'Case routed to investigator queue with SLA.' },
    { label: 'Appeal available', ok: true, detail: 'Income-affecting actions are appealable and time-bound.' },
    { label: 'Fairness check passed', ok: true, detail: 'No prohibited cohort disparity for affected cohorts.' },
    { label: 'Audit event generated', ok: true, detail: 'All decision steps recorded in append-only audit log.' }
  ];

  const flagshipTimeline: TimelineEvent[] = [
    { time: isoMinutesAgo(64), label: 'Graph anomaly detected', detail: 'Nightly community scan isolated dense subgraph around S-1042.', kind: 'detection' },
    { time: isoMinutesAgo(63), label: 'Customer cluster identified', detail: '18 accounts clustered with shared infrastructure.', kind: 'analysis' },
    { time: isoMinutesAgo(62), label: 'Seller relationship discovered', detail: 'All cluster purchases route to seller S-1042.', kind: 'analysis' },
    { time: isoMinutesAgo(61), label: 'Delivery partner linkage identified', detail: 'DP-221 appears in 65% of suspicious chains.', kind: 'analysis' },
    { time: isoMinutesAgo(60), label: 'Risk score calculated', detail: 'Weighted signal sum → risk 96 / 100 (CRITICAL).', kind: 'analysis' },
    { time: isoMinutesAgo(59), label: 'Hard action blocked by policy', detail: 'Precision guardrail: 93.4% < 95% required.', kind: 'policy' },
    { time: isoMinutesAgo(58), label: 'Case routed to human investigator', detail: 'Assigned to review queue with 6-hour SLA.', kind: 'review' }
  ];

  pushCase(s, {
    id: 'TG-2026-00421',
    title: 'Coordinated Return & Rating Fraud Network',
    networkName: 'Ring S-1042 · Vijayawada cluster',
    severity: riskLevel(96),
    status: 'UNDER_REVIEW',
    risk: 96,
    confidence: 97.8,
    exposure: 870000,
    actorsCount: 23,
    transactions: 148,
    detectedAt: isoMinutesAgo(64),
    entityIds: flagshipEntities,
    signals: flagshipSignals,
    plainExplanation: flagshipExplanation,
    confidenceBreakdown: [
      { label: 'Graph evidence', value: 98 },
      { label: 'Transaction signals', value: 95 },
      { label: 'Identity signals', value: 92 },
      { label: 'Delivery signals', value: 89 }
    ],
    recommendedAction: {
      actionId: 'TEMPORARY_HOLD',
      actionLabel: 'Temporary Payout Hold',
      level: 2,
      reason: 'High fraud confidence but hard-action threshold not satisfied.',
      duration: '24 hours',
      incomeAffecting: true,
      appealable: true,
      timeBound: true,
      humanReviewRequired: true
    },
    timeline: flagshipTimeline,
    businessGoalCheck: flagshipCheck
  });

  pushCase(s, simpleCase(s, {
    id: 'TG-2026-00418',
    title: 'Fake Delivery Network',
    networkName: 'Delivery ring DP-207 · Chennai corridor',
    status: 'ESCALATED',
    risk: 89,
    confidence: 94.1,
    exposure: 310000,
    actorsCount: 15,
    transactions: 67,
    detectedMinsAgo: 310,
    entityIds: deliveryNetEntities,
    explanation: 'Delivery partner DP-207 repeatedly marks high-value orders as delivered that are later returned to linked addresses. Combined with two seller accounts sharing pickup infrastructure, this indicates a fake-delivery loop.',
    signals: [
      { category: 'delivery', title: '23 marked-delivered-then-returned sequences', detail: 'Same-day reversal pattern across 23 shipments handled by DP-207.', contribution: 26 },
      { category: 'network', title: 'Two sellers share DP-207 and pickup infrastructure', detail: 'S-1077 and a linked account concentrate on one delivery partner.', contribution: 22 },
      { category: 'identity', title: 'Pickup point shared across seller accounts', detail: 'Common pickup address links both sellers.', contribution: 15 },
      { category: 'velocity', title: 'Shipments clustered in evening windows', detail: '78% of anomalous shipments booked in two daily windows.', contribution: 9 }
    ],
    action: { actionId: 'HARD_SUSPENSION', actionLabel: 'Suspension Request → Human Review', level: 4, reason: 'Hard threshold not met; escalated for investigator decision.', duration: 'Until review', income: true }
  }));

  pushCase(s, simpleCase(s, {
    id: 'TG-2026-00414',
    title: 'Seller Rating Manipulation Ring',
    networkName: 'Review ring S-1088 · Bengaluru',
    status: 'ACTION_TAKEN',
    risk: 84,
    confidence: 92.6,
    exposure: 180000,
    actorsCount: 13,
    transactions: 54,
    detectedMinsAgo: 1420,
    entityIds: ratingRingEntities,
    explanation: 'Nine accounts with overlapping devices posted 38 five-star reviews for S-1088 within 12 days. Review velocity is disconnected from sales velocity, indicating coordinated rating inflation.',
    signals: [
      { category: 'rating', title: '38 reviews from 9 graph-linked accounts', detail: 'Review text similarity cluster > 0.9 across 31 reviews.', contribution: 28 },
      { category: 'identity', title: 'Reviewer accounts share 2 devices and 1 IP', detail: 'DEV-141 and DEV-142 cover all reviewer accounts.', contribution: 18 },
      { category: 'transaction', title: 'Low-value orders preceding each review batch', detail: 'Minimum-qualifying order values observed before every review burst.', contribution: 14 }
    ],
    action: { actionId: 'RESTRICTED_ACTIVITY', actionLabel: 'Restricted Activity (catalog hold)', level: 3, reason: 'Reputation manipulation with strong identity linkage.', duration: '7 days', income: true }
  }));

  pushCase(s, simpleCase(s, {
    id: 'TG-2026-00407',
    title: 'Payment Mule Cluster',
    networkName: 'Payment ring PAY-341 · Hyderabad',
    status: 'TRIAGE',
    risk: 76,
    confidence: 88.3,
    exposure: 260000,
    actorsCount: 11,
    transactions: 43,
    detectedMinsAgo: 2680,
    entityIds: buildPaymentMuleExtra(c),
    explanation: 'Six customer accounts alternate purchases across two payment instruments and route refunds to one bank identifier, a classic payment-mule topology.',
    signals: [
      { category: 'identity', title: '6 accounts share 2 payment instruments', detail: 'PAY-341/PAY-342 used interchangeably within minutes.', contribution: 24 },
      { category: 'velocity', title: 'Rapid alternation between instruments', detail: 'Median gap between instrument switch: 4 minutes.', contribution: 16 },
      { category: 'network', title: 'Accounts spread across 3 sellers to avoid rules', detail: 'Deliberate seller diversification pattern.', contribution: 13 }
    ],
    action: { actionId: 'TEMPORARY_HOLD', actionLabel: 'Temporary Benefit Hold', level: 2, reason: 'Payment mule indicators under validation.', duration: '24 hours', income: true }
  }));

  pushCase(s, simpleCase(s, {
    id: 'TG-2026-00405',
    title: 'Linked Seller Login Anomaly',
    networkName: 'Session cluster · Delhi NCR',
    status: 'NEW',
    risk: 77,
    confidence: 86.9,
    exposure: 145000,
    actorsCount: 9,
    transactions: 31,
    detectedMinsAgo: 190,
    entityIds: buildLoginAnomalyExtra(c),
    explanation: 'Four nominally independent seller accounts are operated from the same device/IP pair during off-hours, suggesting coordinated control.',
    signals: [
      { category: 'identity', title: '4 seller accounts share one device fingerprint', detail: 'Identical browser canvas signature across sessions.', contribution: 27 },
      { category: 'velocity', title: 'Logins within minutes of each other nightly', detail: 'Consistent 02:00–03:00 IST login bursts.', contribution: 12 }
    ],
    action: { actionId: 'FRICTION', actionLabel: 'Step-up Verification', level: 1, reason: 'Identity linkage under investigation.', duration: 'Until verified', income: false }
  }));

  pushCase(s, simpleCase(s, {
    id: 'TG-2026-00402',
    title: 'Serial Refund Requester',
    networkName: 'Single actor · multi-seller',
    status: 'UNDER_REVIEW',
    risk: 75,
    confidence: 84.7,
    exposure: 96000,
    actorsCount: 6,
    transactions: 29,
    detectedMinsAgo: 3900,
    entityIds: buildSerialRefunderExtra(c),
    explanation: 'One customer account exhibits an ordered-refund-ordered loop across four unrelated sellers with consistent damage claims unverifiable in delivery scans.',
    signals: [
      { category: 'transaction', title: '11 refund loops across 4 sellers', detail: 'Order → claim → refund cycle repeats with median gap 3 days.', contribution: 29 },
      { category: 'delivery', title: 'Claims contradict carrier scan events', detail: 'Carrier confirms delivery condition normal in 9 of 11 claims.', contribution: 14 }
    ],
    action: { actionId: 'TEMPORARY_HOLD', actionLabel: 'Refund Channel Hold', level: 2, reason: 'Refund abuse pattern pending validation.', duration: '48 hours', income: true }
  }));

  pushCase(s, simpleCase(s, {
    id: 'TG-2026-00395',
    title: 'Shared Device Account Ring',
    networkName: 'Device ring DEV-85 · Multi-city',
    status: 'ACTION_TAKEN',
    risk: 78,
    confidence: 90.2,
    exposure: 160000,
    actorsCount: 14,
    transactions: 52,
    detectedMinsAgo: 5200,
    entityIds: deviceRingEntities,
    explanation: 'Eleven accounts operate from a single device and IP with rotating delivery addresses, placing high-value COD orders that are frequently refused at the door.',
    signals: [
      { category: 'identity', title: '11 accounts share DEV-85 / IP-239', detail: 'Accounts created within a 9-day span.', contribution: 26 },
      { category: 'transaction', title: 'COD refusal rate 64% vs baseline 4%', detail: 'High-value electronics targeted.', contribution: 21 }
    ],
    action: { actionId: 'RESTRICTED_ACTIVITY', actionLabel: 'COD Disabled for Linked Accounts', level: 3, reason: 'Confirmed shared-infrastructure abuse.', duration: '14 days', income: false }
  }));

  pushCase(s, simpleCase(s, {
    id: 'TG-2026-00388',
    title: 'Refund Velocity Chain',
    networkName: 'Chain S-1103 · Coimbatore',
    status: 'TRIAGE',
    risk: 66,
    confidence: 79.4,
    exposure: 90000,
    actorsCount: 7,
    transactions: 24,
    detectedMinsAgo: 6100,
    entityIds: buildRefundVelocityExtra(c),
    explanation: 'Five accounts purchased from S-1103 in rapid succession and returned 70% of items, with refunds issued before carrier reconciliation.',
    signals: [
      { category: 'transaction', title: '70% return rate across 20 orders', detail: 'Category baseline is 8%.', contribution: 22 },
      { category: 'velocity', title: 'Orders placed in three tight bursts', detail: 'Burst windows under 40 minutes each.', contribution: 12 }
    ],
    action: { actionId: 'MONITOR', actionLabel: 'Monitor + Evidence Build', level: 0, reason: 'Confidence below intervention threshold.', duration: '—', income: false }
  }));

  pushCase(s, simpleCase(s, {
    id: 'TG-2026-00376',
    title: 'Address Reuse Anomaly',
    networkName: 'Address overlap · Guntur',
    status: 'NEW',
    risk: 54,
    confidence: 71.2,
    exposure: 38000,
    actorsCount: 8,
    transactions: 17,
    detectedMinsAgo: 7500,
    entityIds: buildAddressReuseExtra(c),
    explanation: 'Two residential addresses receive disproportionate volumes across three unrelated sellers, including several newly-created accounts.',
    signals: [
      { category: 'network', title: '2 addresses link 6 accounts across 3 sellers', detail: 'Overlap unlikely under household assumption.', contribution: 18 },
      { category: 'identity', title: 'New-account creation spike at same address', detail: '4 accounts created within 12 days.', contribution: 10 }
    ],
    action: { actionId: 'FRICTION', actionLabel: 'Address Confirmation Step-up', level: 1, reason: 'Low-severity anomaly, cheap friction first.', duration: 'Until confirmed', income: false }
  }));

  pushCase(s, simpleCase(s, {
    id: 'TG-2026-00369',
    title: 'New Seller Review Burst',
    networkName: 'New seller S-1115 · Madurai',
    status: 'RESOLVED',
    risk: 47,
    confidence: 68.5,
    exposure: 12000,
    actorsCount: 7,
    transactions: 19,
    detectedMinsAgo: 9800,
    entityIds: buildReviewBurstExtra(c),
    explanation: 'A newly onboarded seller accumulated 22 reviews in its first week from first-time reviewers. Investigation found a genuine local community group; no action beyond monitoring.',
    signals: [
      { category: 'rating', title: '22 reviews in first 7 days', detail: 'Velocity outlier for new sellers.', contribution: 14 },
      { category: 'network', title: 'No identity overlap between reviewers', detail: 'Devices, IPs and payments fully disjoint.', contribution: -8 }
    ],
    action: { actionId: 'MONITOR', actionLabel: 'Closed — No Action', level: 0, reason: 'Legitimate organic growth confirmed.', duration: '—', income: false }
  }));

  pushCase(s, closedCase(s, {
    id: 'TG-2026-00341',
    title: 'COD Refund Loop',
    risk: 71,
    confidence: 91.0,
    exposure: 210000,
    resolvedNote: 'Investigator approved soft action: refund channel hold + step-up verification. Loss averted.',
    detectedDaysAgo: 2
  }));

  pushCase(s, closedCase(s, {
    id: 'TG-2026-00328',
    title: 'Promo Abuse Cluster',
    risk: 44,
    confidence: 61.0,
    exposure: 27000,
    resolvedNote: 'Downgraded to friction after investigator modification — potential false positive avoided.',
    detectedDaysAgo: 3
  }));

  pushCase(s, closedCase(s, {
    id: 'TG-2026-00312',
    title: 'Counterfeit Report Spike',
    risk: 38,
    confidence: 57.0,
    exposure: 15000,
    resolvedNote: 'Cleared — reports traced to a competitor review-bombing attempt.',
    detectedDaysAgo: 5
  }));

  seedTrend(s);
  seedAudit(s);
  seedNotifications(s);
  seedReviews(s);
  seedAppeals(s);

  return s;
}

function buildRatingRing(c: Ctx): string[] {
  const ids: string[] = ['S-1088'];
  c.ent('S-1088', 'seller', 'Seller S-1088', 84, {
    city: 'Bengaluru',
    meta: { category: 'Beauty & Personal Care', gstin: 'DEMO-VERIFIED', tenureDays: 95, rating: '4.9' }
  });
  for (let i = 1; i <= 9; i++) {
    const cid = `C-${1200 + i}`;
    ids.push(cid);
    c.ent(cid, 'customer', `${PERSON_NAMES[(i * 5) % PERSON_NAMES.length]} (${cid})`, 62 + ((i * 3) % 20), {
      city: 'Bengaluru',
      meta: { joinedDaysAgo: randInt(c.r, 12, 40), orders: randInt(c.r, 1, 3), reviewsPosted: randInt(c.r, 4, 9) }
    });
    c.link(cid, 'S-1088', 'PURCHASED', true, { gmv: randInt(c.r, 299, 999) });
    c.link(cid, 'S-1088', 'REVIEWED', true, { rating: 5 });
  }
  for (const dev of ['DEV-141', 'DEV-142']) {
    c.ent(dev, 'device', dev, 76, {});
    ids.push(dev);
  }
  for (let i = 1; i <= 9; i++) {
    c.link(`C-${1200 + i}`, i <= 5 ? 'DEV-141' : 'DEV-142', 'SHARED_DEVICE', true);
    c.link(`C-${1200 + i}`, 'IP-241', 'SHARED_IP', true);
  }
  c.ent('IP-241', 'ip', 'IP-241', 74, {});
  ids.push('IP-241');
  c.tagCase(ids, 'TG-2026-00414');
  return ids;
}

function buildDeliveryNetwork(c: Ctx): string[] {
  const ids: string[] = ['DP-207', 'S-1077', 'S-1092'];
  c.ent('DP-207', 'delivery_partner', 'Delivery DP-207', 89, {
    city: 'Chennai',
    meta: { deliveries30d: 356, failedPickups: 41, tenureMonths: 5 }
  });
  c.ent('S-1077', 'seller', 'Seller S-1077', 81, { city: 'Chennai', meta: { category: 'Mobile Accessories', gstin: 'DEMO-PENDING', tenureDays: 70 } });
  c.ent('S-1092', 'seller', 'Seller S-1092', 74, { city: 'Chennai', meta: { category: 'Electronics Accessories', gstin: 'DEMO-PENDING', tenureDays: 55 } });
  c.link('DP-207', 'S-1077', 'DELIVERED', true, { shipments: 44 });
  c.link('DP-207', 'S-1092', 'DELIVERED', true, { shipments: 23 });
  for (let i = 1; i <= 7; i++) {
    const cid = `C-${1300 + i}`;
    ids.push(cid);
    c.ent(cid, 'customer', `${PERSON_NAMES[(i * 11) % PERSON_NAMES.length]} (${cid})`, 58 + ((i * 5) % 24), {
      city: 'Chennai',
      meta: { joinedDaysAgo: randInt(c.r, 15, 90), orders: randInt(c.r, 4, 11) }
    });
    const sid = i % 2 === 0 ? 'S-1077' : 'S-1092';
    c.link(cid, sid, 'PURCHASED', true, { gmv: randInt(c.r, 9000, 42000) });
    c.link(cid, 'A-102', 'SHARED_ADDRESS', true);
  }
  c.ent('A-102', 'address', 'A-102 · Porur, Chennai', 80, { city: 'Chennai' });
  ids.push('A-102');
  c.ent('DEV-144', 'device', 'DEV-144', 69, {});
  ids.push('DEV-144');
  for (let i = 1; i <= 7; i += 2) c.link(`C-${1300 + i}`, 'DEV-144', 'SHARED_DEVICE', true);
  c.tagCase(ids, 'TG-2026-00418');
  return ids;
}

function buildDeviceRing(c: Ctx): string[] {
  const ids: string[] = ['DEV-85', 'IP-239', 'PAY-330'];
  c.ent('DEV-85', 'device', 'DEV-85', 82, {});
  c.ent('IP-239', 'ip', 'IP-239', 78, {});
  c.ent('PAY-330', 'payment', 'PAY-330 ·•••4821', 75, {});
  const sellers = ['S-1031', 'S-1036', 'S-1058'];
  for (let i = 1; i <= 11; i++) {
    const cid = `C-${1400 + i}`;
    ids.push(cid);
    c.ent(cid, 'customer', `${PERSON_NAMES[(i * 13) % PERSON_NAMES.length]} (${cid})`, 55 + ((i * 4) % 22), {
      city: pick(c.r, ['Delhi', 'Gurugram', 'Noida']),
      meta: { joinedDaysAgo: randInt(c.r, 9, 40), codRefusals: randInt(c.r, 3, 9) }
    });
    c.link(cid, 'DEV-85', 'SHARED_DEVICE', true);
    c.link(cid, 'IP-239', 'SHARED_IP', true);
    if (i <= 6) c.link(cid, 'PAY-330', 'SHARED_PAYMENT', true);
    c.link(cid, sellers[i % 3], 'PURCHASED', true, { gmv: randInt(c.r, 15000, 68000), mode: 'COD' });
  }
  for (const sid of sellers) {
    ids.push(sid);
    if (!c.s.entities.has(sid)) {
      c.ent(sid, 'seller', `Seller ${sid}`, 33, { city: 'Delhi', meta: { category: 'Electronics Accessories', tenureDays: 620 } });
    }
  }
  c.tagCase(ids, 'TG-2026-00395');
  return ids;
}

function buildRefundVelocityCase(c: Ctx): void {
  c.ent('S-1103', 'seller', 'Seller S-1103', 72, { city: 'Coimbatore', meta: { category: 'Fashion Apparel', tenureDays: 130 } });
}
function buildRefundVelocityExtra(c: Ctx): string[] {
  const ids: string[] = ['S-1103'];
  for (let i = 1; i <= 5; i++) {
    const cid = `C-${1500 + i}`;
    ids.push(cid);
    c.ent(cid, 'customer', `${PERSON_NAMES[(i * 17) % PERSON_NAMES.length]} (${cid})`, 52 + i * 4, {
      city: 'Coimbatore',
      meta: { joinedDaysAgo: randInt(c.r, 20, 70), returnsShare: `${randInt(c.r, 55, 82)}%` }
    });
    c.link(cid, 'S-1103', 'PURCHASED', true, { gmv: randInt(c.r, 2000, 14000) });
    c.link(cid, 'S-1103', 'RETURNED', true, { share: `${randInt(c.r, 55, 82)}%` });
  }
  c.tagCase(ids, 'TG-2026-00388');
  return ids;
}

function buildPaymentMuleCase(c: Ctx): void {}
function buildPaymentMuleExtra(c: Ctx): string[] {
  const ids: string[] = ['PAY-341', 'PAY-342', 'IP-245'];
  c.ent('PAY-341', 'payment', 'PAY-341 ·•••7712', 81, {});
  c.ent('PAY-342', 'payment', 'PAY-342 ·•••3390', 77, {});
  c.ent('IP-245', 'ip', 'IP-245', 66, {});
  for (let i = 1; i <= 6; i++) {
    const cid = `C-${1600 + i}`;
    ids.push(cid);
    c.ent(cid, 'customer', `${PERSON_NAMES[(i * 19) % PERSON_NAMES.length]} (${cid})`, 60 + ((i * 6) % 18), {
      city: 'Hyderabad',
      meta: { joinedDaysAgo: randInt(c.r, 8, 50) }
    });
    c.link(cid, 'PAY-341', 'SHARED_PAYMENT', true);
    if (i % 2 === 0) c.link(cid, 'PAY-342', 'SHARED_PAYMENT', true);
    c.link(cid, 'IP-245', 'SHARED_IP', true);
    c.link(cid, pick(c.r, ['S-1063', 'S-1069', 'S-1074']), 'PURCHASED', true, { gmv: randInt(c.r, 12000, 55000) });
  }
  c.tagCase(ids, 'TG-2026-00407');
  return ids;
}

function buildSerialRefunderCase(c: Ctx): void {}
function buildSerialRefunderExtra(c: Ctx): string[] {
  const ids: string[] = ['C-1701'];
  c.ent('C-1701', 'customer', 'Deepa Raman (C-1701)', 75, {
    city: 'Kolkata',
    meta: { joinedDaysAgo: 210, orders: 29, refunds: 11, claimsDisputed: 9 }
  });
  for (const sid of ['S-1012', 'S-1017', 'S-1021', 'S-1024']) {
    ids.push(sid);
    if (!c.s.entities.has(sid)) {
      c.ent(sid, 'seller', `Seller ${sid}`, randInt(c.r, 10, 30), { city: pick(c.r, CITIES), meta: { category: pick(c.r, SELLER_CATEGORIES), tenureDays: 900 } });
    }
    c.link('C-1701', sid, 'PURCHASED', true, { claims: randInt(c.r, 2, 4) });
    c.link('C-1701', sid, 'RETURNED', true, { claims: 'damage reported' });
  }
  c.tagCase(ids, 'TG-2026-00402');
  return ids;
}

function buildAddressReuseCase(c: Ctx): void {}
function buildAddressReuseExtra(c: Ctx): string[] {
  const ids: string[] = ['A-104', 'A-105'];
  c.ent('A-104', 'address', 'A-104 · Gunadala, Vijayawada', 61, { city: 'Vijayawada' });
  c.ent('A-105', 'address', 'A-105 · Autonagar, Vijayawada', 57, { city: 'Vijayawada' });
  for (let i = 1; i <= 6; i++) {
    const cid = `C-${1800 + i}`;
    ids.push(cid);
    c.ent(cid, 'customer', `${PERSON_NAMES[(i * 23) % PERSON_NAMES.length]} (${cid})`, 38 + i * 3, {
      city: 'Vijayawada',
      meta: { joinedDaysAgo: randInt(c.r, 4, 60) }
    });
    c.link(cid, i <= 3 ? 'A-104' : 'A-105', 'SHARED_ADDRESS', true);
    c.link(cid, pick(c.r, ['S-1097', 'S-1110']), 'PURCHASED', false);
  }
  for (const sid of ['S-1097', 'S-1110']) {
    ids.push(sid);
    if (!c.s.entities.has(sid)) c.ent(sid, 'seller', `Seller ${sid}`, 21, { city: 'Vijayawada', meta: { category: 'Home & Kitchen', tenureDays: 700 } });
  }
  c.tagCase(ids, 'TG-2026-00376');
  return ids;
}

function buildReviewBurstCase(c: Ctx): void {}
function buildReviewBurstExtra(c: Ctx): string[] {
  const ids: string[] = ['S-1115'];
  c.ent('S-1115', 'seller', 'Seller S-1115', 47, { city: 'Madurai', meta: { category: 'Books & Stationery', tenureDays: 12, newSeller: 1 } });
  for (let i = 1; i <= 5; i++) {
    const cid = `C-${1850 + i}`;
    ids.push(cid);
    c.ent(cid, 'customer', `${PERSON_NAMES[(i * 29) % PERSON_NAMES.length]} (${cid})`, randInt(c.r, 8, 22), { city: 'Madurai', meta: { joinedDaysAgo: randInt(c.r, 100, 500) } });
    c.link(cid, 'S-1115', 'PURCHASED', false);
    c.link(cid, 'S-1115', 'REVIEWED', false, { rating: pick(c.r, [4, 5]) });
  }
  c.tagCase(ids, 'TG-2026-00369');
  return ids;
}

function buildSellerLoginAnomalyCase(c: Ctx): void {}
function buildLoginAnomalyExtra(c: Ctx): string[] {
  const ids: string[] = ['DEV-147', 'IP-248'];
  c.ent('DEV-147', 'device', 'DEV-147', 79, {});
  c.ent('IP-248', 'ip', 'IP-248', 74, {});
  for (let i = 1; i <= 4; i++) {
    const sid = `S-190${i}`;
    ids.push(sid);
    c.ent(sid, 'seller', `Seller ${sid}`, 58 + i * 5, { city: 'Delhi', meta: { category: pick(c.r, SELLER_CATEGORIES), tenureDays: randInt(c.r, 80, 400) } });
    c.link(sid, 'DEV-147', 'SHARED_DEVICE', true);
    c.link(sid, 'IP-248', 'SHARED_IP', true);
  }
  c.tagCase(ids, 'TG-2026-00405');
  return ids;
}

interface SimpleCaseCfg {
  id: string;
  title: string;
  networkName: string;
  status: CaseRecord['status'];
  risk: number;
  confidence: number;
  exposure: number;
  actorsCount: number;
  transactions: number;
  detectedMinsAgo: number;
  entityIds: string[];
  explanation: string;
  signals: SignalFinding[];
  action: { actionId: RecommendedAction['actionId']; actionLabel: string; level: number; reason: string; duration: string; income: boolean };
}

function simpleCase(_s: StoreState, cfg: SimpleCaseCfg) {
  return {
    id: cfg.id,
    title: cfg.title,
    networkName: cfg.networkName,
    severity: riskLevel(cfg.risk),
    status: cfg.status,
    risk: cfg.risk,
    confidence: cfg.confidence,
    exposure: cfg.exposure,
    actorsCount: cfg.actorsCount,
    transactions: cfg.transactions,
    detectedAt: isoMinutesAgo(cfg.detectedMinsAgo),
    entityIds: cfg.entityIds,
    signals: cfg.signals,
    plainExplanation: cfg.explanation,
    confidenceBreakdown: [
      { label: 'Graph evidence', value: clamp(cfg.confidence + 2, 0, 99) },
      { label: 'Transaction signals', value: clamp(cfg.confidence - 4, 0, 99) },
      { label: 'Identity signals', value: clamp(cfg.confidence - 7, 0, 99) },
      { label: 'Delivery signals', value: clamp(cfg.confidence - 11, 0, 99) }
    ],
    recommendedAction: {
      actionId: cfg.action.actionId,
      actionLabel: cfg.action.actionLabel,
      level: cfg.action.level,
      reason: cfg.action.reason,
      duration: cfg.action.duration,
      incomeAffecting: cfg.action.income,
      appealable: true,
      timeBound: true,
      humanReviewRequired: cfg.action.income
    },
    timeline: [
      { time: isoMinutesAgo(cfg.detectedMinsAgo), label: 'Graph anomaly detected', detail: cfg.networkName, kind: 'detection' as const },
      { time: isoMinutesAgo(cfg.detectedMinsAgo - 1), label: 'Risk score calculated', detail: `Risk ${cfg.risk} / 100 (${riskLevel(cfg.risk)})`, kind: 'analysis' as const },
      ...(cfg.action.income
        ? [{ time: isoMinutesAgo(cfg.detectedMinsAgo - 2), label: 'Policy guardrail evaluated', detail: 'Income-affecting action requires human review path.', kind: 'policy' as const }]
        : []),
      { time: isoMinutesAgo(cfg.detectedMinsAgo - 3), label: cfg.status === 'RESOLVED' ? 'Case resolved' : 'Case opened in console', kind: 'review' as const }
    ],
    businessGoalCheck: standardGoalChecks()
  };
}

function closedCase(_s: StoreState, cfg: { id: string; title: string; risk: number; confidence: number; exposure: number; resolvedNote: string; detectedDaysAgo: number }) {
  return {
    id: cfg.id,
    title: cfg.title,
    networkName: 'Archived investigation',
    severity: riskLevel(cfg.risk),
    status: 'CLOSED' as const,
    risk: cfg.risk,
    confidence: cfg.confidence,
    exposure: cfg.exposure,
    actorsCount: randInt(mulberry32(cfg.id.length * 977), 5, 18),
    transactions: randInt(mulberry32(cfg.id.length * 131), 12, 60),
    detectedAt: isoDaysAgo(cfg.detectedDaysAgo),
    entityIds: [] as string[],
    signals: [
      { category: 'network' as const, title: 'Historical network signals', detail: 'Archived — see resolution note.', contribution: 0 }
    ],
    plainExplanation: cfg.resolvedNote,
    confidenceBreakdown: [{ label: 'Graph evidence', value: cfg.confidence }],
    recommendedAction: {
      actionId: 'MONITOR' as const,
      actionLabel: 'Closed',
      level: 0,
      reason: cfg.resolvedNote,
      duration: '—',
      incomeAffecting: false,
      appealable: false,
      timeBound: false,
      humanReviewRequired: false
    },
    timeline: [
      { time: isoDaysAgo(cfg.detectedDaysAgo), label: 'Case detected', kind: 'detection' as const },
      { time: isoDaysAgo(Math.max(0, cfg.detectedDaysAgo - 1)), label: 'Resolved', detail: cfg.resolvedNote, kind: 'action' as const }
    ],
    businessGoalCheck: standardGoalChecks()
  };
}

function standardGoalChecks(): BusinessGoalCheck[] {
  return [
    { label: 'Fraud risk materially reduced', ok: true, detail: 'Graduated intervention selected proportional to confidence.' },
    { label: 'Hard-action threshold respected', ok: true, detail: 'Guardrail enforced before recommendation.' },
    { label: 'Human review available', ok: true, detail: 'Escalation path present.' },
    { label: 'Appeal available', ok: true, detail: 'Appeal path attached where income-affecting.' },
    { label: 'Fairness check passed', ok: true, detail: 'No cohort disparity introduced.' },
    { label: 'Audit event generated', ok: true, detail: 'Decision recorded.' }
  ];
}

function pushCase(s: StoreState, rec: CaseRecord): void {
  s.cases.push(rec);
}

function seedTrend(s: StoreState): void {
  const r = mulberry32(7);
  for (let i = 29; i >= 0; i--) {
    const base = 8 + Math.floor(r() * 7);
    const spike = i <= 3 ? 10 + Math.floor(r() * 8) : i === 12 ? 5 : 0;
    const suspicious = base + spike;
    s.trend.push({
      day: `D-${i}`,
      suspicious,
      confirmed: Math.round(suspicious * (0.3 + r() * 0.15))
    });
  }
}

function auditEvent(s: StoreState, ts: string, actor: string, action: string, result: string, caseId?: string, reason?: string): void {
  s.seq.audit += 1;
  s.audit.push({ id: `AUD-${10000 + s.seq.audit}`, ts, actor, action, caseId, reason, result });
}

function seedAudit(s: StoreState): void {
  auditEvent(s, isoMinutesAgo(64), 'system:graph-scanner', 'CASE_CREATED', 'Case TG-2026-00421 created from community detection', 'TG-2026-00421');
  auditEvent(s, isoMinutesAgo(60), 'system:risk-engine', 'GRAPH_ANALYSIS_COMPLETED', 'Community density 0.62; 23 linked entities', 'TG-2026-00421');
  auditEvent(s, isoMinutesAgo(60), 'system:risk-engine', 'RISK_SCORE_UPDATED', 'Risk set to 96 (CRITICAL)', 'TG-2026-00421');
  auditEvent(s, isoMinutesAgo(59), 'system:policy-engine', 'HARD_ACTION_BLOCKED', 'Blocked', 'TG-2026-00421', 'Validated precision 93.4% < required 95%');
  auditEvent(s, isoMinutesAgo(58), 'system:orchestrator', 'HUMAN_REVIEW_REQUESTED', 'Routed to review queue RVW-3401', 'TG-2026-00421');
  auditEvent(s, isoMinutesAgo(41), 'investigator:you', 'CASE_VIEWED', 'Evidence opened', 'TG-2026-00421');
  auditEvent(s, isoHoursAgo(5), 'system:graph-scanner', 'CASE_CREATED', 'Case TG-2026-00418 created', 'TG-2026-00418');
  auditEvent(s, isoHoursAgo(4.8), 'system:policy-engine', 'HARD_ACTION_BLOCKED', 'Suspension request downgraded to review', 'TG-2026-00418', 'Precision below threshold');
  auditEvent(s, isoHoursAgo(26), 'investigator:K. Sharma', 'SOFT_ACTION_APPROVED', 'Temporary hold approved on TG-2026-00341', 'TG-2026-00341', 'High-confidence refund loop');
  auditEvent(s, isoHoursAgo(22), 'actor:C-1007', 'APPEAL_RECEIVED', 'Appeal APL-2026-018 submitted against payout hold', 'TG-2026-00421');
  auditEvent(s, isoHoursAgo(20), 'actor:S-1088', 'NOTIFICATION_SENT', 'Restricted-activity notice via EMAIL', 'TG-2026-00414');
  auditEvent(s, isoHoursAgo(18), 'system:fairness-monitor', 'FAIRNESS_ALERT', 'East-region delivery cohort action-rate ratio 1.48 exceeds tolerance');
  auditEvent(s, isoHoursAgo(9), 'system:simulation', 'SCENARIO_GENERATED', 'Baseline demo dataset loaded (seed 20260214)');
  auditEvent(s, isoHoursAgo(2), 'appeals-board:M. Iyer', 'APPEAL_REVERSED', 'APL-2026-014 reversed — false positive confirmed', 'TG-2026-00328', 'Delivery scans contradicted fraud signal');
  auditEvent(s, isoMinutesAgo(35), 'investigator:you', 'CASE_VIEWED', 'Command center reviewed', 'TG-2026-00418');
}

function notification(s: StoreState, minsAgo: number, channel: AppNotification['channel'], audience: string, title: string, body: string, kind: AppNotification['kind']): void {
  s.seq.notification += 1;
  s.notifications.push({
    id: `NTF-${5000 + s.seq.notification}`,
    ts: isoMinutesAgo(minsAgo),
    channel,
    audience,
    title,
    body,
    read: false,
    kind
  });
}

function seedNotifications(s: StoreState): void {
  notification(s, 58, 'IN_APP', 'trust-safety-team', 'Critical network flagged', 'TG-2026-00421 · Coordinated Return & Rating Fraud Network · Risk 96', 'alert');
  notification(s, 59, 'EMAIL', 'investigator-oncall', 'Hard suspension request auto-blocked', 'Precision guardrail blocked automated hard action on TG-2026-00421 and routed the case to human review.', 'remediation');
  notification(s, 22, 'IN_APP', 'trust-safety-team', 'New appeal received', 'C-1007 appealed the 24-hour payout hold on TG-2026-00421 (APL-2026-018).', 'appeal');
  notification(s, 20, 'EMAIL', 'seller:S-1042', 'Payout hold notice sent', '24-hour temporary payout hold notification dispatched to S-1042 with appeal instructions.', 'seller');
  notification(s, 18, 'WHATSAPP', 'ops-leads', 'Fairness monitor alert', 'East-region delivery cohort action-rate ratio 1.48 exceeds tolerance. Mitigation suggested.', 'alert');
}

function seedReviews(s: StoreState): void {
  s.reviews.push({
    id: 'RVW-3401',
    caseId: 'TG-2026-00421',
    requestedAction: 'Temporary Payout Hold (24h)',
    incomeImpact: 'HIGH',
    evidenceStrength: 92,
    riskScore: 96,
    confidence: 97.8,
    slaDeadline: isoInHours(6),
    status: 'PENDING',
    createdAt: isoMinutesAgo(58)
  });
  s.reviews.push({
    id: 'RVW-3402',
    caseId: 'TG-2026-00418',
    requestedAction: 'Suspension Request (downgraded from hard action)',
    incomeImpact: 'HIGH',
    evidenceStrength: 90,
    riskScore: 89,
    confidence: 94.1,
    slaDeadline: isoInHours(9),
    status: 'PENDING',
    createdAt: isoHoursAgo(4.8)
  });
  s.reviews.push({
    id: 'RVW-3403',
    caseId: 'TG-2026-00395',
    requestedAction: 'COD Restriction for 11 linked accounts',
    incomeImpact: 'MEDIUM',
    evidenceStrength: 81,
    riskScore: 78,
    confidence: 90.2,
    slaDeadline: isoInHours(20),
    status: 'PENDING',
    createdAt: isoHoursAgo(8)
  });
  s.reviews.push({
    id: 'RVW-3404',
    caseId: 'TG-2026-00402',
    requestedAction: 'Refund Channel Hold (48h)',
    incomeImpact: 'MEDIUM',
    evidenceStrength: 74,
    riskScore: 75,
    confidence: 84.7,
    slaDeadline: isoInHours(30),
    status: 'PENDING',
    createdAt: isoHoursAgo(12)
  });
  s.reviews.push({
    id: 'RVW-3398',
    caseId: 'TG-2026-00341',
    requestedAction: 'Temporary Payout Hold (24h)',
    incomeImpact: 'HIGH',
    evidenceStrength: 93,
    riskScore: 71,
    confidence: 91.0,
    reviewer: 'K. Sharma',
    slaDeadline: isoHoursAgo(-26),
    status: 'APPROVED',
    decisionReason: 'Strong graph + transaction corroboration; soft action sufficient.',
    decidedAt: isoHoursAgo(26),
    createdAt: isoHoursAgo(30)
  });
  s.reviews.push({
    id: 'RVW-3395',
    caseId: 'TG-2026-00328',
    requestedAction: 'Account Suspension Request',
    incomeImpact: 'HIGH',
    evidenceStrength: 58,
    riskScore: 44,
    confidence: 61.0,
    reviewer: 'A. Desai',
    slaDeadline: isoHoursAgo(-50),
    status: 'MODIFIED',
    decisionReason: 'Insufficient network density; downgraded to friction-level step-up verification.',
    decidedAt: isoHoursAgo(50),
    createdAt: isoHoursAgo(56)
  });
}

function seedAppeals(s: StoreState): void {
  s.appeals.push({
    id: 'APL-2026-018',
    caseId: 'TG-2026-00421',
    actorId: 'C-1007',
    actorLabel: 'Customer C-1007',
    actorType: 'customer',
    originalAction: '24-hour payout/benefit hold',
    originalActionLevel: 2,
    appealReason:
      'I believe this activity was incorrectly flagged. I share a flat with cousins in Vijayawada and we often place orders for each other from the same device and WiFi. My recent returns were because of a wrong-size issue and were approved normally through the app.',
    submittedAt: isoHoursAgo(22),
    slaDeadline: isoInHours(21),
    status: 'PENDING',
    supportingEvidence: [
      { label: 'Return approvals', detail: '3 of 4 returns approved through standard flow without dispute.', supportsUser: true },
      { label: 'Address match', detail: 'A-88 registered address matches KYC records for C-1007.', supportsUser: true },
      { label: 'Device sharing', detail: 'Device DEV-72 also used by C-1001…C-1006 within same household window.', supportsUser: false },
      { label: 'Order timing', detail: 'Orders placed inside the coordinated 90-minute bursts on 4 occasions.', supportsUser: false }
    ]
  });
  s.appeals.push({
    id: 'APL-2026-017',
    caseId: 'TG-2026-00414',
    actorLabel: 'Seller S-1088',
    actorId: 'S-1088',
    actorType: 'seller',
    originalAction: 'Catalog restriction (new listings disabled, 7 days)',
    originalActionLevel: 3,
    appealReason:
      'The reviews in question came from repeat customers of my physical store who moved online. I can provide offline invoices for these customers if needed.',
    submittedAt: isoHoursAgo(8),
    slaDeadline: isoInHours(16),
    status: 'PENDING',
    supportingEvidence: [
      { label: 'Invoice offer', detail: 'Seller offers offline GST invoices linking reviewers to in-store purchases.', supportsUser: true },
      { label: 'Device overlap', detail: 'All 9 reviewers share DEV-141/DEV-142 and IP-241 — implausible for walk-in customers.', supportsUser: false }
    ]
  });
  s.appeals.push({
    id: 'APL-2026-016',
    caseId: 'TG-2026-00418',
    actorLabel: 'Delivery Partner DP-207',
    actorId: 'DP-207',
    actorType: 'delivery_partner',
    originalAction: 'Activity restriction (evening slots withheld)',
    originalActionLevel: 3,
    appealReason:
      'Evening slots are assigned by the hub automatically based on load. I did not choose the suspicious shipments specifically.',
    submittedAt: isoHoursAgo(12),
    slaDeadline: isoInHours(12),
    status: 'UNDER_REVIEW',
    supportingEvidence: [
      { label: 'Slot assignment logs', detail: 'Hub auto-allocation confirmed for 19 of 23 flagged shipments.', supportsUser: true },
      { label: 'Failed pickup rate', detail: '41 failed pickups vs hub average of 9 — remains unexplained.', supportsUser: false }
    ]
  });
  s.appeals.push({
    id: 'APL-2026-014',
    caseId: 'TG-2026-00328',
    actorLabel: 'Customer C-2038',
    actorId: 'C-2038',
    actorType: 'customer',
    originalAction: 'Step-up verification friction',
    originalActionLevel: 1,
    appealReason: 'The promo orders were gifts for family members; delivery scans confirm separate drop-offs.',
    submittedAt: isoHoursAgo(56),
    slaDeadline: isoHoursAgo(-32),
    status: 'REVERSED',
    resolutionNote: 'False positive confirmed — carrier scans corroborate user statement. Friction removed, model feedback recorded.',
    resolvedAt: isoHoursAgo(32),
    supportingEvidence: [
      { label: 'Carrier scans', detail: 'Three distinct drop-off locations confirmed.', supportsUser: true }
    ]
  });
  s.appeals.push({
    id: 'APL-2026-012',
    caseId: 'TG-2026-00341',
    actorLabel: 'Delivery Partner DP-210',
    actorId: 'DP-210',
    actorType: 'delivery_partner',
    originalAction: '24-hour payout hold',
    originalActionLevel: 2,
    appealReason: 'Hold affects my weekly settlement; requesting reconsideration.',
    submittedAt: isoDaysAgo(2),
    slaDeadline: isoDaysAgo(-1),
    status: 'UPHELD',
    resolutionNote: 'Upheld — case evidence met soft-action bar. Hold expired on schedule with no further action.',
    resolvedAt: isoDaysAgo(1),
    supportingEvidence: []
  });
}

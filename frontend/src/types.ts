export type EntityType =
  | 'customer'
  | 'seller'
  | 'delivery_partner'
  | 'order'
  | 'product'
  | 'address'
  | 'device'
  | 'ip'
  | 'payment';

export type RelationshipType =
  | 'PURCHASED'
  | 'SOLD'
  | 'DELIVERED'
  | 'RETURNED'
  | 'REVIEWED'
  | 'SHARED_DEVICE'
  | 'SHARED_ADDRESS'
  | 'SHARED_IP'
  | 'SHARED_PAYMENT'
  | 'REFERRED';

export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type CaseStatus =
  | 'NEW'
  | 'TRIAGE'
  | 'UNDER_REVIEW'
  | 'ESCALATED'
  | 'ACTION_TAKEN'
  | 'RESOLVED'
  | 'CLOSED';

export interface GraphNode {
  id: string;
  label: string;
  type: EntityType;
  risk: number;
  level: RiskLevel;
  city?: string | null;
  meta?: Record<string, string | number>;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  type: RelationshipType;
  suspicious: boolean;
}

export interface SignalFinding {
  category: 'network' | 'identity' | 'transaction' | 'rating' | 'delivery' | 'velocity';
  title: string;
  detail: string;
  contribution: number;
}

export interface TimelineEvent {
  time: string;
  label: string;
  detail?: string;
  kind: 'detection' | 'analysis' | 'policy' | 'action' | 'review';
}

export interface RecommendedAction {
  actionId: string;
  actionLabel: string;
  level: number;
  reason: string;
  duration: string;
  incomeAffecting: boolean;
  appealable: boolean;
  timeBound: boolean;
  humanReviewRequired: boolean;
}

export interface GuardrailState {
  validatedPrecision: number;
  requiredPrecision: number;
  hardActionAllowed: boolean;
  status: 'ELIGIBLE' | 'BLOCKED';
  reason: string;
}

export interface BusinessGoalCheck {
  label: string;
  ok: boolean;
  detail: string;
}

export interface CaseSummary {
  id: string;
  title: string;
  networkName: string;
  severity: RiskLevel;
  status: CaseStatus;
  risk: number;
  confidence: number;
  exposure: number;
  actorsCount: number;
  transactions: number;
  detectedAt: string;
  recommendedAction: string;
  appliedActionId?: string | null;
}

export interface CaseDetailData extends Omit<CaseSummary, 'recommendedAction'> {
  signals: SignalFinding[];
  plainExplanation: string;
  confidenceBreakdown: { label: string; value: number }[];
  recommendedAction: RecommendedAction;
  timeline: TimelineEvent[];
  businessGoalCheck: BusinessGoalCheck[];
  entityIds: string[];
  guardrail: GuardrailState;
  linkedReviews: { id: string; status: string }[];
  linkedAppeals: { id: string; status: string }[];
}

export interface ReviewItem {
  id: string;
  caseId: string;
  caseTitle?: string;
  requestedAction: string;
  incomeImpact: 'NONE' | 'LOW' | 'MEDIUM' | 'HIGH';
  evidenceStrength: number;
  riskScore: number;
  confidence: number;
  reviewer?: string;
  slaDeadline: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'MODIFIED' | 'MORE_EVIDENCE';
  decisionReason?: string;
  decidedAt?: string;
  createdAt: string;
  severity?: RiskLevel;
}

export interface AppealItem {
  id: string;
  caseId: string;
  actorId: string;
  actorLabel: string;
  actorType: EntityType;
  originalAction: string;
  originalActionLevel: number;
  appealReason: string;
  submittedAt: string;
  slaDeadline: string;
  status: 'PENDING' | 'UNDER_REVIEW' | 'UPHELD' | 'REDUCED' | 'REVERSED' | 'INFO_REQUESTED';
  resolutionNote?: string;
  resolvedAt?: string;
  supportingEvidence: { label: string; detail: string; supportsUser: boolean }[];
}

export interface AuditEvent {
  id: string;
  ts: string;
  actor: string;
  action: string;
  caseId?: string;
  reason?: string;
  result: string;
}

export interface AppNotification {
  id: string;
  ts: string;
  channel: 'EMAIL' | 'SMS' | 'WHATSAPP' | 'IN_APP';
  audience: string;
  title: string;
  body: string;
  read: boolean;
  kind: 'alert' | 'appeal' | 'seller' | 'remediation';
}

export interface FairnessData {
  tolerance: { minRatio: number; maxRatio: number };
  cohorts: {
    id: string;
    name: string;
    worstRatio: number;
    flagged: boolean;
    groups: {
      label: string;
      actionRate: number;
      fpr: number;
      appealSuccess: number;
      parityRatio: number;
      flagged: boolean;
    }[];
  }[];
  overallStatus: 'OK' | 'WARNING';
  statusLabel: string;
  flaggedDisparity: {
    cohortId: string;
    cohortName: string;
    metric: string;
    value: string;
    parityRatio: number;
    mitigation: string;
    mitigated: boolean;
  } | null;
  note: string;
}

export interface ComplianceData {
  disclaimer: string;
  framework: string;
  sections: { id: string; title: string; icon: string; statement: string; detail: string }[];
  dataUsed: {
    required: { field: string; why: string }[];
    sensitive: { field: string; why: string }[];
    excluded: string[];
  };
  retention: { evidenceRetentionDays: number; auditRetentionDays: number; policy: string };
  accessLog: { who: string; what: string; when: string }[];
}

export interface DataSourceDef {
  id: string;
  name: string;
  kind: string;
  purpose: string;
  status: string;
  records: string;
  lastUpdated: string;
  live: boolean;
}

export interface ProviderDef {
  interface: string;
  impl: string;
  envVar: string;
  purpose: string;
  mode?: string;
  status?: string;
}

export interface SettingsData {
  requiredPrecision: number;
  validatedPrecision: number;
  overrideActive: boolean;
  demoMode: boolean;
}

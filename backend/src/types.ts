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

export interface Entity {
  id: string;
  type: EntityType;
  label: string;
  risk: number;
  level: RiskLevel;
  createdAt: string;
  city?: string;
  caseIds: string[];
  meta: Record<string, string | number>;
}

export interface Edge {
  id: string;
  source: string;
  target: string;
  type: RelationshipType;
  suspicious: boolean;
  meta?: Record<string, string | number>;
}

export interface SignalFinding {
  category: SignalCategory;
  title: string;
  detail: string;
  contribution: number;
}

export type SignalCategory =
  | 'network'
  | 'identity'
  | 'transaction'
  | 'rating'
  | 'delivery'
  | 'velocity';

export interface TimelineEvent {
  time: string;
  label: string;
  detail?: string;
  kind: 'detection' | 'analysis' | 'policy' | 'action' | 'review';
}

export interface RecommendedAction {
  actionId: RemediationActionId;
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

export interface CaseRecord {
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
  entityIds: string[];
  signals: SignalFinding[];
  plainExplanation: string;
  confidenceBreakdown: { label: string; value: number }[];
  recommendedAction: RecommendedAction;
  timeline: TimelineEvent[];
  businessGoalCheck: BusinessGoalCheck[];
  appliedActionId?: RemediationActionId;
  appliedActionAt?: string;
}

export interface ReviewItem {
  id: string;
  caseId: string;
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

export type RemediationActionId =
  | 'MONITOR'
  | 'FRICTION'
  | 'TEMPORARY_HOLD'
  | 'RESTRICTED_ACTIVITY'
  | 'HUMAN_REVIEW'
  | 'HARD_SUSPENSION';

export interface RemediationLevelDef {
  level: number;
  id: RemediationActionId;
  name: string;
  description: string;
  incomeAffecting: boolean;
  example: string;
}

export interface AgentDef {
  id: string;
  name: string;
  role: string;
  responsibilities: string[];
  color: string;
}

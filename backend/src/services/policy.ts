import type { CaseRecord, GuardrailState, RemediationActionId, RecommendedAction } from '../types';
import { REMEDIATION_LEVELS } from '../data/catalog';

export function canApplyHardAction(precision: number, incomeAffecting: boolean, humanReviewAvailable: boolean): boolean {
  if (precision < 0.95) return false;
  if (incomeAffecting && !humanReviewAvailable) return false;
  return true;
}

export function guardrailFor(caseRec: CaseRecord, precision: number, required: number): GuardrailState {
  const allowed = canApplyHardAction(precision, true, true);
  return {
    validatedPrecision: precision,
    requiredPrecision: required,
    hardActionAllowed: allowed,
    status: allowed ? 'ELIGIBLE' : 'BLOCKED',
    reason: allowed
      ? 'Hard action is policy-eligible. Human review and appeal paths remain mandatory.'
      : `Automatic hard action would violate policy. Validated precision ${(precision * 100).toFixed(1)}% is below the required ${Math.round(required * 100)}%.`
  };
}

export interface RemediationEvaluation {
  caseId: string;
  requestedAction: RemediationActionId;
  actionLabel: string;
  level: number;
  incomeAffecting: boolean;
  allowed: boolean;
  requiresHumanReview: boolean;
  downgradedTo?: RemediationActionId;
  appeal: { appealable: boolean; timeBound: boolean; humanReviewRequired: boolean };
  guardrail: GuardrailState;
  reason: string;
}

export function evaluateRemediation(
  caseRec: CaseRecord,
  requested: RemediationActionId,
  precision: number,
  requiredPrecision: number
): RemediationEvaluation {
  const levelDef = REMEDIATION_LEVELS.find((l) => l.id === requested);
  const level = levelDef?.level ?? 0;
  const label = levelDef?.name ?? requested;
  const income = !!levelDef?.incomeAffecting;
  const guardrail = guardrailFor(caseRec, precision, requiredPrecision);

  let allowed = true;
  let downgradedTo: RemediationActionId | undefined;
  let requiresHumanReview = false;
  let reason = '';

  if (requested === 'HARD_SUSPENSION') {
    if (!guardrail.hardActionAllowed) {
      allowed = false;
      downgradedTo = 'HUMAN_REVIEW';
      requiresHumanReview = true;
      reason = `Blocked by precision guardrail (${(precision * 100).toFixed(1)}% < ${Math.round(requiredPrecision * 100)}%). Case routed to human review instead.`;
    } else {
      requiresHumanReview = true;
      reason = 'Eligible under policy. Human sign-off and appeal path remain mandatory.';
    }
  } else if (requested === 'HUMAN_REVIEW') {
    requiresHumanReview = true;
    reason = 'Routed to investigator queue.';
  } else if (income) {
    if (caseRec.confidence >= 85 || caseRec.risk >= 80) {
      requiresHumanReview = false;
      reason = 'Soft income-affecting action permitted; notification and appeal window start automatically.';
    } else {
      requiresHumanReview = true;
      reason = 'Confidence below auto-apply bar; routed to human review.';
    }
  } else {
    reason = 'Non-income-affecting intervention permitted.';
  }

  const appeal = {
    appealable: income,
    timeBound: income,
    humanReviewRequired: income
  };

  if (income && (!appeal.appealable || !appeal.timeBound || !appeal.humanReviewRequired)) {
    throw new Error('Policy invariant violation: income-affecting action without full appeal path');
  }

  return {
    caseId: caseRec.id,
    requestedAction: requested,
    actionLabel: label,
    level,
    incomeAffecting: income,
    allowed,
    requiresHumanReview,
    downgradedTo,
    appeal,
    guardrail,
    reason
  };
}

export function recommendedActionOf(caseRec: CaseRecord): RecommendedAction {
  return caseRec.recommendedAction;
}

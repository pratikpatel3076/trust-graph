import { FAIRNESS_TOLERANCE } from '../data/catalog';

export interface FairnessGroup {
  label: string;
  actionRate: number;
  fpr: number;
  appealSuccess: number;
  parityRatio: number;
  flagged: boolean;
}

export interface FairnessCohort {
  id: string;
  name: string;
  groups: FairnessGroup[];
  worstRatio: number;
  flagged: boolean;
}

function ratioOf(groups: { actionRate: number }[], g: { actionRate: number }): number {
  const avg = groups.reduce((a, b) => a + b.actionRate, 0) / groups.length;
  return Number((g.actionRate / avg).toFixed(2));
}

const cohortDefs: {
  id: string;
  name: string;
  groups: { label: string; actionRate: number; fpr: number; appealSuccess: number }[];
}[] = [
  {
    id: 'seller-tenure',
    name: 'Seller tenure cohort',
    groups: [
      { label: 'New sellers (<90 days)', actionRate: 3.2, fpr: 2.1, appealSuccess: 12 },
      { label: 'Established sellers', actionRate: 3.0, fpr: 2.0, appealSuccess: 11 }
    ]
  },
  {
    id: 'seller-size',
    name: 'Seller size cohort',
    groups: [
      { label: 'Small (catalog < 50)', actionRate: 3.1, fpr: 1.9, appealSuccess: 13 },
      { label: 'Medium', actionRate: 2.9, fpr: 2.0, appealSuccess: 10 },
      { label: 'Large (catalog > 500)', actionRate: 3.0, fpr: 2.2, appealSuccess: 9 }
    ]
  },
  {
    id: 'dp-tenure',
    name: 'Delivery partner tenure',
    groups: [
      { label: '<6 months', actionRate: 3.4, fpr: 2.4, appealSuccess: 14 },
      { label: '≥6 months', actionRate: 3.1, fpr: 2.2, appealSuccess: 12 }
    ]
  },
  {
    id: 'region',
    name: 'Operational region',
    groups: [
      { label: 'North', actionRate: 2.9, fpr: 1.8, appealSuccess: 11 },
      { label: 'South', actionRate: 3.1, fpr: 2.0, appealSuccess: 12 },
      { label: 'West', actionRate: 2.8, fpr: 1.7, appealSuccess: 10 },
      { label: 'East', actionRate: 4.3, fpr: 3.4, appealSuccess: 15 }
    ]
  }
];

let mitigatedState = false;

export function currentSnapshot() {
  return fairnessSnapshot(mitigatedState);
}

export function applyMitigation() {
  mitigatedState = true;
  return currentSnapshot();
}

export function resetFairnessMitigation() {
  mitigatedState = false;
}

export function fairnessSnapshot(mitigated = false) {
  const cohorts: FairnessCohort[] = cohortDefs.map((cd) => {
    const groups: FairnessGroup[] = cd.groups.map((g) => {
      const pr = ratioOf(cd.groups, g);
      return {
        ...g,
        parityRatio: pr,
        flagged: pr > FAIRNESS_TOLERANCE.maxRatio || pr < FAIRNESS_TOLERANCE.minRatio
      };
    });
    const worstRatio = Math.max(...groups.map((g) => g.parityRatio));
    return { id: cd.id, name: cd.name, groups, worstRatio, flagged: groups.some((g) => g.flagged) };
  });

  const eastGroup = cohorts.find((c) => c.id === 'region')!.groups.find((g) => g.label === 'East')!;
  const anyFlagged = cohorts.some((c) => c.flagged);

  return {
    tolerance: FAIRNESS_TOLERANCE,
    cohorts,
    overallStatus: anyFlagged ? 'WARNING' : 'OK',
    statusLabel: anyFlagged ? '⚠ Potential disparity detected' : '✓ Within monitoring tolerance',
    flaggedDisparity: anyFlagged
      ? {
          cohortId: 'region',
          cohortName: 'Operational region — East',
          metric: 'Action rate',
          value: `${eastGroup.actionRate}%`,
          parityRatio: eastGroup.parityRatio,
          mitigation:
            'Route affected-cohort decisions to additional human review and re-weight delivery-signal thresholds for the region until parity recovers.',
          mitigated
        }
      : null,
    note: 'Monitoring uses legitimate operational cohorts only. Sensitive personal attributes are never used for segmentation or scoring.'
  };
}

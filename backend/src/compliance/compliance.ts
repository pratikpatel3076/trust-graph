import { COMPLIANCE_SECTIONS, DATA_USED } from '../data/catalog';

export function complianceSnapshot() {
  return {
    disclaimer:
      'This is a demo representation of DPDP-aware controls for evaluation purposes. It is not a legal certification or audit attestation.',
    framework: 'DPDP Act (India) — demo-aligned controls',
    sections: COMPLIANCE_SECTIONS,
    dataUsed: DATA_USED,
    retention: {
      evidenceRetentionDays: 90,
      auditRetentionDays: 2555,
      policy: 'Investigation evidence purged after retention window; minimal audit records persist.'
    },
    accessLog: [
      { who: 'investigator:you', what: 'Viewed case TG-2026-00421 evidence', when: '35 minutes ago' },
      { who: 'investigator:K. Sharma', what: 'Exported case TG-2026-00341 summary', when: '26 hours ago' },
      { who: 'reviewer:A. Desai', what: 'Modified action on TG-2026-00328', when: '50 hours ago' }
    ]
  };
}

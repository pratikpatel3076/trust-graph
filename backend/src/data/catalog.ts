import type { AgentDef, RemediationLevelDef } from '../types';

export const CITIES = [
  'Visakhapatnam',
  'Hyderabad',
  'Bengaluru',
  'Chennai',
  'Vijayawada',
  'Mumbai',
  'Delhi',
  'Pune',
  'Kolkata',
  'Coimbatore',
  'Tirupati',
  'Warangal',
  'Guntur',
  'Nellore',
  'Madurai'
] as const;

export const AREAS = [
  'MG Road',
  'Sector 12',
  'Kukatpally',
  'Whitefield',
  'Gachibowli',
  'T. Nagar',
  'Banjara Hills',
  'Hinjewadi Phase 2',
  'Salt Lake',
  'RS Puram',
  'Alwal',
  'Miyapur',
  'Benz Circle',
  'Gunadala',
  'Rushikonda'
] as const;

export const PERSON_NAMES = [
  'Arjun Mehta',
  'Priya Nair',
  'Rahul Verma',
  'Sneha Iyer',
  'Vikram Reddy',
  'Ananya Das',
  'Karthik Rao',
  'Meera Pillai',
  'Rohan Gupta',
  'Divya Menon',
  'Aditya Joshi',
  'Pooja Bhatt',
  'Suresh Kumar',
  'Lakshmi Prasad',
  'Imran Sheikh',
  'Kavya Krishnan',
  'Nikhil Jain',
  'Shreya Bose',
  'Manoj Patil',
  'Deepa Raman',
  'Farhan Ali',
  'Ritu Malhotra',
  'Sanjay Mishra',
  'Neha Kapoor',
  'Arun Chandra',
  'Swathi Naidu',
  'Gaurav Saxena',
  'Isha Trivedi',
  'Praveen Gowda',
  'Anjali Sinha'
] as const;

export const SELLER_CATEGORIES = [
  'Electronics Accessories',
  'Home & Kitchen',
  'Fashion Apparel',
  'Mobile Accessories',
  'Beauty & Personal Care',
  'Books & Stationery'
] as const;

export const PRODUCT_NAMES = [
  'Wireless Earbuds',
  'USB-C Cable 2m',
  'Phone Back Cover',
  'Bluetooth Speaker',
  'Water Bottle 1L',
  'Notebook Set (Pack of 4)',
  'LED Bulb 9W',
  'Cotton T-Shirt',
  'Running Shoes',
  'Backpack 25L',
  'Face Serum 30ml',
  'Smart Watch Band'
] as const;

export const REMEDIATION_LEVELS: RemediationLevelDef[] = [
  {
    level: 0,
    id: 'MONITOR',
    name: 'Monitor',
    description: 'No restriction. Entity is observed and graph signals continue to accumulate.',
    incomeAffecting: false,
    example: 'Watchlisted customer with isolated low-severity signals.'
  },
  {
    level: 1,
    id: 'FRICTION',
    name: 'Friction',
    description: 'Additional verification steps (OTP re-auth, address confirmation) on sensitive actions.',
    incomeAffecting: false,
    example: 'Step-up OTP required before COD orders to a new address.'
  },
  {
    level: 2,
    id: 'TEMPORARY_HOLD',
    name: 'Temporary Hold',
    description: 'Temporary payout or benefit hold while evidence is validated. Time-bound and appealable.',
    incomeAffecting: true,
    example: '24-hour payout hold on a seller with high-confidence return abuse.'
  },
  {
    level: 3,
    id: 'RESTRICTED_ACTIVITY',
    name: 'Restricted Activity',
    description: 'Specific activities limited (e.g., new listings disabled, high-value refunds held). Other activity continues.',
    incomeAffecting: true,
    example: 'Seller can fulfil existing orders but cannot open new flash-sale listings.'
  },
  {
    level: 4,
    id: 'HUMAN_REVIEW',
    name: 'Human Review',
    description: 'Investigator approval required before any further automated escalation.',
    incomeAffecting: false,
    example: 'Case routed to investigator because hard-action precision threshold is not met.'
  },
  {
    level: 5,
    id: 'HARD_SUSPENSION',
    name: 'Hard Suspension',
    description: 'Account suspension. Only permitted when validated precision ≥ 95%. Always appealable.',
    incomeAffecting: true,
    example: 'Confirmed fraud ring with validated precision above the policy threshold.'
  }
];

export const AGENTS: AgentDef[] = [
  {
    id: 'graph-intelligence',
    name: 'Graph Intelligence Agent',
    role: 'Builds entity relationships, detects suspicious communities, calculates graph anomaly signals.',
    responsibilities: [
      'Entity resolution across customers, sellers, delivery partners and infrastructure',
      'Community detection and density scoring',
      'Graph anomaly signals fed to the orchestrator'
    ],
    color: '#6366f1'
  },
  {
    id: 'transaction-risk',
    name: 'Transaction Risk Agent',
    role: 'Analyzes order patterns, returns/refunds, velocity and abnormal sequences.',
    responsibilities: [
      'Return/refund rate vs category baseline',
      'Order velocity and burst detection',
      'Abnormal transaction sequences (order → return → reorder)'
    ],
    color: '#0ea5e9'
  },
  {
    id: 'identity-intelligence',
    name: 'Identity Intelligence Agent',
    role: 'Resolves device, IP, address and payment linkage between accounts.',
    responsibilities: [
      'Device fingerprint linkage',
      'IP clustering and reuse analysis',
      'Address & payment identifier sharing'
    ],
    color: '#ec4899'
  },
  {
    id: 'delivery-risk',
    name: 'Delivery Risk Agent',
    role: 'Detects fake-delivery indicators and delivery-partner anomalies.',
    responsibilities: [
      'Delivery partner concentration in suspicious chains',
      'Marked-delivered-but-returned sequences',
      'Pickup point and route anomalies'
    ],
    color: '#f59e0b'
  },
  {
    id: 'reputation-intelligence',
    name: 'Reputation Intelligence Agent',
    role: 'Analyzes seller rating patterns, review concentration and rating inflation.',
    responsibilities: [
      'Review concentration from linked accounts',
      'Rating velocity vs sales velocity',
      'Review text similarity clusters'
    ],
    color: '#14b8a6'
  },
  {
    id: 'fairness-compliance',
    name: 'Fairness & Compliance Agent',
    role: 'Checks cohort parity, income impact, appeal availability and DPDP-sensitive data usage.',
    responsibilities: [
      'Action-rate parity across operational cohorts',
      'Income-affecting action classification',
      'Appeal path verification and data-minimization check'
    ],
    color: '#8b5cf6'
  },
  {
    id: 'decision-orchestrator',
    name: 'Decision Orchestrator',
    role: 'Combines agent outputs into final risk, selects remediation and enforces hard-action policy.',
    responsibilities: [
      'Weighted risk aggregation with explainable contributions',
      'Graduated remediation selection',
      '≥95% hard-action precision guardrail enforcement'
    ],
    color: '#f43f5e'
  }
];

export const DATA_SOURCES = [
  {
    id: 'ieee-cis',
    name: 'IEEE-CIS Fraud Detection',
    kind: 'Reference Dataset',
    purpose: 'Transaction-level fraud signal patterns used to calibrate transaction anomaly weights.',
    status: 'Reference Dataset',
    records: '590,540 transactions (benchmark)',
    lastUpdated: 'Calibration snapshot — Jan 2026',
    live: false
  },
  {
    id: 'indian-fraud-patterns',
    name: 'Indian Online Fraud Pattern Set',
    kind: 'Demo Dataset',
    purpose: 'India-specific fraud patterns (COD abuse, fake deliveries, refund rings) used for seeded scenarios.',
    status: 'Demo Dataset',
    records: '12,400 labelled events (synthetic demo)',
    lastUpdated: 'Generated at seed time',
    live: false
  },
  {
    id: 'elliptic',
    name: 'Elliptic Data Set',
    kind: 'Reference Dataset',
    purpose: 'Graph anomaly benchmark used as a methodological reference for network-level detection.',
    status: 'Reference Dataset',
    records: '203,769 nodes · 234,355 edges (benchmark)',
    lastUpdated: 'Methodology reference only',
    live: false
  },
  {
    id: 'abuseipdb',
    name: 'AbuseIPDB',
    kind: 'Optional Live API',
    purpose: 'IP reputation lookups enrich identity-linkage signals in production.',
    status: 'Demo Adapter active',
    records: 'Simulated reputation scores',
    lastUpdated: 'Live when API key configured',
    live: true
  },
  {
    id: 'gstin',
    name: 'GSTIN Verification',
    kind: 'Optional Live API',
    purpose: 'Seller business registration verification (India GST) in production.',
    status: 'Demo Adapter active',
    records: 'Simulated GSTIN validation',
    lastUpdated: 'Live when API key configured',
    live: true
  },
  {
    id: 'disposable-email',
    name: 'Disposable Email Detection',
    kind: 'Optional Live API',
    purpose: 'Account-risk signal from disposable email domains in production.',
    status: 'Demo Adapter active',
    records: 'Simulated domain checks',
    lastUpdated: 'Live when API key configured',
    live: true
  }
];

export const PROVIDERS = [
  { interface: 'IPReputationProvider', impl: 'MockIPReputationProvider', envVar: 'ABUSEIPDB_API_KEY', purpose: 'IP reputation enrichment' },
  { interface: 'GSTINVerificationProvider', impl: 'MockGSTINProvider', envVar: 'GSTIN_API_KEY', purpose: 'Seller GSTIN verification' },
  { interface: 'DisposableEmailProvider', impl: 'MockEmailProvider', envVar: 'DISPOSABLE_EMAIL_API_KEY', purpose: 'Disposable email detection' },
  { interface: 'NotificationProvider', impl: 'MockNotificationProvider', envVar: '—', purpose: 'Email / SMS / WhatsApp notifications' }
];

export const COMPLIANCE_SECTIONS = [
  {
    id: 'minimization',
    title: 'Data Minimization',
    icon: 'minimize',
    statement: 'Only attributes required for fraud detection are ingested into the investigation graph.',
    detail: 'No browsing history, marketing profile or unrelated personal data is processed by TrustGraph.'
  },
  {
    id: 'purpose',
    title: 'Purpose Limitation',
    icon: 'target',
    statement: 'Data is processed strictly for Trust & Safety fraud investigation purposes.',
    detail: 'Graph intelligence is not used for ranking, advertising or any secondary purpose.'
  },
  {
    id: 'access',
    title: 'Access Control',
    icon: 'lock',
    statement: 'Investigator access is role-scoped and every access event is logged.',
    detail: 'Case views, evidence opens and decisions are attributed to an investigator ID in the audit trail.'
  },
  {
    id: 'retention',
    title: 'Retention',
    icon: 'clock',
    statement: 'Investigation evidence is retained only for a defined period (demo policy: 90 days).',
    detail: 'After retention expiry, case evidence is purged; audit entries persist as minimal records.'
  },
  {
    id: 'auditability',
    title: 'Auditability',
    icon: 'scroll',
    statement: 'All material actions are recorded in an append-only audit log.',
    detail: 'Detections, policy blocks, remediation applications, review decisions and appeal outcomes are audited.'
  },
  {
    id: 'human-review',
    title: 'Human Review & Appeals',
    icon: 'scale',
    statement: 'Income-affecting actions always remain appealable and time-bound.',
    detail: 'The policy engine refuses to construct an income-affecting action without appeal + human-review paths.'
  }
];

export const DATA_USED = {
  required: [
    { field: 'Transaction / Order ID', why: 'Link purchases, returns and reviews' },
    { field: 'Customer ID', why: 'Account-level behaviour aggregation' },
    { field: 'Seller ID', why: 'Network centrality and collusion analysis' },
    { field: 'Delivery Partner ID', why: 'Delivery chain anomaly detection' },
    { field: 'Order relationships', why: 'Graph edges for community detection' }
  ],
  sensitive: [
    { field: 'IP address', why: 'Shared-infrastructure linkage (restricted access)' },
    { field: 'Device identifier', why: 'Account-linkage detection (restricted access)' },
    { field: 'Payment identifier (masked)', why: 'Payment mule detection (masked, restricted)' }
  ],
  excluded: [
    'Browsing history',
    'Marketing preferences',
    'Precise geolocation',
    'Contact list / social graph',
    'Biometric data'
  ]
};

export const FAIRNESS_TOLERANCE = { minRatio: 0.8, maxRatio: 1.25 };

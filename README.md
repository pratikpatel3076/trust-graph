# TrustGraph AI

**Multi-actor fraud detection, explanation & graduated remediation for Indian e-commerce marketplaces.**

TrustGraph AI finds fraud that hides between actors — customer rings, colluding sellers, compromised delivery partners and shared device/IP/payment infrastructure — then explains every score, enforces a hard-coded precision guardrail before any punitive action, and keeps humans in charge of income-affecting decisions with SLAs, appeals and fairness monitoring.

> Built as an interactive MVP for the AI Build 2026 hackathon (Track 5). Runs fully offline on deterministic seeded data.

---

## Why networks, not transactions

Fraud in modern marketplaces is **collusive**. A single return looks normal; six accounts returning to one seller from two devices this week is a ring. Individual-event models miss it by design:

| Transaction view | TrustGraph network view |
|---|---|
| One event at a time | Entire relationship graph at once |
| Flags individuals | Exposes coordination structures |
| High false positives under pressure | Shared-infrastructure evidence raises confidence |
| Opaque scores | Every risk point attributable to a named signal |

## What it does

- **Interactive graph explorer** — 225+ entities (customers, sellers, delivery partners, devices, IPs, addresses, payments) and 436+ typed edges. Zoom, pan, drag, filter by type/relationship/risk, click any node for its full connection profile.
- **Multi-agent investigation** — 6 specialist agents (graph, transaction, identity, delivery, reputation, fairness & compliance) stream findings live; a Decision Orchestrator fuses them into an explainable score.
- **Explainable evidence** — every case breaks down into signal families with per-signal risk contributions, a score-composition bar, confidence breakdown and a plain-language explanation. No black boxes.
- **Graduated remediation L0–L5** — Monitor → Friction → Temporary Hold → Restricted Activity → Human Review → Hard Suspension, chosen proportionate to evidence and impact.
- **≥95% precision guardrail (the flagship invariant)** — hard actions are *refused in code* unless validated precision ≥95%. In the demo baseline (93.4%), attempting a Hard Suspension is blocked and auto-downgraded to Human Review — audited as `HARD_ACTION_BLOCKED`. Judges can flip on a simulated 97.2% precision to watch the gate open.
- **Human oversight** — review queue with SLA countdowns and mandatory written reasons; appeals board with uphold/reduce/reverse outcomes and automatic actor notifications (Email/SMS/WhatsApp adapters).
- **Fairness monitoring** — action-rate parity across legitimate operational cohorts (tenure, size, region). The seeded East-region disparity can be mitigated live (extra human review + threshold re-weighting). Sensitive attributes are never used.
- **DPDP-aligned compliance center** — data minimization, purpose limitation, restricted-field handling, retention windows and access logging, presented honestly as demo controls.
- **Simulation console** — inject five deterministic fraud scenarios (return abuse, rating rings, fake delivery, device rings, mixed collusion) and watch dashboard, graph and audit trail react live.
- **Append-only audit log** — the full `DATA → … → AUDIT` story, filterable and exportable as JSON.

## The demo narrative (2 minutes)

1. **Command Center** — KPIs, detection trend, guardrail status at a glance.
2. Open flagship case **TG-2026-00421** → Graph tab: a dense fraud community.
3. **AI Agents** → *Run Investigation*: agents stream findings; orchestrator recommends *Temporary Payout Hold*.
4. **Evidence** — the risk score decomposes into named signals (+91 contributed, base 5).
5. **Remediation** → attempt **Hard Suspension**: `BLOCKED — 93.4% < 95% → routed to human review`.
6. **Review Queue** → approve the hold with a reason; actor notified, appeal window opens.
7. **Appeals** → reverse or uphold with evidence; everything lands in **Audit Log**.
8. **Simulation** → inject *Mixed Multi-Actor Fraud*; graph grows ~22 entities / ~78 edges instantly.

The sidebar **“?” button** contains this script with clickable stops.

## Architecture

```
Data & Sources ──► Graph Store ──► Multi-Agent Analysis ──► Decision Orchestrator
 (seeded/demo,        (typed          (6 specialists +         │
  mock providers)      edges)          streaming findings)      ▼
                                              ┌──────────────────────────────┐
                                              │   Policy Guardrail (code)    │
                                              │   hard action ⇒ ≥95% prec.   │
                                              └──────────┬───────────────────┘
                                                         ▼
                       Graduated Remediation L0–L5 ──► Human Review ──► Appeals
                                                         │
                              Fairness Monitor ◄─────────┴────────► Append-only Audit
```

**Agent team:** Graph Intelligence · Transaction Risk · Identity Intelligence · Delivery Risk · Reputation Intelligence · Fairness & Compliance · Decision Orchestrator.

## Tech stack

| Layer | Choices |
|---|---|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, custom SVG force-directed graph, Recharts |
| Backend | Node.js, Express, TypeScript (`tsx` dev runtime), REST `/api` |
| Intelligence | Deterministic graph analytics, multi-agent pipeline, explainable contributions |
| Governance | Code-level precision guardrail, policy engine, SLA reviews, appeals, fairness parity, audit |

**Why deterministic?** The store seeds from a fixed RNG (`mulberry32`, seed `20260214`). Every judge sees identical numbers, and *Reset* reproduces the exact baseline — the stage narrative always matches the screen.

## Run it

```bash
npm install        # installs backend + frontend
npm run dev        # backend :4000 · frontend :5173
```

Open **http://localhost:5173**. No API keys, no database, no internet required.

Useful endpoints: `/api/health`, `/api/dashboard`, `/api/cases`, `/api/graph/full`, `/api/remediation`, `/api/fairness`, `/api/compliance`, `/api/audit`.

Optional production hooks (mocked in demo): `ABUSEIPDB_API_KEY`, `GSTIN_API_KEY`, `DISPOSABLE_EMAIL_API_KEY`.

## Project structure

```
backend/
  src/
    agents/run.ts        # multi-agent investigation pipeline
    compliance/          # DPDP-aware control snapshot
    fairness/            # cohort parity + mitigation
    routes/              # dashboard, cases, graph, remediation, reviews, appeals, misc, simulation
    services/policy.ts   # remediation evaluation + ≥95% guardrail (the invariant)
    data/                # deterministic seed + catalogs
frontend/
  src/
    components/graph/ForceGraph.tsx   # hand-built force-directed explorer
    components/           # UI kit, evidence panel, timeline, guardrail gauge
    pages/                # 16 screens (dashboard … audit)
```

## Honest scope notes

- Single-process in-memory store (determinism beats durability for a judged demo).
- External intelligence providers are interface-mocked; dropping in keys activates them without code changes.
- Compliance content demonstrates DPDP-aligned controls; it is not legal certification.

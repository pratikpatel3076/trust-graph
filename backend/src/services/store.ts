import { buildSeed, type StoreState } from '../data/seed';
import type { AppNotification, AuditEvent } from '../types';

class Store {
  state: StoreState;

  constructor() {
    this.state = buildSeed();
  }

  reset(): void {
    this.state = buildSeed();
  }

  effectivePrecision(): number {
    return this.state.precisionOverride ?? this.state.validatedPrecision;
  }

  audit(actor: string, action: string, result: string, caseId?: string, reason?: string): AuditEvent {
    const ev: AuditEvent = {
      id: `AUD-${10000 + ++this.state.seq.audit}`,
      ts: new Date().toISOString(),
      actor,
      action,
      caseId,
      reason,
      result
    };
    this.state.audit.push(ev);
    return ev;
  }

  notify(channel: AppNotification['channel'], audience: string, title: string, body: string, kind: AppNotification['kind']): AppNotification {
    const n: AppNotification = {
      id: `NTF-${5000 + ++this.state.seq.notification}`,
      ts: new Date().toISOString(),
      channel,
      audience,
      title,
      body,
      read: false,
      kind
    };
    this.state.notifications.push(n);
    return n;
  }
}

export const store = new Store();

import { Router } from 'express';
import { store } from '../services/store';
import type { Edge, Entity } from '../types';

export const graphRouter = Router();

function serializeGraph(entities: Entity[], edges: Edge[]) {
  return {
    nodes: entities.map((e) => ({
      id: e.id,
      label: e.label,
      type: e.type,
      risk: e.risk,
      level: e.level,
      city: e.city ?? null,
      meta: e.meta
    })),
    edges: edges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      type: e.type,
      suspicious: e.suspicious
    }))
  };
}

graphRouter.get('/full', (_req, res) => {
  const s = store.state;
  res.json(serializeGraph([...s.entities.values()], s.edges));
});

graphRouter.get('/neighbors/:id', (req, res) => {
  const id = req.params.id;
  const s = store.state;
  if (!s.entities.has(id)) return res.status(404).json({ error: `Entity ${id} not found` });

  const neighborIds = new Set<string>([id]);
  for (const e of s.edges) {
    if (e.source === id) neighborIds.add(e.target);
    else if (e.target === id) neighborIds.add(e.source);
  }
  const entities = [...neighborIds].map((n) => s.entities.get(n)!).filter(Boolean);
  const edges = s.edges.filter((e) => neighborIds.has(e.source) && neighborIds.has(e.target));
  res.json(serializeGraph(entities, edges));
});

graphRouter.get('/entity/:id', (req, res) => {
  const id = req.params.id;
  const s = store.state;
  const entity = s.entities.get(id);
  if (!entity) return res.status(404).json({ error: `Entity ${id} not found` });

  type Conn = { edgeId: string; type: string; suspicious: boolean; direction: 'out' | 'in'; otherId: string; otherType: string; otherLabel: string; otherRisk: number };
  const connections: Conn[] = [];
  for (const e of s.edges) {
    let otherId: string | null = null;
    let direction: 'out' | 'in' = 'out';
    if (e.source === id) {
      otherId = e.target;
    } else if (e.target === id) {
      otherId = e.source;
      direction = 'in';
    }
    if (!otherId) continue;
    const other = s.entities.get(otherId);
    if (!other) continue;
    connections.push({
      edgeId: e.id,
      type: e.type,
      suspicious: e.suspicious,
      direction,
      otherId: other.id,
      otherType: other.type,
      otherLabel: other.label,
      otherRisk: other.risk
    });
  }

  res.json({
    entity: { ...entity },
    connections: connections.sort((a, b) => b.otherRisk - a.otherRisk),
    caseIds: entity.caseIds,
    activity: buildActivity(entity)
  });
});

function buildActivity(e: Entity): string[] {
  const seedIdx = e.id.split('').reduce((a, ch) => a + ch.charCodeAt(0), 0);
  const pickDet = <T,>(arr: T[]): T => arr[seedIdx % arr.length];
  switch (e.type) {
    case 'customer':
      return [
        `Last order ${pickDet(['2 hours', '1 day', '3 days', '6 days'])} ago`,
        `Return share ${e.meta.returnsShare ?? '—'}`,
        `${e.meta.orders ?? '—'} lifetime orders`
      ];
    case 'seller':
      return [`Rating ${e.meta.rating ?? '—'}`, `Catalog tenure ${e.meta.tenureDays ?? '—'} days`, 'Last payout cycle completed'];
    case 'delivery_partner':
      return [`${e.meta.deliveries30d ?? '—'} deliveries in last 30 days`, `${e.meta.failedPickups ?? '—'} failed pickups`, 'Route telemetry synced today'];
    default:
      return ['Observed in active investigation windows', 'Signal data refreshed hourly'];
  }
}

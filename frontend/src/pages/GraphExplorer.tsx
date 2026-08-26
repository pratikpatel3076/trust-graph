import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CircuitBoard, Crosshair, Filter, RotateCcw, Search } from 'lucide-react';
import { useApi } from '../hooks/useApi';
import { api } from '../services/api';
import ForceGraph from '../components/graph/ForceGraph';
import { Card, Loading, ErrorState, RiskBadge, ActorBadge, SkeletonBlock } from '../components/ui';
import type { CaseSummary, GraphEdge, GraphNode } from '../types';
import { EDGE_STYLES, TYPE_META } from '../utils/riskui';
import clsx from 'clsx';

interface EntityDetail {
  entity: GraphNode & { createdAt: string; caseIds: string[] };
  connections: {
    edgeId: string;
    type: string;
    suspicious: boolean;
    direction: 'out' | 'in';
    otherId: string;
    otherType: string;
    otherLabel: string;
    otherRisk: number;
  }[];
  activity: string[];
}

const ALL_TYPES = Object.keys(TYPE_META);
const ALL_RELATIONS = Object.keys(EDGE_STYLES);

export default function GraphExplorer() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();

  const focusCase = params.get('focus');
  const selectParam = params.get('select');

  const cases = useApi<CaseSummary[]>('/cases');
  const fullGraph = useApi<{ nodes: GraphNode[]; edges: GraphEdge[] }>('/graph/full');

  const [caseGraph, setCaseGraph] = useState<{ nodes: GraphNode[]; edges: GraphEdge[] } | null>(null);
  const [selected, setSelected] = useState<string | null>(selectParam);
  const [detail, setDetail] = useState<EntityDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<Set<string>>(new Set(ALL_TYPES));
  const [relFilter, setRelFilter] = useState<Set<string>>(new Set(ALL_RELATIONS));
  const [riskMin, setRiskMin] = useState(0);

  useEffect(() => {
    let cancelled = false;
    if (focusCase) {
      setCaseGraph(null);
      api
        .get<{ nodes: GraphNode[]; edges: GraphEdge[] }>(`/cases/${focusCase}/graph`)
        .then((g) => !cancelled && setCaseGraph(g))
        .catch(() => !cancelled && setCaseGraph({ nodes: [], edges: [] }));
    } else {
      setCaseGraph(null);
    }
    return () => {
      cancelled = true;
    };
  }, [focusCase]);

  const base = focusCase && caseGraph ? caseGraph : fullGraph.data;

  const graph = useMemo(() => {
    if (!base) return null;
    const searchLower = search.toLowerCase();
    const nodes = base.nodes.filter(
      (n) =>
        typeFilter.has(n.type) &&
        n.risk >= riskMin &&
        (search === '' || `${n.id} ${n.label}`.toLowerCase().includes(searchLower))
    );
    const nodeIds = new Set(nodes.map((n) => n.id));
    const edges = base.edges.filter((e) => relFilter.has(e.type) && nodeIds.has(e.source) && nodeIds.has(e.target));
    return { nodes, edges };
  }, [base, search, typeFilter, relFilter, riskMin]);

  useEffect(() => {
    setSelected(selectParam);
  }, [selectParam]);

  const loadEntity = useCallback(async (id: string | null) => {
    setDetail(null);
    if (!id) return;
    setDetailLoading(true);
    try {
      setDetail(await api.get<EntityDetail>(`/graph/entity/${id}`));
    } catch {
      setDetail(null);
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEntity(selected);
  }, [selected, loadEntity]);

  const onSelect = (id: string | null) => {
    setSelected(id);
    const next = new URLSearchParams(params);
    if (id) next.set('select', id);
    else next.delete('select');
    setParams(next, { replace: true });
  };

  const toggleSet = (set: Set<string>, value: string, setter: (s: Set<string>) => void) => {
    const next = new Set(set);
    if (next.has(value)) next.delete(value);
    else next.add(value);
    setter(next);
  };

  const resetFilters = () => {
    setSearch('');
    setTypeFilter(new Set(ALL_TYPES));
    setRelFilter(new Set(ALL_RELATIONS));
    setRiskMin(0);
    onSelect(null);
  };

  if ((fullGraph.loading && !fullGraph.data) || (cases.loading && !cases.data)) {
    return (
      <div className="space-y-4">
        <SkeletonBlock className="h-12 w-full" />
        <SkeletonBlock className="h-[70vh] w-full" />
      </div>
    );
  }
  if (fullGraph.error && !fullGraph.data) return <ErrorState message={fullGraph.error} onRetry={fullGraph.reload} />;
  if (!graph) return <Loading />;

  return (
    <div className="grid gap-4 xl:grid-cols-[300px_1fr_330px]">
      {/* LEFT: filters */}
      <div className="space-y-4">
        <Card>
          <label className="label">Focus network</label>
          <select
            className="input"
            value={focusCase ?? ''}
            onChange={(e) => {
              const v = e.target.value;
              const next = new URLSearchParams();
              if (v) next.set('focus', v);
              setParams(next, { replace: true });
              onSelect(null);
            }}
          >
            <option value="">Full marketplace network</option>
            {cases.data
              ?.slice()
              .sort((a, b) => b.detectedAt.localeCompare(a.detectedAt))
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.id} · Risk {c.risk} ({c.status.replace(/_/g, ' ')})
                </option>
              ))}
          </select>

          <div className="relative mt-3">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              className="input !pl-9"
              placeholder="Search nodes (e.g. S-1042)…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="mt-4 flex items-center justify-between">
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              <Filter className="h-3.5 w-3.5" /> Entity types
            </p>
            <span className="text-[11px] text-slate-400">{typeFilter.size}/{ALL_TYPES.length}</span>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {ALL_TYPES.map((t) => {
              const meta = TYPE_META[t as keyof typeof TYPE_META];
              return (
                <button
                  key={t}
                  onClick={() => toggleSet(typeFilter, t, setTypeFilter)}
                  className={clsx(
                    'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 transition-all',
                    typeFilter.has(t) ? '' : 'opacity-35 grayscale'
                  )}
                  style={{
                    backgroundColor: `${meta.color}16`,
                    color: meta.color,
                    boxShadow: `inset 0 0 0 1px ${meta.color}44`
                  }}
                >
                  <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: meta.color }} />
                  {meta.label}
                </button>
              );
            })}
          </div>

          <p className="mt-4 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Min risk</p>
          <div className="mt-1.5 flex items-center gap-3">
            <input
              type="range"
              min={0}
              max={95}
              step={5}
              value={riskMin}
              onChange={(e) => setRiskMin(Number(e.target.value))}
              className="w-full accent-brand-600"
            />
            <span className="w-10 shrink-0 text-right text-sm font-bold tabular-nums text-slate-700 dark:text-slate-200">{riskMin}</span>
          </div>

          <p className="mt-4 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Relationships</p>
          <div className="mt-2 space-y-1">
            {ALL_RELATIONS.map((r) => (
              <button
                key={r}
                onClick={() => toggleSet(relFilter, r, setRelFilter)}
                className={clsx(
                  'flex w-full items-center gap-2 rounded-md px-2 py-1 text-left text-xs font-semibold transition-opacity',
                  relFilter.has(r) ? 'text-slate-700 dark:text-slate-200' : 'text-slate-400 opacity-40'
                )}
              >
                <span
                  className="h-0.5 w-6 shrink-0"
                  style={{
                    backgroundColor: EDGE_STYLES[r as keyof typeof EDGE_STYLES].color,
                    borderTop: EDGE_STYLES[r as keyof typeof EDGE_STYLES].dashed ? `2px dotted ${EDGE_STYLES[r as keyof typeof EDGE_STYLES].color}` : undefined,
                    height: EDGE_STYLES[r as keyof typeof EDGE_STYLES].dashed ? 0 : 2
                  }}
                />
                {r.replace(/_/g, ' ').toLowerCase()}
              </button>
            ))}
          </div>

          <button onClick={resetFilters} className="btn-secondary mt-4 w-full">
            <RotateCcw className="h-4 w-4" /> Reset view
          </button>
        </Card>

        {focusCase && (
          <button onClick={() => navigate(`/agents?case=${focusCase}&auto=1`)} className="btn-primary w-full">
            <CircuitBoard className="h-4 w-4" /> Investigate this network
          </button>
        )}

        <Card>
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Legend</p>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
            {Object.entries(TYPE_META).map(([t, m]) => (
              <span key={t} className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: m.color }} />
                {m.label}
              </span>
            ))}
          </div>
          <p className="mt-3 border-t border-slate-100 pt-2.5 text-[11px] leading-relaxed text-slate-400 dark:border-slate-800">
            Colored rings mark elevated risk (≥60 HIGH / ≥80 CRITICAL). Dashed edges are shared-infrastructure or abuse signals.
          </p>
        </Card>
      </div>

      {/* CENTER: graph */}
      <div className="min-w-0">
        <ForceGraph
          nodes={graph.nodes}
          edges={graph.edges}
          selectedId={selected}
          onSelect={onSelect}
          onNodeDoubleClick={(id) => navigate(`/graph?${focusCase ? `focus=${focusCase}&` : ''}select=${id}`)}
          className="h-[calc(100vh-190px)] min-h-[520px]"
        />
        <p className="mt-2 flex items-center gap-3 px-1 text-[11px] text-slate-400">
          <span><Crosshair className="mr-1 inline h-3 w-3" />Click a node to investigate</span>
          <span>· Scroll to zoom · drag background to pan · drag nodes to rearrange</span>
          <span className="ml-auto tabular-nums">{graph.nodes.length} nodes · {graph.edges.length} edges rendered</span>
        </p>
      </div>

      {/* RIGHT: entity panel */}
      <div className="xl:sticky xl:top-20 xl:self-start">
        <Card className="max-h-[calc(100vh-190px)] overflow-y-auto">
          {!selected && (
            <div className="py-10 text-center">
              <Crosshair className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-600" />
              <p className="mt-3 text-sm font-bold text-slate-700 dark:text-slate-200">No entity selected</p>
              <p className="mx-auto mt-1 max-w-52 text-xs text-slate-400">
                Click any node in the graph to inspect its relationships, risk signals and linked cases.
              </p>
              <div className="mt-5 rounded-xl bg-slate-50 p-3.5 text-left dark:bg-slate-800/50">
                <p className="text-xs font-bold text-slate-700 dark:text-slate-200">Try clicking:</p>
                <ul className="mt-1.5 space-y-1 text-xs text-slate-500 dark:text-slate-400">
                  <li>• <b>S-1042</b> — critical seller of the flagship ring</li>
                  <li>• <b>C-1001</b> — highest-risk customer account</li>
                  <li>• <b>A-88</b> / <b>DEV-72</b> / <b>IP-221</b> — shared infrastructure</li>
                  <li>• <b>DP-221</b> — anomalous delivery partner</li>
                </ul>
              </div>
            </div>
          )}

          {selected && detailLoading && <Loading label="Loading entity…" />}
          {selected && !detailLoading && detail && (
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <ActorBadge type={detail.entity.type} />
                  <h3 className="mt-1.5 text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                    {TYPE_META[detail.entity.type].label} {detail.entity.id}
                  </h3>
                  {detail.entity.city && <p className="text-xs text-slate-400">{detail.entity.city}</p>}
                </div>
                <RiskBadge risk={detail.entity.risk} size="lg" />
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/50">
                  <dt className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Connections</dt>
                  <dd className="text-lg font-extrabold tabular-nums text-slate-900 dark:text-white">{detail.connections.length}</dd>
                </div>
                <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/50">
                  <dt className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Linked cases</dt>
                  <dd className="text-lg font-extrabold tabular-nums text-slate-900 dark:text-white">{detail.entity.caseIds.length}</dd>
                </div>
              </dl>

              {detail.activity.length > 0 && (
                <div className="mt-3">
                  <p className="label">Last activity</p>
                  <ul className="space-y-1 text-xs text-slate-500 dark:text-slate-400">
                    {detail.activity.map((a, i) => (
                      <li key={i}>• {a}</li>
                    ))}
                    <li className="font-semibold text-emerald-600 dark:text-emerald-400">• Observed today</li>
                  </ul>
                </div>
              )}

              {detail.entity.caseIds.length > 0 && (
                <div className="mt-3">
                  <p className="label">Cases</p>
                  <div className="flex flex-wrap gap-1.5">
                    {detail.entity.caseIds.map((c) => (
                      <button
                        key={c}
                        onClick={() => navigate(`/investigations/${c}`)}
                        className="rounded-md bg-brand-50 px-2 py-1 font-mono text-[11px] font-bold text-brand-700 hover:bg-brand-100 dark:bg-brand-500/10 dark:text-brand-300"
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-4">
                <p className="label">Connections</p>
                <div className="max-h-72 space-y-1 overflow-y-auto pr-1">
                  {detail.connections.map((conn) => (
                    <button
                      key={conn.edgeId}
                      onClick={() => onSelect(conn.otherId)}
                      className="group flex w-full items-center gap-2 rounded-lg border border-transparent px-2 py-1.5 text-left transition-colors hover:border-slate-200 hover:bg-slate-50 dark:hover:border-slate-700 dark:hover:bg-slate-800"
                    >
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: TYPE_META[conn.otherType as keyof typeof TYPE_META]?.color ?? '#94a3b8' }}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-mono text-xs font-bold text-slate-800 group-hover:text-brand-600 dark:text-slate-100 dark:group-hover:text-brand-400">
                          {conn.otherId}
                        </span>
                        <span className="block truncate text-[10px] text-slate-400">
                          {conn.direction === 'out' ? '→' : '←'} {conn.type.replace(/_/g, ' ').toLowerCase()}
                          {conn.suspicious && <span className="ml-1 font-bold text-rose-500">⚠</span>}
                        </span>
                      </span>
                      <span className="shrink-0 text-[11px] font-bold tabular-nums" style={{ color: conn.otherRisk >= 60 ? '#e11d48' : '#94a3b8' }}>
                        {Math.round(conn.otherRisk)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

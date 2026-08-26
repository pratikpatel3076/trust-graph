import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import clsx from 'clsx';
import { Crosshair, Maximize2, RotateCcw, Tags, ZoomIn, ZoomOut } from 'lucide-react';
import type { GraphEdge, GraphNode } from '../../types';
import { EDGE_STYLES, RISK_COLORS, TYPE_META } from '../../utils/riskui';

interface Props {
  nodes: GraphNode[];
  edges: GraphEdge[];
  selectedId?: string | null;
  onSelect?: (id: string | null) => void;
  onNodeDoubleClick?: (id: string) => void;
  className?: string;
}

interface SimNode {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
}

interface Transform {
  x: number;
  y: number;
  k: number;
}

const REPULSION = 3600;
const SPRING = 0.018;
const GRAVITY = 0.02;
const DAMPING = 0.86;

function restLength(type: string): number {
  if (type.startsWith('SHARED_')) return 60;
  if (type === 'RETURNED' || type === 'REVIEWED') return 85;
  return 120;
}

export default function ForceGraph({ nodes, edges, selectedId, onSelect, onNodeDoubleClick, className }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [, setTick] = useState(0);
  const [transform, setTransform] = useState<Transform>({ x: 0, y: 0, k: 1 });
  const [showLabels, setShowLabels] = useState(true);
  const [hover, setHover] = useState<{ id: string; cx: number; cy: number } | null>(null);

  const simRef = useRef<Map<string, SimNode>>(new Map());
  const alphaRef = useRef(1);
  const rafRef = useRef<number>(0);
  const runningRef = useRef(false);
  const dragRef = useRef<{ id: string; moved: boolean } | null>(null);
  const panRef = useRef<{ sx: number; sy: number; tx: number; ty: number; moved: boolean } | null>(null);
  const transformRef = useRef(transform);
  transformRef.current = transform;

  const nodesSig = useMemo(() => nodes.map((n) => n.id).join('|'), [nodes]);

  const ensureSim = useCallback(() => {
    const map = simRef.current;
    let idx = 0;
    const alive = new Set<string>();
    for (const n of nodes) {
      alive.add(n.id);
      if (!map.has(n.id)) {
        const angle = idx * 2.399963;
        const rad = 34 * Math.sqrt(idx + 2);
        map.set(n.id, {
          id: n.id,
          x: Math.cos(angle) * rad,
          y: Math.sin(angle) * rad,
          vx: 0,
          vy: 0
        });
      }
      idx++;
    }
    for (const key of [...map.keys()]) {
      if (!alive.has(key)) map.delete(key);
    }
  }, [nodes]);

  const fitView = useCallback(() => {
    const el = containerRef.current;
    if (!el || nodes.length === 0) return;
    const map = simRef.current;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const p of map.values()) {
      minX = Math.min(minX, p.x);
      minY = Math.min(minY, p.y);
      maxX = Math.max(maxX, p.x);
      maxY = Math.max(maxY, p.y);
    }
    const w = el.clientWidth;
    const h = el.clientHeight;
    const bw = Math.max(50, maxX - minX) + 80;
    const bh = Math.max(50, maxY - minY) + 90;
    const k = Math.min(w / bw, h / bh);
    const kk = Math.max(0.22, Math.min(1.7, k));
    const tx = w / 2 - ((minX + maxX) / 2) * kk;
    const ty = h / 2 - ((minY + maxY) / 2) * kk;
    setTransform({ x: tx, y: ty, k: kk });
  }, [nodes.length]);

  const step = useCallback(() => {
    const map = simRef.current;
    const arr = [...map.values()];
    const el = containerRef.current;
    const cx = (el?.clientWidth ?? 900) / 2;
    const cy = (el?.clientHeight ?? 600) / 2;

    for (let i = 0; i < arr.length; i++) {
      const a = arr[i];
      for (let j = i + 1; j < arr.length; j++) {
        const b = arr[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let d2 = dx * dx + dy * dy;
        if (d2 < 1) {
          dx = (i - j) * 0.7 + 0.6;
          dy = (j - i) * 0.5 + 0.4;
          d2 = dx * dx + dy * dy;
        }
        if (d2 > 340000) continue;
        const f = REPULSION / d2;
        const d = Math.sqrt(d2);
        const fx = (dx / d) * f;
        const fy = (dy / d) * f;
        a.vx -= fx * 0.01;
        a.vy -= fy * 0.01;
        b.vx += fx * 0.01;
        b.vy += fy * 0.01;
      }
    }

    const nodeMap = new Map(arr.map((p) => [p.id, p]));
    for (const e of edges) {
      const a = nodeMap.get(e.source);
      const b = nodeMap.get(e.target);
      if (!a || !b) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.max(1, Math.hypot(dx, dy));
      const rest = restLength(e.type);
      const f = SPRING * (d - rest);
      const fx = (dx / d) * f;
      const fy = (dy / d) * f;
      a.vx += fx;
      a.vy += fy;
      b.vx -= fx;
      b.vy -= fy;
    }

    for (const p of arr) {
      p.vx += (cx - p.x) * GRAVITY * 0.05;
      p.vy += (cy - p.y) * GRAVITY * 0.05;
      p.vx *= DAMPING;
      p.vy *= DAMPING;
      const speed = Math.hypot(p.vx, p.vy);
      if (speed > 14) {
        p.vx = (p.vx / speed) * 14;
        p.vy = (p.vy / speed) * 14;
      }
      p.x += p.vx;
      p.y += p.vy;
    }
  }, [edges]);

  const startLoop = useCallback(() => {
    if (runningRef.current) return;
    runningRef.current = true;
    const loop = () => {
      if (alphaRef.current > 0.015) {
        step();
        alphaRef.current *= 0.986;
        setTick((t) => (t + 1) % 1000000);
        rafRef.current = requestAnimationFrame(loop);
      } else {
        runningRef.current = false;
      }
    };
    rafRef.current = requestAnimationFrame(loop);
  }, [step]);

  useEffect(() => {
    ensureSim();
    alphaRef.current = 1;
    const first = !runningRef.current;
    startLoop();
    if (first) setTimeout(fitView, 380);
    return () => cancelAnimationFrame(rafRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodesSig]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onResize = () => fitView();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [fitView]);

  const nodeById = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const adjacency = useMemo(() => {
    const m = new Map<string, Set<string>>();
    for (const e of edges) {
      if (!m.has(e.source)) m.set(e.source, new Set());
      if (!m.has(e.target)) m.set(e.target, new Set());
      m.get(e.source)!.add(e.target);
      m.get(e.target)!.add(e.source);
    }
    return m;
  }, [edges]);

  const activeId = hover?.id ?? selectedId ?? null;
  const neighborSet = useMemo(() => {
    if (!activeId) return null;
    const s = new Set<string>([activeId]);
    adjacency.get(activeId)?.forEach((n) => s.add(n));
    return s;
  }, [activeId, adjacency]);

  const toWorld = (clientX: number, clientY: number) => {
    const el = containerRef.current!;
    const rect = el.getBoundingClientRect();
    const t = transformRef.current;
    return {
      x: (clientX - rect.left - t.x) / t.k,
      y: (clientY - rect.top - t.y) / t.k
    };
  };

  const zoomBy = (factor: number) => {
    const el = containerRef.current;
    if (!el) return;
    setTransform((t) => {
      const k = Math.max(0.18, Math.min(3.4, t.k * factor));
      const mx = el.clientWidth / 2;
      const my = el.clientHeight / 2;
      const wx = (mx - t.x) / t.k;
      const wy = (my - t.y) / t.k;
      return { k, x: mx - wx * k, y: my - wy * k };
    });
  };

  const onWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const el = containerRef.current!;
    const rect = el.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    setTransform((t) => {
      const factor = Math.exp(-e.deltaY * 0.0012);
      const k = Math.max(0.18, Math.min(3.4, t.k * factor));
      const wx = (mx - t.x) / t.k;
      const wy = (my - t.y) / t.k;
      return { k, x: mx - wx * k, y: my - wy * k };
    });
  };

  const onPointerDown = (e: React.PointerEvent) => {
    const target = e.target as SVGElement;
    const nodeG = target.closest('[data-node-id]');
    if (nodeG) {
      const id = nodeG.getAttribute('data-node-id')!;
      dragRef.current = { id, moved: false };
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } else {
      panRef.current = { sx: e.clientX, sy: e.clientY, tx: transform.x, ty: transform.y, moved: false };
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (dragRef.current) {
      const w = toWorld(e.clientX, e.clientY);
      const p = simRef.current.get(dragRef.current.id);
      if (p) {
        p.x = w.x;
        p.y = w.y;
        p.vx = 0;
        p.vy = 0;
        dragRef.current.moved = true;
        alphaRef.current = Math.max(alphaRef.current, 0.35);
        startLoop();
      }
      return;
    }
    if (panRef.current) {
      const dx = e.clientX - panRef.current.sx;
      const dy = e.clientY - panRef.current.sy;
      if (Math.abs(dx) + Math.abs(dy) > 3) panRef.current.moved = true;
      setTransform((t) => ({ ...t, x: panRef.current!.tx + dx, y: panRef.current!.ty + dy }));
    }
  };

  const onPointerUp = () => {
    if (dragRef.current) {
      if (!dragRef.current.moved) onSelect?.(dragRef.current.id);
      dragRef.current = null;
    }
    if (panRef.current) {
      if (!panRef.current.moved) onSelect?.(null);
      panRef.current = null;
    }
  };

  const resetLayout = () => {
    simRef.current.clear();
    ensureSim();
    alphaRef.current = 1;
    startLoop();
    setTimeout(fitView, 500);
  };

  const hoveredNode = hover ? nodeById.get(hover.id) : null;

  return (
    <div ref={containerRef} className={clsx('relative overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950', className)}>
      <svg
        className="h-full w-full touch-none select-none"
        onWheel={onWheel}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        style={{ cursor: panRef.current ? 'grabbing' : 'default' }}
      >
        <g transform={`translate(${transform.x},${transform.y}) scale(${transform.k})`}>
          {edges.map((e) => {
            const style = EDGE_STYLES[e.type];
            const a = simRef.current.get(e.source);
            const b = simRef.current.get(e.target);
            if (!a || !b) return null;
            const inFocus = !neighborSet || (neighborSet.has(e.source) && neighborSet.has(e.target));
            const opacity = neighborSet ? (inFocus ? 0.95 : 0.06) : e.suspicious ? 0.8 : 0.32;
            return (
              <line
                key={e.id}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={style.color}
                strokeWidth={e.suspicious ? 1.8 : 1.1}
                strokeDasharray={style.dashed ? '5 4' : undefined}
                opacity={opacity}
              />
            );
          })}

          {nodes.map((n) => {
            const p = simRef.current.get(n.id);
            if (!p) return null;
            const meta = TYPE_META[n.type];
            const riskColor = RISK_COLORS[n.level];
            const isSel = selectedId === n.id;
            const isActive = activeId === n.id;
            const dim = !!neighborSet && !neighborSet.has(n.id);
            const showLabel =
              showLabels && (transform.k >= 0.42 || n.risk >= 60 || isSel || isActive);
            return (
              <g
                key={n.id}
                data-node-id={n.id}
                opacity={dim ? 0.12 : 1}
                style={{ cursor: 'pointer' }}
                onDoubleClick={() => onNodeDoubleClick?.(n.id)}
                onMouseEnter={(ev) => setHover({ id: n.id, cx: ev.clientX, cy: ev.clientY })}
                onMouseLeave={() => setHover(null)}
                onMouseMove={(ev) => setHover({ id: n.id, cx: ev.clientX, cy: ev.clientY })}
              >
                {n.level === 'CRITICAL' && (
                  <circle cx={p.x} cy={p.y} r={meta.radius + 10} fill={riskColor} opacity={0.16} />
                )}
                {(isSel || isActive) && (
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={meta.radius + 7}
                    fill="none"
                    stroke="#6366f1"
                    strokeWidth={1.6}
                    strokeDasharray="4 3"
                  />
                )}
                <circle cx={p.x} cy={p.y} r={meta.radius} fill={meta.color} stroke="#fff" strokeWidth={1.6} />
                {n.risk >= 60 && (
                  <circle cx={p.x} cy={p.y} r={meta.radius + 3.5} fill="none" stroke={riskColor} strokeWidth={3} />
                )}
                {showLabel && (
                  <text
                    x={p.x}
                    y={p.y + meta.radius + 13}
                    textAnchor="middle"
                    fontSize={Math.max(10, 11 / Math.sqrt(transform.k))}
                    fontWeight={n.risk >= 80 ? 800 : n.risk >= 60 ? 700 : 500}
                    fill={dim ? '#94a3b8' : n.risk >= 60 ? '#0f172a' : '#475569'}
                    style={{ paintOrder: 'stroke' }}
                    stroke="#ffffffee"
                    strokeWidth={3}
                  >
                    {n.id}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      </svg>

      <div className="absolute right-3 top-3 flex flex-col gap-1 rounded-lg border border-slate-200 bg-white/95 p-1 shadow-card backdrop-blur dark:border-slate-700 dark:bg-slate-900/95">
        <GraphBtn title="Zoom in" onClick={() => zoomBy(1.25)}>
          <ZoomIn className="h-4 w-4" />
        </GraphBtn>
        <GraphBtn title="Zoom out" onClick={() => zoomBy(0.8)}>
          <ZoomOut className="h-4 w-4" />
        </GraphBtn>
        <GraphBtn title="Fit network" onClick={fitView}>
          <Maximize2 className="h-4 w-4" />
        </GraphBtn>
        <GraphBtn title="Re-run layout" onClick={resetLayout}>
          <RotateCcw className="h-4 w-4" />
        </GraphBtn>
        <GraphBtn title="Toggle labels" onClick={() => setShowLabels((s) => !s)} active={showLabels}>
          <Tags className="h-4 w-4" />
        </GraphBtn>
      </div>

      {hoveredNode && (
        <div
          className="pointer-events-none fixed z-50 max-w-56 rounded-lg border border-slate-200 bg-white/97 p-2.5 shadow-pop dark:border-slate-700 dark:bg-slate-900/97"
          style={{
            left: Math.min(hover!.cx + 14, window.innerWidth - 240),
            top: hover!.cy + 14
          }}
        >
          <p className="text-xs font-bold text-slate-900 dark:text-white">{hoveredNode.id}</p>
          <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: TYPE_META[hoveredNode.type].color }}
            />
            {TYPE_META[hoveredNode.type].label}
          </p>
          <p className="mt-1 text-[11px] font-bold" style={{ color: RISK_COLORS[hoveredNode.level] }}>
            Risk {hoveredNode.risk} · {hoveredNode.level}
          </p>
        </div>
      )}

      {nodes.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center text-sm text-slate-400">
          <span className="flex items-center gap-2">
            <Crosshair className="h-4 w-4" /> No entities match the current filters
          </span>
        </div>
      )}
    </div>
  );
}

function GraphBtn({
  children,
  onClick,
  title,
  active
}: {
  children: React.ReactNode;
  onClick: () => void;
  title: string;
  active?: boolean;
}) {
  return (
    <button
      title={title}
      onClick={onClick}
      className={clsx(
        'rounded-md p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-brand-600 dark:text-slate-400 dark:hover:bg-slate-800',
        active && 'bg-brand-50 text-brand-600 dark:bg-brand-500/15'
      )}
    >
      {children}
    </button>
  );
}

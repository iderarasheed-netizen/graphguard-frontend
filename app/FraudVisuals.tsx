'use client'

export type ScoredNode = {
  id: string
  risk_score: number
  risk_tier: 'CRITICAL' | 'ELEVATED' | 'NORMAL'
  in_volume: number
  out_volume: number
  tx_count: number
  pagerank: number
  velocity_z: number
  in_laundering_ring: boolean
  reasons: string[]
  x: number
  y: number
}

export type NetworkEdge = {
  source: string
  target: string
  total_amount: number
  count: number
  suspicious: boolean
}

export type BenfordDigit = {
  digit: number
  observed_pct: number
  expected_pct: number
}

export function TransactionNetworkGraph({
  nodes,
  edges,
  selectedId,
  onSelectNode,
}: {
  nodes: ScoredNode[]
  edges: NetworkEdge[]
  selectedId: string | null
  onSelectNode: (node: ScoredNode) => void
}) {
  if (nodes.length === 0) return null

  const width = 640
  const height = 420
  const pad = 42

  const nodeLookup = new Map(nodes.map((n) => [n.id, n]))
  const toSvgX = (xPct: number) => pad + (xPct / 100) * (width - pad * 2)
  const toSvgY = (yPct: number) => pad + (yPct / 100) * (height - pad * 2)

  return (
    <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-semibold text-slate-200">
          Directed Transaction Topology (Click Any Account Node to Inspect Forensics)
        </h3>
        <div className="flex items-center gap-3 text-[10px] text-slate-400">
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block" /> Critical / Ring
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" /> Elevated
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-400 inline-block" /> Normal
          </span>
        </div>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-[380px] bg-slate-950/70 rounded-lg border border-slate-800/80">
        <defs>
          <marker id="arrow-normal" markerWidth="6" markerHeight="6" refX="14" refY="3" orient="auto">
            <path d="M0,0 L6,3 L0,6 Z" fill="#334155" />
          </marker>
          <marker id="arrow-suspicious" markerWidth="7" markerHeight="7" refX="15" refY="3.5" orient="auto">
            <path d="M0,0 L7,3.5 L0,7 Z" fill="#f43f5e" />
          </marker>
        </defs>

        {/* Directed Edges */}
        {edges.map((edge, idx) => {
          const u = nodeLookup.get(edge.source)
          const v = nodeLookup.get(edge.target)
          if (!u || !v) return null
          return (
            <line
              key={idx}
              x1={toSvgX(u.x)}
              y1={toSvgY(u.y)}
              x2={toSvgX(v.x)}
              y2={toSvgY(v.y)}
              stroke={edge.suspicious ? '#f43f5e' : '#1e293b'}
              strokeWidth={edge.suspicious ? 2.2 : 1}
              strokeOpacity={edge.suspicious ? 0.9 : 0.65}
              markerEnd={edge.suspicious ? 'url(#arrow-suspicious)' : 'url(#arrow-normal)'}
            />
          )
        })}

        {/* Account Nodes */}
        {nodes.map((node) => {
          const cx = toSvgX(node.x)
          const cy = toSvgY(node.y)
          const isSelected = selectedId === node.id
          const fill =
            node.risk_tier === 'CRITICAL'
              ? '#f43f5e'
              : node.risk_tier === 'ELEVATED'
              ? '#fbbf24'
              : '#6366f1'
          const radius = node.risk_tier === 'CRITICAL' ? 9 : node.risk_tier === 'ELEVATED' ? 7 : 5.5

          return (
            <g
              key={node.id}
              onClick={() => onSelectNode(node)}
              className="cursor-pointer transition-transform"
            >
              {node.in_laundering_ring && (
                <circle
                  cx={cx}
                  cy={cy}
                  r={radius + 5}
                  fill="none"
                  stroke="#f43f5e"
                  strokeWidth="1.2"
                  strokeDasharray="2,2"
                />
              )}
              <circle
                cx={cx}
                cy={cy}
                r={radius}
                fill={fill}
                stroke={isSelected ? '#ffffff' : '#0f172a'}
                strokeWidth={isSelected ? 2.5 : 1.5}
              />
              {(node.risk_tier !== 'NORMAL' || isSelected) && (
                <text
                  x={cx}
                  y={cy - radius - 4}
                  textAnchor="middle"
                  fill="#e2e8f0"
                  fontSize="9"
                  fontWeight="600"
                >
                  {node.id} ({node.risk_score})
                </text>
              )}
            </g>
          )
        })}
      </svg>
    </div>
  )
}

export function BenfordChart({
  digits,
  chiSquare,
  anomalous,
}: {
  digits: BenfordDigit[]
  chiSquare: number
  anomalous: boolean
}) {
  if (digits.length === 0) return null

  return (
    <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-xs font-semibold text-slate-200">
            Benford&apos;s Law First-Digit Goodness-of-Fit (χ² Test)
          </h3>
          <p className="text-[10px] text-slate-400">
            Observed leading digits (Indigo) vs. Theoretical P(d) = log₁₀(1 + 1/d) (Emerald line)
          </p>
        </div>

        <span
          className={`text-[11px] font-semibold px-2.5 py-1 rounded-md border ${
            anomalous
              ? 'bg-rose-500/10 border-rose-500/30 text-rose-300'
              : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
          }`}
        >
          χ² = {chiSquare} {anomalous ? '(Structuring Anomaly > 15.51)' : '(Natural Fit ≤ 15.51)'}
        </span>
      </div>

      <div className="grid grid-cols-9 gap-2 items-end h-36 pt-4 px-2 bg-slate-950/60 rounded-lg border border-slate-800/80">
        {digits.map((d) => {
          const obsH = Math.min(100, (d.observed_pct / 35) * 100)
          const expH = Math.min(100, (d.expected_pct / 35) * 100)
          return (
            <div key={d.digit} className="flex flex-col items-center h-full justify-end gap-1">
              <div className="relative w-full flex justify-center items-end h-24">
                <div
                  style={{ height: `${obsH}%` }}
                  className="w-4 bg-indigo-500/80 rounded-t transition-all"
                  title={`Digit ${d.digit}: Observed ${d.observed_pct}% vs Expected ${d.expected_pct}%`}
                />
                <div
                  style={{ bottom: `${expH}%` }}
                  className="absolute w-6 h-0.5 bg-emerald-400"
                />
              </div>
              <span className="text-[10px] font-semibold text-slate-300">{d.digit}</span>
              <span className="text-[9px] text-slate-500">{d.observed_pct}%</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

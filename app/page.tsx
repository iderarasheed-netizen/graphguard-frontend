'use client'

import { useEffect, useState } from 'react'
import {
  TransactionNetworkGraph,
  BenfordChart,
  type ScoredNode,
  type NetworkEdge,
  type BenfordDigit,
} from './FraudVisuals'

type FraudAnalysisResponse = {
  summary: {
    total_accounts: number
    total_transactions: number
    total_volume: number
    critical_accounts: number
    detected_rings: string[][]
  }
  benford: {
    chi_square: number
    critical_value_05: number
    anomalous_distribution: boolean
    digits: BenfordDigit[]
  }
  nodes: ScoredNode[]
  edges: NetworkEdge[]
}

export default function GraphGuardPage() {
  const [numAccounts, setNumAccounts] = useState(36)
  const [numNormalTxs, setNumNormalTxs] = useState(160)
  const [seed, setSeed] = useState(42)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<FraudAnalysisResponse | null>(null)
  const [selectedNode, setSelectedNode] = useState<ScoredNode | null>(null)

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000'

  async function runNetworkScan(customSeed?: number) {
    setLoading(true)
    setError(null)
    const activeSeed = customSeed ?? seed
    try {
      const res = await fetch(
        `${apiUrl}/simulate-network?num_accounts=${numAccounts}&num_normal_txs=${numNormalTxs}&seed=${activeSeed}`
      )
      const json = await res.json()
      if (!res.ok) throw new Error(json.detail || 'Graph scan failed.')
      setData(json)
      if (json.nodes && json.nodes.length > 0) {
        setSelectedNode(json.nodes[0])
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to connect to GraphGuard API.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    runNetworkScan()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="max-w-7xl mx-auto px-6 py-5 flex flex-wrap items-center justify-between gap-4 border-b border-slate-900">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Ring<span className="text-rose-500">Trace</span>
          </h1>
          <p className="text-xs text-slate-400">
            Graph-Theoretic AML Fraud Ring & Anomaly Detector (Tarjan SCC + Weighted PageRank + Benford χ² Test)
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              const nextSeed = seed + 1
              setSeed(nextSeed)
              runNetworkScan(nextSeed)
            }}
            className="px-4 py-2 text-xs font-medium bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-lg text-slate-200 transition cursor-pointer"
          >
            🎲 New Random Seed (#{seed})
          </button>

          <button
            onClick={() => runNetworkScan()}
            disabled={loading}
            className="px-5 py-2.5 bg-rose-600 hover:bg-rose-500 disabled:bg-rose-600/40 text-white text-xs font-semibold rounded-xl shadow-lg shadow-rose-500/20 transition cursor-pointer"
          >
            {loading ? 'Scanning Graph Topology...' : '⚡ Scan Transaction Graph'}
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Sidebar: Network Parameters & Node Forensics */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-4 text-xs">
            <h2 className="text-sm font-semibold text-slate-200">Simulation Topology Parameters</h2>

            <div>
              <div className="flex justify-between text-slate-400 mb-1">
                <span>Network Nodes (Accounts)</span>
                <span className="text-slate-200 font-semibold">{numAccounts} Accounts</span>
              </div>
              <input
                type="range"
                min={18}
                max={60}
                step={2}
                value={numAccounts}
                onChange={(e) => setNumAccounts(Number(e.target.value))}
                className="w-full accent-rose-500 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-400 mb-1">
                <span>Background Organic Edges</span>
                <span className="text-slate-200 font-semibold">{numNormalTxs} Transfers</span>
              </div>
              <input
                type="range"
                min={60}
                max={320}
                step={20}
                value={numNormalTxs}
                onChange={(e) => setNumNormalTxs(Number(e.target.value))}
                className="w-full accent-rose-500 cursor-pointer"
              />
            </div>
          </div>

          {/* Selected Node Mathematical Forensics Card */}
          {selectedNode && (
            <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                <div>
                  <span className="text-[10px] uppercase text-slate-400">Account Forensics</span>
                  <h3 className="text-base font-bold text-slate-100">{selectedNode.id}</h3>
                </div>
                <span
                  className={`text-xs font-bold px-2.5 py-1 rounded-lg border ${
                    selectedNode.risk_tier === 'CRITICAL'
                      ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                      : selectedNode.risk_tier === 'ELEVATED'
                      ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                      : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                  }`}
                >
                  Risk: {selectedNode.risk_score}/99
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 bg-slate-950 rounded-lg border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">Inbound Volume</span>
                  <strong className="text-slate-200">${selectedNode.in_volume.toLocaleString()}</strong>
                </div>
                <div className="p-2.5 bg-slate-950 rounded-lg border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">Outbound Volume</span>
                  <strong className="text-slate-200">${selectedNode.out_volume.toLocaleString()}</strong>
                </div>
                <div className="p-2.5 bg-slate-950 rounded-lg border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">PageRank Centrality</span>
                  <strong className="text-indigo-400">{selectedNode.pagerank}</strong>
                </div>
                <div className="p-2.5 bg-slate-950 rounded-lg border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">Velocity Z-Score</span>
                  <strong className="text-amber-300">{selectedNode.velocity_z}σ</strong>
                </div>
              </div>

              <div className="space-y-1.5 pt-1">
                <span className="text-[11px] font-semibold text-slate-300">Mathematical Risk Signals:</span>
                <ul className="space-y-1 text-xs text-slate-400">
                  {selectedNode.reasons.map((r, i) => (
                    <li key={i} className="p-2 bg-slate-950/90 border border-slate-800/80 rounded">
                      • {r}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </aside>
        {/* Right Panel: KPIs, Network Graph, Benford Chart & Top Flagged Watchlist */}
        <section className="lg:col-span-8 space-y-6">
          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
              {error}
            </div>
          )}

          {data && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
                  <span className="text-[11px] text-slate-400">Detected Laundering Rings</span>
                  <p className="text-xl font-bold text-rose-400 mt-1">
                    {data.summary.detected_rings.length} Cycle(s)
                  </p>
                  <span className="text-[11px] text-slate-500">
                    Tarjan SCC (|C| ≥ 3)
                  </span>
                </div>

                <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
                  <span className="text-[11px] text-slate-400">Critical Risk Nodes</span>
                  <p className="text-xl font-bold text-amber-400 mt-1">
                    {data.summary.critical_accounts} / {data.summary.total_accounts}
                  </p>
                  <span className="text-[11px] text-slate-500">
                    Score ≥ 75 Threshold
                  </span>
                </div>

                <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
                  <span className="text-[11px] text-slate-400">Benford χ² Statistic</span>
                  <p className="text-xl font-bold text-indigo-400 mt-1">
                    {data.benford.chi_square}
                  </p>
                  <span className="text-[11px] text-slate-500">
                    Critical α=0.05: {data.benford.critical_value_05}
                  </span>
                </div>

                <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4">
                  <span className="text-[11px] text-slate-400">Total Ledger Volume</span>
                  <p className="text-xl font-bold text-slate-100 mt-1">
                    ${Math.round(data.summary.total_volume).toLocaleString()}
                  </p>
                  <span className="text-[11px] text-slate-500">
                    {data.summary.total_transactions} Directed Edges
                  </span>
                </div>
              </div>

              <TransactionNetworkGraph
                nodes={data.nodes}
                edges={data.edges}
                selectedId={selectedNode?.id ?? null}
                onSelectNode={(n) => setSelectedNode(n)}
              />

              <BenfordChart
                digits={data.benford.digits}
                chiSquare={data.benford.chi_square}
                anomalous={data.benford.anomalous_distribution}
              />

              {/* Top Flagged Accounts Watchlist */}
              <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-3">
                <h3 className="text-xs font-semibold text-slate-200 uppercase">
                  Top High-Risk Accounts (Click Row to Inspect)
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400 text-[11px]">
                        <th className="pb-2">Account</th>
                        <th className="pb-2">Tier</th>
                        <th className="pb-2">Score</th>
                        <th className="pb-2">In / Out Flow</th>
                        <th className="pb-2">PageRank</th>
                        <th className="pb-2">Primary Signal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {data.nodes.slice(0, 8).map((n) => (
                        <tr
                          key={n.id}
                          onClick={() => setSelectedNode(n)}
                          className="hover:bg-slate-800/40 cursor-pointer transition"
                        >
                          <td className="py-2 font-semibold text-slate-200">{n.id}</td>
                          <td className="py-2">
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded font-medium ${
                                n.risk_tier === 'CRITICAL'
                                  ? 'bg-rose-500/10 text-rose-400'
                                  : n.risk_tier === 'ELEVATED'
                                  ? 'bg-amber-500/10 text-amber-300'
                                  : 'bg-slate-800 text-slate-400'
                              }`}
                            >
                              {n.risk_tier}
                            </span>
                          </td>
                          <td className="py-2 font-bold text-slate-100">{n.risk_score}</td>
                          <td className="py-2 text-slate-400">
                            ${Math.round(n.in_volume / 1000)}k / ${Math.round(n.out_volume / 1000)}k
                          </td>
                          <td className="py-2 text-indigo-400">{n.pagerank}</td>
                          <td className="py-2 text-slate-300 truncate max-w-[220px]">{n.reasons[0]}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  )
}

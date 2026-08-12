'use client';

import React from 'react';
import { FunnelCounts } from '../lib/types';
import { Filter, ArrowDown, Shield, CheckCircle2, AlertTriangle, Layers, Clock, Brain } from 'lucide-react';

interface FilterFunnelProps {
  funnel: FunnelCounts;
  totalMs: number;
}

export const FilterFunnel: React.FC<FilterFunnelProps> = ({ funnel, totalMs }) => {
  const maxNodes = funnel.total_nodes || 50;

  const stages = [
    {
      key: 'total_nodes',
      label: 'TOTAL GRAPH NODES',
      count: funnel.total_nodes,
      color: 'from-slate-600 to-slate-700',
      textColor: 'text-slate-300',
      icon: Layers,
      description: 'Raw knowledge graph seed set',
    },
    {
      key: 'after_bfs',
      label: 'BFS REACHABLE NODES',
      count: funnel.after_bfs,
      color: 'from-indigo-600 to-blue-600',
      textColor: 'text-indigo-300',
      icon: Filter,
      description: 'Upward DAG walk from department entry point',
    },
    {
      key: 'after_zone2',
      label: '+ ZONE 2 INJECTED',
      count: funnel.after_zone2,
      color: 'from-blue-600 to-cyan-600',
      textColor: 'text-cyan-300',
      icon: Shield,
      description: 'Global hospital safety rules injected',
    },
    {
      key: 'after_check1',
      label: 'CHECK 1: ISOLATION',
      count: funnel.after_check1,
      color: 'from-cyan-600 to-teal-600',
      textColor: 'text-teal-300',
      icon: CheckCircle2,
      description: "org_id = user.org_id multi-tenant isolation",
    },
    {
      key: 'after_check2',
      label: 'CHECK 2: COMPLIANCE',
      count: funnel.after_check2,
      color: 'from-teal-600 to-emerald-600',
      textColor: 'text-emerald-300',
      icon: AlertTriangle,
      description: 'NOT (compliance_tags overlap blocked_tags)',
    },
    {
      key: 'after_check3',
      label: 'CHECK 3: PERMISSION',
      count: funnel.after_check3,
      color: 'from-emerald-600 to-green-600',
      textColor: 'text-green-300',
      icon: Shield,
      description: 'hierarchy_level >= ceiling_level (O(1) map)',
    },
    {
      key: 'after_check4',
      label: 'CHECK 4: TEMPORAL',
      count: funnel.after_check4,
      color: 'from-green-600 to-lime-600',
      textColor: 'text-lime-300',
      icon: Clock,
      description: "status != 'SUPERSEDED' & not expired",
    },
    {
      key: 'after_check5',
      label: 'CHECK 5: DERIVABILITY',
      count: funnel.after_check5,
      color: 'from-emerald-500 to-teal-400',
      textColor: 'text-emerald-200 font-extrabold',
      icon: Brain,
      description: 'derivability_score < 0.7 (Zero-LLM org-specific)',
    },
  ];

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-800 pb-4 gap-2">
        <div>
          <h3 className="text-xl font-extrabold text-white flex items-center gap-2">
            <Filter className="w-5 h-5 text-emerald-400" /> Five-Check Filter Funnel
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Sequential deterministic sieve pipeline — output of Stage N is input to Stage N+1.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-emerald-950/60 border border-emerald-500/30 px-3.5 py-1.5 rounded-xl">
          <Clock className="w-4 h-4 text-emerald-400" />
          <span className="text-xs text-slate-300">Total Latency:</span>
          <span className="text-sm font-extrabold text-emerald-400">{totalMs} ms</span>
        </div>
      </div>

      {/* Funnel Stage Bars */}
      <div className="space-y-3.5">
        {stages.map((stage, idx) => {
          const pct = Math.max(8, Math.round((stage.count / maxNodes) * 100));
          const prevCount = idx > 0 ? stages[idx - 1].count : maxNodes;
          const dropCount = prevCount - stage.count;
          const Icon = stage.icon;

          return (
            <div key={stage.key} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 font-bold text-slate-200">
                  <Icon className={`w-4 h-4 ${stage.textColor}`} />
                  <span>{stage.label}</span>
                  <span className="text-[10px] text-slate-400 font-normal hidden sm:inline">
                    ({stage.description})
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {idx > 0 && dropCount > 0 && (
                    <span className="text-[10px] text-rose-400 font-semibold bg-rose-950/50 border border-rose-500/20 px-2 py-0.5 rounded-full">
                      -{dropCount} filtered
                    </span>
                  )}
                  <span className={`text-sm font-extrabold ${stage.textColor}`}>
                    {stage.count} <span className="text-[10px] text-slate-500 font-normal">nodes</span>
                  </span>
                </div>
              </div>

              {/* Animated Bar */}
              <div className="h-4 bg-slate-950 rounded-lg overflow-hidden border border-slate-800/80 p-0.5 relative">
                <div
                  className={`h-full rounded-md bg-gradient-to-r ${stage.color} transition-all duration-700 shadow-lg`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Summary Footer */}
      <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-slate-300">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
          Candidate reduction efficiency:
          <span className="font-extrabold text-white">
            {Math.round(((maxNodes - funnel.after_check5) / maxNodes) * 100)}% filtered out
          </span>
        </div>
        <div className="text-slate-400">
          Final Candidate Set: <span className="font-extrabold text-emerald-400 text-sm">{funnel.after_check5} nodes</span>
        </div>
      </div>
    </div>
  );
};

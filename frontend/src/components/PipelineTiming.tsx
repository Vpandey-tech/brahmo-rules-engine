'use client';

import React from 'react';
import { PipelineTiming } from '../lib/types';
import { Clock, Zap, Cpu, Activity } from 'lucide-react';

interface PipelineTimingProps {
  timing: PipelineTiming;
}

export const PipelineTimingBreakdown: React.FC<PipelineTimingProps> = ({ timing }) => {
  const stages = [
    { label: 'Permission Compiler', ms: timing.permission_compile_ms, color: 'text-indigo-400' },
    { label: 'BFS Traversal', ms: timing.bfs_ms, color: 'text-blue-400' },
    { label: 'Zone 2 Injector', ms: timing.zone2_inject_ms, color: 'text-cyan-400' },
    { label: 'Check 1: Isolation', ms: timing.check1_isolation_ms, color: 'text-teal-400' },
    { label: 'Check 2: Compliance', ms: timing.check2_compliance_ms, color: 'text-emerald-400' },
    { label: 'Check 3: Permission', ms: timing.check3_permission_ms, color: 'text-green-400' },
    { label: 'Check 4: Temporal', ms: timing.check4_temporal_ms, color: 'text-lime-400' },
    { label: 'Check 5: Derivability', ms: timing.check5_derivability_ms, color: 'text-emerald-300' },
  ];

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <h3 className="text-lg font-extrabold text-white flex items-center gap-2">
          <Activity className="w-5 h-5 text-emerald-400" /> Pipeline Latency Breakdown
        </h3>
        <span className="text-xs bg-emerald-950 text-emerald-400 border border-emerald-500/30 px-3 py-1 rounded-full font-extrabold">
          Total: {timing.total_ms} ms (Target &lt; 500ms)
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {stages.map((stage) => (
          <div key={stage.label} className="bg-slate-950/80 p-3 rounded-xl border border-slate-800 space-y-1">
            <span className="text-[10px] text-slate-400 font-semibold uppercase block truncate">
              {stage.label}
            </span>
            <span className={`text-sm font-extrabold ${stage.color}`}>
              {stage.ms} ms
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

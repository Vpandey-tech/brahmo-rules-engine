'use client';

import React, { useState, useEffect } from 'react';
import { User, CandidateSetResponse } from '../lib/types';
import { comparePipeline } from '../lib/api';
import { Users, Shield, CheckCircle, Clock, Lock, Sparkles } from 'lucide-react';

interface ComparisonViewProps {
  users: User[];
}

export const ComparisonView: React.FC<ComparisonViewProps> = ({ users }) => {
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>(['U-PRIYA', 'U-VIKRAM', 'U-SURESH']);
  const [comparisonResults, setComparisonResults] = useState<CandidateSetResponse[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const loadComparison = async () => {
    setIsLoading(true);
    try {
      const data = await comparePipeline(selectedUserIds, true);
      setComparisonResults(data);
    } catch (err) {
      console.error('Comparison error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadComparison();
  }, [selectedUserIds]);

  const toggleUserSelection = (uid: string) => {
    if (selectedUserIds.includes(uid)) {
      if (selectedUserIds.length > 1) {
        setSelectedUserIds(selectedUserIds.filter((id) => id !== uid));
      }
    } else {
      if (selectedUserIds.length < 3) {
        setSelectedUserIds([...selectedUserIds, uid]);
      }
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-800 pb-4 gap-4">
        <div>
          <h3 className="text-xl font-extrabold text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-400" /> Same Graph, Different Users Comparison
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Demonstrates deterministic per-user permission filtering and Silent Exclusion.
          </p>
        </div>

        {/* Selector pills */}
        <div className="flex flex-wrap gap-2">
          {users.map((u) => {
            const isSelected = selectedUserIds.includes(u.id);
            return (
              <button
                key={u.id}
                onClick={() => toggleUserSelection(u.id)}
                className={`text-xs px-3 py-1.5 rounded-xl border transition-all ${
                  isSelected
                    ? 'bg-indigo-950 border-indigo-500 text-indigo-200 font-bold shadow-indigo-500/20'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                {u.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Comparison Grid */}
      {isLoading ? (
        <div className="py-12 text-center text-slate-400 text-sm font-semibold animate-pulse">
          Computing multi-user permission matrix...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {comparisonResults.map((res) => {
            const userObj = users.find((u) => u.id === res.user);
            const candidates = res.candidate_set || [];
            const depts = new Set(candidates.map((c) => c.department).filter(Boolean));
            const hasMNPI = candidates.some((c) => c.compliance_tags?.includes('MNPI'));
            const hasCardio = depts.has('cardiology');

            return (
              <div
                key={res.user}
                className="bg-slate-950/80 border border-slate-800 rounded-xl p-5 space-y-4 shadow-xl flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <div>
                      <h4 className="text-base font-extrabold text-white">{res.user_name}</h4>
                      <span className="text-xs text-indigo-400 font-bold">{res.role} • Level {res.ceiling_level}</span>
                    </div>
                    <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-amber-400">
                      {userObj?.department}
                    </span>
                  </div>

                  {/* Funnel Metrics */}
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                      <span className="text-[10px] text-slate-500 block uppercase">BFS Reach</span>
                      <span className="text-sm font-extrabold text-indigo-300">{res.funnel?.after_bfs} nodes</span>
                    </div>

                    <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                      <span className="text-[10px] text-slate-500 block uppercase">Candidate Set</span>
                      <span className="text-sm font-extrabold text-emerald-400">{res.funnel?.after_check5} nodes</span>
                    </div>
                  </div>

                  {/* Accessible / Filtered Indicators */}
                  <div className="space-y-2 text-xs pt-1">
                    <div className="flex items-center gap-2">
                      <span className={hasCardio ? 'text-emerald-400' : 'text-rose-400 font-bold'}>
                        {hasCardio ? '✓ Cardiology nodes visible' : '✗ Cardiology nodes invisible'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className={hasMNPI ? 'text-emerald-400 font-bold' : 'text-slate-400'}>
                        {hasMNPI ? '✓ MNPI budget nodes visible' : '✗ MNPI budget nodes excluded'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-slate-400">
                      <span>✓ Zone 2 Global Safety rules active</span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
                  <span>Latency: <strong className="text-slate-300">{res.pipeline_timing?.total_ms} ms</strong></span>
                  <span className="text-emerald-400 font-semibold">Zero-LLM</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

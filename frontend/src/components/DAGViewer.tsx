'use client';

import React, { useState } from 'react';
import { HierarchyLevel, AnnotatedCandidateNode } from '../lib/types';
import { GitBranch, Shield, Layers, CheckCircle2, Lock, Eye, ArrowUpRight } from 'lucide-react';

interface DAGViewerProps {
  hierarchy: HierarchyLevel[];
  candidateSet: AnnotatedCandidateNode[];
  entryPointId: string;
}

export const DAGViewer: React.FC<DAGViewerProps> = ({ hierarchy, candidateSet, entryPointId }) => {
  const [selectedLevelId, setSelectedLevelId] = useState<string | null>(null);

  const candidateLevelIds = new Set(candidateSet.map((c) => c.hierarchy_level_id));
  const candidateNodeMap = new Map<string, AnnotatedCandidateNode[]>();

  candidateSet.forEach((node) => {
    const list = candidateNodeMap.get(node.hierarchy_level_id) || [];
    list.push(node);
    candidateNodeMap.set(node.hierarchy_level_id, list);
  });

  // Group hierarchy levels by level number
  const levelsByNumber: { [level: number]: HierarchyLevel[] } = {};
  hierarchy.forEach((hl) => {
    const num = hl.level_number;
    if (!levelsByNumber[num]) levelsByNumber[num] = [];
    levelsByNumber[num].push(hl);
  });

  const sortedLevelNumbers = Object.keys(levelsByNumber)
    .map(Number)
    .sort((a, b) => a - b);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-800 pb-4 gap-2">
        <div>
          <h3 className="text-xl font-extrabold text-white flex items-center gap-2">
            <GitBranch className="w-5 h-5 text-indigo-400" /> Hierarchy DAG & Traversal Reach
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Upward walking tree structure. Highlighted nodes indicate surviving candidate set.
          </p>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-3 text-xs bg-slate-950/80 p-2.5 rounded-xl border border-slate-800">
          <span className="flex items-center gap-1.5 font-semibold text-emerald-400">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" /> Reachable & Surviving
          </span>
          <span className="flex items-center gap-1.5 font-semibold text-indigo-400">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-400" /> Zone 2 Global
          </span>
          <span className="flex items-center gap-1.5 font-semibold text-amber-400">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> Entry Point
          </span>
          <span className="flex items-center gap-1.5 font-semibold text-slate-500">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-700" /> Filtered / Unreachable
          </span>
        </div>
      </div>

      {/* DAG Tree Visualization */}
      <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
        {sortedLevelNumbers.map((levelNum) => {
          const hlGroup = levelsByNumber[levelNum];
          return (
            <div key={levelNum} className="flex flex-col sm:flex-row sm:items-center gap-4 bg-slate-950/50 p-3 rounded-xl border border-slate-800/80">
              <div className="w-24 shrink-0 flex items-center gap-1.5 font-extrabold text-xs text-slate-400 uppercase tracking-wider">
                <Layers className="w-3.5 h-3.5 text-slate-500" /> Level {levelNum}
              </div>

              <div className="flex flex-wrap gap-2.5 flex-1">
                {hlGroup.map((hl) => {
                  const isEntryPoint = hl.id === entryPointId;
                  const isZone2 = hl.zone === 2;
                  const survivingNodesAtLevel = candidateNodeMap.get(hl.id) || [];
                  const hasSurviving = survivingNodesAtLevel.length > 0;
                  const isSelected = selectedLevelId === hl.id;

                  let borderStyle = 'border-slate-800 bg-slate-900/60 text-slate-400';
                  if (isEntryPoint) {
                    borderStyle = 'border-amber-500/80 bg-amber-950/40 text-amber-200 shadow-amber-500/10 font-bold';
                  } else if (hasSurviving) {
                    borderStyle = 'border-emerald-500/60 bg-emerald-950/40 text-emerald-200 shadow-emerald-500/10 font-semibold';
                  } else if (isZone2) {
                    borderStyle = 'border-indigo-500/60 bg-indigo-950/40 text-indigo-200 shadow-indigo-500/10 font-semibold';
                  }

                  return (
                    <button
                      key={hl.id}
                      onClick={() => setSelectedLevelId(isSelected ? null : hl.id)}
                      className={`text-xs px-3.5 py-2 rounded-xl border transition-all flex items-center gap-2 ${borderStyle} ${
                        isSelected ? 'ring-2 ring-emerald-400' : ''
                      }`}
                    >
                      {isEntryPoint && <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />}
                      <span>{hl.level_name}</span>
                      {hl.department && (
                        <span className="text-[10px] uppercase opacity-60 font-mono">[{hl.department}]</span>
                      )}

                      {hasSurviving && (
                        <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500 text-slate-950">
                          {survivingNodesAtLevel.length}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Selected Hierarchy Node Details Modal / Panel */}
      {selectedLevelId && (
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between text-xs border-b border-slate-800 pb-2">
            <span className="font-extrabold text-emerald-400 flex items-center gap-1.5">
              <Eye className="w-4 h-4" /> Surviving Candidate Nodes at Level: {selectedLevelId}
            </span>
            <button
              onClick={() => setSelectedLevelId(null)}
              className="text-slate-400 hover:text-white font-bold"
            >
              ✕ Close
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-48 overflow-y-auto">
            {(candidateNodeMap.get(selectedLevelId) || []).map((node) => (
              <div key={node.id} className="bg-slate-900 border border-slate-800 p-3 rounded-lg space-y-1 text-xs">
                <div className="flex items-center justify-between font-bold text-slate-200">
                  <span>{node.title}</span>
                  <span className="text-[10px] text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded">
                    {node.type}
                  </span>
                </div>
                <p className="text-slate-400 text-[11px] line-clamp-2">{node.content}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

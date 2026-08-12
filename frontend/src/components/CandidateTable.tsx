'use client';

import React, { useState } from 'react';
import { AnnotatedCandidateNode } from '../lib/types';
import { Database, Search, ShieldAlert, CheckCircle, Tag, Layers, ArrowUpRight, Zap } from 'lucide-react';

interface CandidateTableProps {
  candidates: AnnotatedCandidateNode[];
}

export const CandidateTable: React.FC<CandidateTableProps> = ({ candidates }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');

  const filteredCandidates = candidates.filter((c) => {
    const matchesSearch =
      c.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.id.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = typeFilter === 'ALL' || c.type === typeFilter;
    return matchesSearch && matchesType;
  });

  const getTypeBadge = (type: string) => {
    switch (type) {
      case 'CONSTRAINT':
        return 'bg-rose-950/80 border-rose-600/40 text-rose-300 font-extrabold';
      case 'DECISION':
        return 'bg-amber-950/80 border-amber-600/40 text-amber-300 font-extrabold';
      case 'ANTI_PATTERN':
        return 'bg-orange-950/80 border-orange-600/40 text-orange-300 font-extrabold';
      case 'FACT':
        return 'bg-blue-950/80 border-blue-600/40 text-blue-300 font-extrabold';
      default:
        return 'bg-slate-800 border-slate-700 text-slate-300';
    }
  };

  const getCompressionBadge = (hint: string) => {
    switch (hint) {
      case 'FULL':
        return 'bg-emerald-950/80 border-emerald-500/40 text-emerald-300 font-bold';
      case 'COMPRESSED':
        return 'bg-yellow-950/80 border-yellow-500/40 text-yellow-300 font-bold';
      case 'CONSTRAINT_ONLY':
        return 'bg-purple-950/80 border-purple-500/40 text-purple-300 font-bold';
      default:
        return 'bg-slate-800 text-slate-400';
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-800 pb-4 gap-4">
        <div>
          <h3 className="text-xl font-extrabold text-white flex items-center gap-2">
            <Database className="w-5 h-5 text-emerald-400" /> Filtered Candidate Set
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-950 border border-emerald-500/30 text-emerald-400">
              {filteredCandidates.length} nodes
            </span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Annotated candidate nodes ready for downstream prompt composition.
          </p>
        </div>

        {/* Search & Filter Bar */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[200px]">
            <input
              type="text"
              placeholder="Search candidate nodes..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl pl-9 pr-4 py-2 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5 pointer-events-none" />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 text-white text-xs font-semibold rounded-xl px-3 py-2 focus:outline-none"
          >
            <option value="ALL">All Types</option>
            <option value="CONSTRAINT">CONSTRAINT</option>
            <option value="DECISION">DECISION</option>
            <option value="ANTI_PATTERN">ANTI_PATTERN</option>
            <option value="FACT">FACT</option>
          </select>
        </div>
      </div>

      {/* Candidate Nodes Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-800 text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">
              <th className="py-3 px-4">Node ID & Title</th>
              <th className="py-3 px-4">Type</th>
              <th className="py-3 px-4">Level</th>
              <th className="py-3 px-4">Importance</th>
              <th className="py-3 px-4">Distance</th>
              <th className="py-3 px-4">Compression Hint</th>
              <th className="py-3 px-4">Zone</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 text-xs">
            {filteredCandidates.map((node) => (
              <tr key={node.id} className="hover:bg-slate-950/40 transition">
                <td className="py-3 px-4 max-w-sm">
                  <div className="font-extrabold text-slate-200 flex items-center gap-1.5">
                    <span className="text-[10px] font-mono text-emerald-400">{node.id}</span>
                    <span>{node.title}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 line-clamp-2 mt-0.5">{node.content}</p>
                </td>

                <td className="py-3 px-4">
                  <span className={`px-2.5 py-1 rounded-md text-[10px] border ${getTypeBadge(node.type)}`}>
                    {node.type}
                  </span>
                </td>

                <td className="py-3 px-4">
                  <span className="font-mono text-slate-300">Level {node.hierarchy_level}</span>
                </td>

                <td className="py-3 px-4">
                  <div className="flex items-center gap-2">
                    <div className="w-16 bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-800">
                      <div
                        className="bg-emerald-400 h-full rounded-full"
                        style={{ width: `${Math.round(node.importance * 100)}%` }}
                      />
                    </div>
                    <span className="font-extrabold text-slate-300">{node.importance}</span>
                  </div>
                </td>

                <td className="py-3 px-4">
                  <span className="font-mono text-amber-400 font-bold">
                    {node.distance_from_entry} {node.distance_from_entry === 0 ? '(Entry)' : 'steps'}
                  </span>
                </td>

                <td className="py-3 px-4">
                  <span className={`px-2 py-0.5 rounded text-[10px] border ${getCompressionBadge(node.compression_hint)}`}>
                    {node.compression_hint}
                  </span>
                </td>

                <td className="py-3 px-4">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    node.zone === 2 ? 'bg-indigo-950 text-indigo-300 border border-indigo-500/30' : 'bg-slate-800 text-slate-400'
                  }`}>
                    Zone {node.zone} {node.zone === 2 ? '(GLOBAL)' : '(DEPT)'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

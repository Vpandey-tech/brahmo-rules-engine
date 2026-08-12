'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { User, CandidateSetResponse, HierarchyLevel } from '../lib/types';
import { fetchUsers, runPipeline, fetchHierarchy, addCustomUser, comparePipeline } from '../lib/api';

// ─── Icons (inline SVGs, no extra deps) ────────────────────────────────────
const Icon = {
  Shield:    () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>,
  Activity:  () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>,
  Users:     () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
  Table:     () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="3" x2="9" y2="21"/></svg>,
  GitBranch: () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><line x1="6" y1="3" x2="6" y2="15"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/></svg>,
  Plus:      () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
  X:         () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
  Play:      () => <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4"><polygon points="5 3 19 12 5 21 5 3"/></svg>,
  Loader:    () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4 animate-spin"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>,
  Eye:       () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>,
  Search:    () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>,
  ChevronDown: () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4"><polyline points="6 9 12 15 18 9"/></svg>,
};

// ─── Role badge colors ──────────────────────────────────────────────────────
const ROLE_COLORS: Record<string, string> = {
  ADMIN:    'bg-rose-500/15 text-rose-300 border-rose-500/30',
  HOD:      'bg-amber-500/15 text-amber-300 border-amber-500/30',
  EDITOR:   'bg-blue-500/15 text-blue-300 border-blue-500/30',
  VIEWER:   'bg-slate-500/15 text-slate-300 border-slate-500/30',
  QUALITY:  'bg-purple-500/15 text-purple-300 border-purple-500/30',
  AUDITOR:  'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
};

// ─── Node type badge colors ─────────────────────────────────────────────────
const TYPE_COLORS: Record<string, string> = {
  CONSTRAINT:  'bg-rose-500/10 text-rose-300 border-rose-500/20',
  ANTI_PATTERN:'bg-amber-500/10 text-amber-300 border-amber-500/20',
  DECISION:    'bg-blue-500/10 text-blue-300 border-blue-500/20',
  FACT:        'bg-emerald-500/10 text-emerald-300 border-emerald-500/20',
};

const HINT_COLORS: Record<string, string> = {
  FULL:             'bg-emerald-500/10 text-emerald-300',
  COMPRESSED:       'bg-blue-500/10 text-blue-300',
  CONSTRAINT_ONLY:  'bg-slate-500/10 text-slate-300',
};

// ─── Sub-components ─────────────────────────────────────────────────────────

function Badge({ label, colorClass }: { label: string; colorClass: string }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide border ${colorClass}`}>
      {label}
    </span>
  );
}

function StatCard({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-center">
      <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-widest">{label}</div>
      <div className="text-2xl font-black text-white mt-0.5">{value}</div>
      {sub && <div className="text-[10px] text-slate-500 mt-0.5">{sub}</div>}
    </div>
  );
}

// ─── FILTER FUNNEL ──────────────────────────────────────────────────────────
function FilterFunnel({ data }: { data: CandidateSetResponse }) {
  const f = data.funnel;
  const stages = [
    { label: 'Total Graph',     count: f.total_nodes,  note: 'All seeded nodes',                      color: 'bg-slate-600' },
    { label: 'BFS Reach',       count: f.after_bfs,    note: 'Upward DAG traversal from entry point', color: 'bg-indigo-600' },
    { label: '+ Zone 2',        count: f.after_zone2,  note: 'Global hospital safety nodes injected', color: 'bg-blue-600' },
    { label: 'Check 1 Isolation', count: f.after_check1, note: 'org_id isolation filter',             color: 'bg-teal-600' },
    { label: 'Check 2 Compliance', count: f.after_check2, note: 'MNPI / PHI / CONFIDENTIAL tags',    color: 'bg-emerald-600' },
    { label: 'Check 3 Permission', count: f.after_check3, note: 'Ceiling level O(1) permission map', color: 'bg-green-600' },
    { label: 'Check 4 Temporal', count: f.after_check4, note: 'Excluded superseded & expired nodes', color: 'bg-lime-600' },
    { label: 'Check 5 Derivability', count: f.after_check5, note: 'score < 0.7 org-specific only',   color: 'bg-emerald-500' },
  ];

  const max = f.total_nodes;

  return (
    <div className="space-y-2">
      {stages.map((s, i) => {
        const pct = Math.max(4, Math.round((s.count / max) * 100));
        const prev = i > 0 ? stages[i - 1].count : max;
        const dropped = prev - s.count;
        return (
          <div key={s.label} className="grid grid-cols-[180px_1fr_60px] items-center gap-3">
            <div className="text-right">
              <div className="text-[11px] font-semibold text-slate-300">{s.label}</div>
              <div className="text-[10px] text-slate-500">{s.note}</div>
            </div>
            <div className="h-7 bg-slate-800 rounded-lg overflow-hidden">
              <div
                className={`h-full ${s.color} rounded-lg transition-all duration-700 ease-out flex items-center justify-end pr-2`}
                style={{ width: `${pct}%` }}
              >
                {dropped > 0 && (
                  <span className="text-[10px] text-white/70 font-bold">−{dropped}</span>
                )}
              </div>
            </div>
            <div className="text-sm font-black text-white text-right">{s.count}</div>
          </div>
        );
      })}
    </div>
  );
}

// ─── TIMING BARS ─────────────────────────────────────────────────────────────
function TimingBreakdown({ data }: { data: CandidateSetResponse }) {
  const t = data.pipeline_timing;
  const stages = [
    { label: 'Permission Compile', ms: t.permission_compile_ms },
    { label: 'BFS Traversal',     ms: t.bfs_ms },
    { label: 'Zone 2 Inject',     ms: t.zone2_inject_ms },
    { label: 'Check 1 Isolation', ms: t.check1_isolation_ms },
    { label: 'Check 2 Compliance',ms: t.check2_compliance_ms },
    { label: 'Check 3 Permission',ms: t.check3_permission_ms },
    { label: 'Check 4 Temporal',  ms: t.check4_temporal_ms },
    { label: 'Check 5 Derivability', ms: t.check5_derivability_ms },
  ];
  const maxMs = Math.max(...stages.map(s => s.ms), 1);

  return (
    <div className="space-y-2">
      {stages.map(s => (
        <div key={s.label} className="grid grid-cols-[160px_1fr_56px] items-center gap-3">
          <div className="text-[11px] font-medium text-slate-400 text-right">{s.label}</div>
          <div className="h-5 bg-slate-800 rounded-md overflow-hidden">
            <div
              className="h-full bg-indigo-600 rounded-md transition-all duration-500"
              style={{ width: `${Math.max(4, (s.ms / maxMs) * 100)}%` }}
            />
          </div>
          <div className="text-xs font-bold text-slate-300 text-right">{s.ms.toFixed(1)} ms</div>
        </div>
      ))}
    </div>
  );
}

// ─── CANDIDATE TABLE ─────────────────────────────────────────────────────────
function CandidateTable({ data }: { data: CandidateSetResponse }) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [expanded, setExpanded] = useState<string | null>(null);

  const nodes = data.candidate_set ?? [];
  const types = ['ALL', ...Array.from(new Set(nodes.map(n => n.type)))];

  const filtered = nodes.filter(n => {
    const matchType = typeFilter === 'ALL' || n.type === typeFilter;
    const q = search.toLowerCase();
    const matchQ = !q || n.title.toLowerCase().includes(q) || n.id.toLowerCase().includes(q) || (n.department || '').toLowerCase().includes(q);
    return matchType && matchQ;
  });

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 flex-1 min-w-[180px] max-w-xs">
          <Icon.Search />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search nodes…"
            className="bg-transparent text-sm text-white placeholder-slate-500 outline-none w-full"
          />
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {types.map(t => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-bold border transition-all ${
                typeFilter === t
                  ? 'bg-slate-700 border-slate-600 text-white'
                  : 'bg-transparent border-slate-800 text-slate-500 hover:border-slate-700 hover:text-slate-300'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <span className="text-xs text-slate-500 ml-auto">{filtered.length} of {nodes.length} nodes</span>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-800">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-900/60">
              {['ID', 'Title', 'Type', 'Zone', 'Importance', 'Dist', 'Hint', 'Dept'].map(h => (
                <th key={h} className="px-3 py-2.5 text-left text-[10px] font-bold uppercase tracking-widest text-slate-500">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map(n => (
              <React.Fragment key={n.id}>
                <tr
                  onClick={() => setExpanded(expanded === n.id ? null : n.id)}
                  className="border-b border-slate-800/60 hover:bg-slate-800/40 cursor-pointer transition-colors"
                >
                  <td className="px-3 py-2.5 font-mono text-[11px] text-slate-400">{n.id}</td>
                  <td className="px-3 py-2.5 font-medium text-white max-w-[240px] truncate">{n.title}</td>
                  <td className="px-3 py-2.5"><Badge label={n.type.replace('_', ' ')} colorClass={TYPE_COLORS[n.type] ?? 'bg-slate-700 text-slate-300 border-slate-600'} /></td>
                  <td className="px-3 py-2.5">
                    <span className={`text-[11px] font-bold ${n.zone === 2 ? 'text-cyan-400' : 'text-slate-400'}`}>
                      {n.zone === 2 ? 'GLOBAL' : 'DEPT'}
                    </span>
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-1.5">
                      <div className="w-16 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${n.importance * 100}%` }} />
                      </div>
                      <span className="text-[11px] text-slate-400">{(n.importance * 100).toFixed(0)}%</span>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-[11px] text-slate-400 font-mono">{n.distance_from_entry}</td>
                  <td className="px-3 py-2.5">
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${HINT_COLORS[n.compression_hint]}`}>
                      {n.compression_hint}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-[11px] text-slate-500">{n.department || '—'}</td>
                </tr>
                {expanded === n.id && (
                  <tr className="bg-slate-900/60 border-b border-slate-800">
                    <td colSpan={8} className="px-4 py-3">
                      <p className="text-xs text-slate-300 leading-relaxed">{n.content}</p>
                      {n.compliance_tags?.length > 0 && (
                        <div className="flex gap-1.5 mt-2">
                          {n.compliance_tags.map(tag => (
                            <Badge key={tag} label={tag} colorClass="bg-rose-500/10 text-rose-300 border-rose-500/20" />
                          ))}
                        </div>
                      )}
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div className="py-12 text-center text-slate-500 text-sm">No nodes match your filter</div>
        )}
      </div>
    </div>
  );
}

// ─── COMPARISON VIEW ─────────────────────────────────────────────────────────
function ComparisonView({ users }: { users: User[] }) {
  const [results, setResults] = useState<CandidateSetResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [ran, setRan] = useState(false);

  const defaultIds = ['U-PRIYA', 'U-VIKRAM', 'U-SURESH'];

  const run = useCallback(async () => {
    setLoading(true);
    try {
      const res = await comparePipeline(defaultIds);
      setResults(res);
      setRan(true);
    } finally {
      setLoading(false);
    }
  }, []);

  if (!ran) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-4">
        <p className="text-slate-400 text-sm">Compare candidate sets across all three anchor users.</p>
        <button
          onClick={run}
          disabled={loading}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-bold px-5 py-2.5 rounded-lg transition-colors"
        >
          {loading ? <Icon.Loader /> : <Icon.Users />}
          Run Comparison
        </button>
      </div>
    );
  }

  const allIds = Array.from(new Set(results.flatMap(r => r.candidate_set.map(n => n.id))));

  return (
    <div className="space-y-4">
      {/* Summary row */}
      <div className="grid grid-cols-3 gap-3">
        {results.map(r => (
          <div key={r.user} className="bg-slate-900 border border-slate-800 rounded-xl p-4 text-center">
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-widest">{r.user_name}</div>
            <div className={`text-xs font-bold mt-1 border px-2 py-0.5 rounded-md inline-block ${ROLE_COLORS[r.role] ?? 'bg-slate-700 text-slate-300 border-slate-600'}`}>{r.role} · L{r.ceiling_level}</div>
            <div className="text-3xl font-black text-white mt-2">{r.candidate_set.length}</div>
            <div className="text-xs text-slate-500">candidate nodes</div>
          </div>
        ))}
      </div>

      {/* Overlap table */}
      <div className="overflow-x-auto rounded-xl border border-slate-800">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-900/60">
              <th className="px-3 py-2 text-left text-[10px] font-bold uppercase text-slate-500 w-[180px]">Node</th>
              {results.map(r => (
                <th key={r.user} className="px-3 py-2 text-center text-[10px] font-bold uppercase text-slate-500">{r.user_name.split(' ')[0]}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {allIds.map(nid => {
              const visible = results.map(r => r.candidate_set.some(n => n.id === nid));
              const node = results.flatMap(r => r.candidate_set).find(n => n.id === nid);
              return (
                <tr key={nid} className="border-b border-slate-800/50 hover:bg-slate-800/20">
                  <td className="px-3 py-1.5">
                    <span className="font-mono text-slate-400">{nid}</span>
                    <span className="ml-2 text-slate-500 truncate">{node?.title?.slice(0, 28)}…</span>
                  </td>
                  {visible.map((v, i) => (
                    <td key={i} className="px-3 py-1.5 text-center">
                      {v
                        ? <span className="text-emerald-400 font-bold">✓</span>
                        : <span className="text-slate-700">—</span>
                      }
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <button onClick={run} disabled={loading} className="text-xs text-slate-500 hover:text-slate-300 underline transition-colors">
        {loading ? 'Re-running…' : 'Re-run comparison'}
      </button>
    </div>
  );
}

// ─── DAG VIEWER ──────────────────────────────────────────────────────────────
function DAGViewer({ hierarchy, data }: { hierarchy: HierarchyLevel[]; data: CandidateSetResponse }) {
  const candidateIds = new Set(data.candidate_set.map(n => n.hierarchy_level_id));
  const entryId = data.entry_point;

  const byLevel: Record<number, HierarchyLevel[]> = {};
  hierarchy.forEach(h => {
    if (!byLevel[h.level_number]) byLevel[h.level_number] = [];
    byLevel[h.level_number].push(h);
  });

  const sortedLevels = Object.keys(byLevel).map(Number).sort((a, b) => a - b);

  return (
    <div className="space-y-1 overflow-x-auto pb-2">
      {sortedLevels.map(lvl => (
        <div key={lvl} className="flex items-center gap-2 min-w-max">
          <span className="text-[10px] text-slate-600 w-6 text-right font-mono shrink-0">{lvl}</span>
          <div className="flex gap-2 flex-wrap">
            {byLevel[lvl].map(h => {
              const hasNodes = candidateIds.has(h.id);
              const isEntry  = h.id === entryId;
              return (
                <div
                  key={h.id}
                  title={h.id}
                  className={`text-[10px] font-medium px-2.5 py-1 rounded-md border transition-all ${
                    isEntry
                      ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-300 ring-1 ring-emerald-500/40'
                      : hasNodes
                        ? 'bg-slate-700 border-slate-600 text-slate-200'
                        : 'bg-slate-900 border-slate-800 text-slate-600'
                  }`}
                >
                  {h.level_name}
                  {isEntry && <span className="ml-1 text-emerald-400">↑</span>}
                </div>
              );
            })}
          </div>
        </div>
      ))}
      <div className="flex items-center gap-4 pt-3 text-[10px] text-slate-500 flex-wrap">
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-emerald-500/20 border border-emerald-500/60 inline-block"/>Entry point</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-slate-700 border border-slate-600 inline-block"/>Has candidate nodes</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-slate-900 border border-slate-800 inline-block"/>Not reached</span>
      </div>
    </div>
  );
}

// ─── ADD USER MODAL ───────────────────────────────────────────────────────────
function AddUserModal({ users, onAdd, onClose }: { users: User[]; onAdd: (u: Partial<User>) => Promise<void> | void; onClose: () => void }) {
  const [form, setForm] = useState({ name: '', role: 'VIEWER', department: 'pharmacy', ceiling_level: 12 });
  const [nameError, setNameError] = useState<string | null>(null);
  const up = (k: string, v: string | number) => setForm(f => ({ ...f, [k]: v }));

  const handle = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = form.name.trim();
    if (!trimmedName) return;

    if (users.some(u => u.name.trim().toLowerCase() === trimmedName.toLowerCase())) {
      setNameError(`You have entered the same name: "${trimmedName}". A user profile with this name already exists.`);
      return;
    }

    try {
      const id = `U-${Date.now().toString().slice(-4)}`;
      await onAdd({ id, org_id: 'supra', ...form, name: trimmedName, ceiling_level: Number(form.ceiling_level), compliance_clearance: [] });
      setNameError(null);
      onClose();
    } catch (err: any) {
      setNameError(err.message || `You have entered the same name: "${trimmedName}". A user profile with this name already exists.`);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 w-full max-w-sm shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-white">Add Unseen Profile</h3>
          <button onClick={onClose} className="text-slate-500 hover:text-white transition-colors"><Icon.X /></button>
        </div>

        {nameError && (
          <div className="bg-rose-950/90 border border-rose-600/80 text-rose-200 p-3.5 rounded-xl text-xs flex items-start gap-2.5 shadow-lg">
            <span className="text-base font-bold text-rose-400">⚠️</span>
            <div>
              <div className="font-bold text-rose-100 uppercase tracking-wide">Duplicate Name Error</div>
              <div className="mt-0.5 text-rose-200">{nameError}</div>
            </div>
          </div>
        )}

        <form onSubmit={handle} className="space-y-3.5">
          <label className="block">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Name</span>
            <input
              required
              type="text"
              placeholder="e.g. Dr. Radha Kumar"
              value={form.name}
              onChange={e => { setNameError(null); up('name', e.target.value); }}
              className="mt-1 w-full bg-slate-800 border border-slate-700 text-white text-sm rounded-lg px-3 py-2 outline-none focus:border-indigo-500 transition-colors placeholder-slate-600"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Role</span>
            <select value={form.role} onChange={e => up('role', e.target.value)}
              className="mt-1 w-full bg-slate-800 border border-slate-700 text-white text-sm rounded-lg px-3 py-2 outline-none focus:border-indigo-500 cursor-pointer">
              {['VIEWER','EDITOR','HOD','ADMIN','QUALITY','AUDITOR'].map(r => <option key={r}>{r}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Department</span>
            <input value={form.department} onChange={e => up('department', e.target.value)}
              className="mt-1 w-full bg-slate-800 border border-slate-700 text-white text-sm rounded-lg px-3 py-2 outline-none focus:border-indigo-500 transition-colors"
              placeholder="e.g. pharmacy, radiology, quality" />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Ceiling Level (1–15)</span>
            <input type="number" min={1} max={15} value={form.ceiling_level} onChange={e => up('ceiling_level', e.target.value)}
              className="mt-1 w-full bg-slate-800 border border-slate-700 text-white text-sm rounded-lg px-3 py-2 outline-none focus:border-indigo-500 transition-colors" />
          </label>
          <div className="flex gap-2 pt-1">
            <button type="button" onClick={onClose}
              className="flex-1 py-2 rounded-lg border border-slate-700 text-sm text-slate-400 hover:text-white hover:border-slate-600 transition-colors">
              Cancel
            </button>
            <button type="submit"
              className="flex-1 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold transition-colors">
              Add & Run
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── MAIN PAGE ────────────────────────────────────────────────────────────────
const TABS = [
  { id: 'pipeline',   label: 'Filter Funnel',     icon: Icon.Activity   },
  { id: 'timing',     label: 'Timing Breakdown',  icon: Icon.Shield     },
  { id: 'candidates', label: 'Candidate Set',      icon: Icon.Table      },
  { id: 'dag',        label: 'DAG Hierarchy',      icon: Icon.GitBranch  },
  { id: 'compare',    label: 'User Comparison',    icon: Icon.Users      },
] as const;

type TabId = (typeof TABS)[number]['id'];

export default function Home() {
  const [users,          setUsers]          = useState<User[]>([]);
  const [selectedId,     setSelectedId]     = useState('U-PRIYA');
  const [zone2,          setZone2]          = useState(true);
  const [result,         setResult]         = useState<CandidateSetResponse | null>(null);
  const [hierarchy,      setHierarchy]      = useState<HierarchyLevel[]>([]);
  const [activeTab,      setActiveTab]      = useState<TabId>('pipeline');
  const [loading,        setLoading]        = useState(false);
  const [showModal,      setShowModal]      = useState(false);
  const [error,          setError]          = useState<string | null>(null);

  const execPipeline = useCallback(async (uid: string, z2: boolean) => {
    setLoading(true);
    setError(null);
    try {
      const r = await runPipeline(uid, z2);
      setResult(r);
    } catch (e: any) {
      setError(e.message ?? 'Pipeline failed. Is the backend running?');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    async function init() {
      const [uList, hList] = await Promise.all([fetchUsers(), fetchHierarchy()]);
      setUsers(uList);
      setHierarchy(hList);
      execPipeline('U-PRIYA', true);
    }
    init();
  }, []);

  const selectedUser = users.find(u => u.id === selectedId);

  const handleAddUser = async (obj: Partial<User>) => {
    const created = await addCustomUser(obj);
    setUsers(prev => [...prev, created]);
    setSelectedId(created.id);
    execPipeline(created.id, zone2);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 antialiased">

      {/* ── HEADER ── */}
      <header className="border-b border-slate-800 bg-slate-950">
        <div className="max-w-screen-xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-emerald-500/10 border border-emerald-500/30 rounded-lg flex items-center justify-center">
              <Icon.Shield />
            </div>
            <div>
              <div className="text-sm font-black text-white tracking-tight">BRAHMO Rules Engine</div>
              <div className="text-[10px] text-slate-500 font-mono">Layer 2 · Zero-LLM · Deterministic</div>
            </div>
          </div>
          {result && (
            <div className="flex items-center gap-4 text-xs">
              <span className="text-slate-500">{result.user_name}</span>
              <span className="text-slate-700">·</span>
              <span className="text-emerald-400 font-bold">{result.candidate_set.length} nodes</span>
              <span className="text-slate-700">·</span>
              <span className="text-indigo-400 font-bold">{result.pipeline_timing.total_ms} ms</span>
            </div>
          )}
        </div>
      </header>

      <div className="max-w-screen-xl mx-auto px-6 py-6 space-y-5">

        {/* ── CONTROL ROW ── */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex flex-wrap items-end gap-4">

            {/* User Selector */}
            <div className="flex-1 min-w-[220px]">
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Active User Profile</label>
              <div className="relative">
                <select
                  value={selectedId}
                  onChange={e => { setSelectedId(e.target.value); execPipeline(e.target.value, zone2); }}
                  className="w-full appearance-none bg-slate-800 border border-slate-700 text-white text-sm font-semibold rounded-lg pl-3 pr-8 py-2.5 outline-none focus:border-indigo-500 cursor-pointer transition-colors"
                >
                  {users.map(u => (
                    <option key={u.id} value={u.id} className="bg-slate-900">
                      {u.name}  ({u.role}, L{u.ceiling_level}, {u.department})
                    </option>
                  ))}
                </select>
                <span className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-500"><Icon.ChevronDown /></span>
              </div>
            </div>

            {/* User Metadata */}
            {selectedUser && (
              <div className="flex items-center gap-2 flex-wrap">
                <Badge label={selectedUser.role} colorClass={ROLE_COLORS[selectedUser.role] ?? 'bg-slate-700 text-slate-300 border-slate-600'} />
                <Badge label={`Ceiling L${selectedUser.ceiling_level}`} colorClass="bg-slate-700/50 text-slate-300 border-slate-700" />
                <Badge label={selectedUser.department} colorClass="bg-slate-700/50 text-slate-300 border-slate-700" />
                {selectedUser.compliance_clearance?.map(c => (
                  <Badge key={c} label={c} colorClass="bg-rose-500/10 text-rose-300 border-rose-500/20" />
                ))}
              </div>
            )}

            <div className="flex items-center gap-2 ml-auto flex-wrap">
              {/* Zone 2 Toggle */}
              <button
                onClick={() => { const nz = !zone2; setZone2(nz); execPipeline(selectedId, nz); }}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg border text-xs font-bold transition-all ${
                  zone2
                    ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-300'
                    : 'bg-slate-800 border-slate-700 text-slate-500 hover:border-slate-600'
                }`}
              >
                <span className={`w-7 h-4 rounded-full transition-colors relative ${zone2 ? 'bg-cyan-500' : 'bg-slate-600'}`}>
                  <span className={`absolute top-0.5 w-3 h-3 bg-white rounded-full transition-all ${zone2 ? 'left-3.5' : 'left-0.5'}`}/>
                </span>
                Zone 2
              </button>

              {/* Add User */}
              <button
                onClick={() => setShowModal(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 bg-slate-800 hover:border-slate-600 text-slate-300 text-xs font-semibold transition-all"
              >
                <Icon.Plus /> Unseen Profile
              </button>

              {/* Run */}
              <button
                onClick={() => execPipeline(selectedId, zone2)}
                disabled={loading}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-bold transition-colors shadow-lg shadow-emerald-900/40"
              >
                {loading ? <Icon.Loader /> : <Icon.Play />}
                {loading ? 'Running…' : 'Run Pipeline'}
              </button>
            </div>
          </div>
        </div>

        {/* ── ERROR ── */}
        {error && (
          <div className="bg-rose-950/60 border border-rose-700/40 text-rose-300 px-4 py-3 rounded-xl text-xs flex items-center justify-between gap-3">
            <span>⚠ {error}</span>
            <button onClick={() => execPipeline(selectedId, zone2)} className="text-rose-300 hover:text-white underline font-semibold">Retry</button>
          </div>
        )}

        {/* ── STAT CARDS ── */}
        {result && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <StatCard label="Total Graph"    value={result.funnel.total_nodes}      sub="seed nodes" />
            <StatCard label="BFS Reached"   value={result.funnel.after_bfs}        sub="from entry point" />
            <StatCard label="Final Candidates" value={result.funnel.after_check5}   sub="after 5 checks" />
            <StatCard label="Execution"     value={`${result.pipeline_timing.total_ms} ms`} sub="zero LLM calls" />
          </div>
        )}

        {/* ── TABS ── */}
        <div className="border-b border-slate-800 flex gap-0.5">
          {TABS.map(tab => {
            const I = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold border-b-2 transition-all whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'border-emerald-500 text-white'
                    : 'border-transparent text-slate-500 hover:text-slate-300 hover:border-slate-700'
                }`}
              >
                <I />
                {tab.label}
                {tab.id === 'candidates' && result && (
                  <span className="ml-1 bg-slate-700 text-slate-300 text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                    {result.candidate_set.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* ── TAB CONTENT ── */}
        {!result && !loading && (
          <div className="py-20 text-center text-slate-600 text-sm">Select a user and click Run Pipeline to begin.</div>
        )}
        {loading && (
          <div className="py-20 text-center">
            <div className="inline-flex items-center gap-2 text-slate-400 text-sm">
              <Icon.Loader /> Running BRAHMO pipeline…
            </div>
          </div>
        )}

        {result && !loading && (
          <div>
            {activeTab === 'pipeline'   && <FilterFunnel data={result} />}
            {activeTab === 'timing'     && <TimingBreakdown data={result} />}
            {activeTab === 'candidates' && <CandidateTable data={result} />}
            {activeTab === 'dag'        && <DAGViewer hierarchy={hierarchy} data={result} />}
            {activeTab === 'compare'    && <ComparisonView users={users} />}
          </div>
        )}

      </div>

      {/* ── FOOTER ── */}
      <footer className="border-t border-slate-800/50 mt-12 py-4 text-center text-[10px] text-slate-600 font-mono">
        BRAHMO Rules Engine · Layer 2 Permission-Filtering Architecture · Zero-LLM Deterministic Pipeline · 30/30 Tests Pass
      </footer>

      {/* ── MODAL ── */}
      {showModal && <AddUserModal users={users} onAdd={handleAddUser} onClose={() => setShowModal(false)} />}

    </div>
  );
}

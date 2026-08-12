'use client';

import React, { useState } from 'react';
import { User } from '../lib/types';
import { UserCheck, Shield, Layers, Building2, Play, ToggleLeft, ToggleRight, Plus, Sparkles } from 'lucide-react';

interface UserSelectorProps {
  users: User[];
  selectedUserId: string;
  onSelectUser: (userId: string) => void;
  onRunPipeline: () => void;
  enableZone2: boolean;
  onToggleZone2: () => void;
  onAddUser: (user: Partial<User>) => void;
  isLoading: boolean;
}

export const UserSelector: React.FC<UserSelectorProps> = ({
  users,
  selectedUserId,
  onSelectUser,
  onRunPipeline,
  enableZone2,
  onToggleZone2,
  onAddUser,
  isLoading,
}) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserRole, setNewUserRole] = useState('VIEWER');
  const [newUserDept, setNewUserDept] = useState('pharmacy');
  const [newUserCeiling, setNewUserCeiling] = useState(12);
  const [nameError, setNameError] = useState<string | null>(null);

  const selectedUser = users.find((u) => u.id === selectedUserId) || users[0];

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newUserName.trim();
    if (!trimmedName) return;

    if (users.some((u) => u.name.trim().toLowerCase() === trimmedName.toLowerCase())) {
      setNameError(`You have entered the same name: "${trimmedName}". A user profile with this name already exists.`);
      return;
    }

    try {
      const newId = `U-${Date.now().toString().slice(-4)}`;
      await onAddUser({
        id: newId,
        org_id: 'supra',
        name: trimmedName,
        role: newUserRole,
        department: newUserDept,
        ceiling_level: newUserCeiling,
        compliance_clearance: newUserRole === 'AUDITOR' ? ['MNPI', 'CONFIDENTIAL'] : [],
      });
      onSelectUser(newId);
      setShowAddModal(false);
      setNewUserName('');
      setNameError(null);
    } catch (err: any) {
      setNameError(err.message || `You have entered the same name: "${trimmedName}". A user profile with this name already exists.`);
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-emerald-400 uppercase">
            <Sparkles className="w-4 h-4" /> Zero-LLM Layer 2 Engine
          </div>
          <h2 className="text-2xl font-extrabold text-white mt-1">User Identity & Execution Context</h2>
        </div>

        <div className="flex items-center gap-3">
          {/* Zone 2 Toggle Switch */}
          <button
            onClick={onToggleZone2}
            className={`flex items-center gap-2.5 px-4 py-2 rounded-xl text-xs font-bold transition-all border ${
              enableZone2
                ? 'bg-indigo-950/80 border-indigo-500/50 text-indigo-200 shadow-indigo-500/20'
                : 'bg-slate-800 border-slate-700 text-slate-400'
            }`}
          >
            {enableZone2 ? (
              <ToggleRight className="w-5 h-5 text-indigo-400" />
            ) : (
              <ToggleLeft className="w-5 h-5 text-slate-500" />
            )}
            Zone 2 Global Injection: <span className={enableZone2 ? 'text-indigo-300 font-extrabold' : ''}>{enableZone2 ? 'ON' : 'OFF'}</span>
          </button>

          {/* Add Unseen Test User Button */}
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700 transition"
          >
            <Plus className="w-4 h-4 text-emerald-400" /> + Add Unseen Profile
          </button>
        </div>
      </div>

      {/* Selector Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Select Active User Profile
          </label>
          <div className="relative">
            <select
              value={selectedUserId}
              onChange={(e) => onSelectUser(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-4 py-3 text-sm font-extrabold focus:ring-2 focus:ring-emerald-500 focus:outline-none cursor-pointer hover:border-slate-600 transition shadow-inner"
            >
              {users.map((u) => (
                <option key={u.id} value={u.id} className="bg-slate-900 text-white py-2 font-semibold">
                  {u.name} — ({u.role}, L{u.ceiling_level}, {u.department})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Selected User Details Badges */}
        {selectedUser && (
          <div className="md:col-span-2 grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-950/60 p-4 rounded-xl border border-slate-800/80">
            <div>
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Role</span>
              <span className="text-sm font-extrabold text-indigo-400 flex items-center gap-1.5 mt-0.5">
                <Shield className="w-3.5 h-3.5" /> {selectedUser.role}
              </span>
            </div>

            <div>
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Permission Ceiling</span>
              <span className="text-sm font-extrabold text-emerald-400 flex items-center gap-1.5 mt-0.5">
                <Layers className="w-3.5 h-3.5" /> Level {selectedUser.ceiling_level}
              </span>
            </div>

            <div>
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Department Entry</span>
              <span className="text-sm font-extrabold text-amber-400 flex items-center gap-1.5 mt-0.5 uppercase">
                <Building2 className="w-3.5 h-3.5" /> {selectedUser.department}
              </span>
            </div>

            <div>
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Clearance</span>
              <div className="flex flex-wrap gap-1 mt-1">
                {selectedUser.compliance_clearance && selectedUser.compliance_clearance.length > 0 ? (
                  selectedUser.compliance_clearance.map((c) => (
                    <span key={c} className="text-[10px] bg-rose-950/80 border border-rose-600/40 text-rose-300 font-bold px-1.5 py-0.5 rounded">
                      {c}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-500 font-semibold">Standard</span>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Action Bar */}
      <div className="flex justify-end pt-2">
        <button
          onClick={onRunPipeline}
          disabled={isLoading}
          className={`flex items-center gap-2.5 px-6 py-3 rounded-xl text-sm font-bold text-slate-950 transition-all transform active:scale-95 shadow-lg ${
            isLoading
              ? 'bg-slate-700 text-slate-400 cursor-not-allowed'
              : 'bg-gradient-to-r from-emerald-400 to-teal-300 hover:from-emerald-300 hover:to-teal-200 shadow-emerald-500/20'
          }`}
        >
          <Play className={`w-4 h-4 fill-current ${isLoading ? 'animate-spin' : ''}`} />
          {isLoading ? 'Executing 5-Check Pipeline...' : 'Run BRAHMO Filter Pipeline'}
        </button>
      </div>

      {/* Add Unseen User Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Plus className="w-5 h-5 text-emerald-400" /> Create Unseen Test Profile
            </h3>
            <p className="text-xs text-slate-400">
              Test dynamic zero-code execution for new users introduce live during evaluation.
            </p>

            <form onSubmit={handleCreateUser} className="space-y-3">
              {nameError && (
                <div className="bg-rose-950/90 border border-rose-600/80 text-rose-200 p-3.5 rounded-xl text-xs flex items-start gap-2.5 shadow-lg">
                  <span className="text-base font-bold text-rose-400">⚠️</span>
                  <div>
                    <div className="font-bold text-rose-100 uppercase tracking-wide">Duplicate Name Error</div>
                    <div className="mt-0.5 text-rose-200">{nameError}</div>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Quality Officer Priya"
                  value={newUserName}
                  onChange={(e) => { setNameError(null); setNewUserName(e.target.value); }}
                  className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Role</label>
                  <select
                    value={newUserRole}
                    onChange={(e) => setNewUserRole(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm"
                  >
                    <option value="VIEWER">VIEWER</option>
                    <option value="EDITOR">EDITOR</option>
                    <option value="HOD">HOD</option>
                    <option value="QUALITY">QUALITY</option>
                    <option value="AUDITOR">AUDITOR</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Department</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. pharmacy"
                    value={newUserDept}
                    onChange={(e) => setNewUserDept(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">
                  Ceiling Level (1-15): <span className="text-emerald-400 font-bold">{newUserCeiling}</span>
                </label>
                <input
                  type="range"
                  min="1"
                  max="15"
                  value={newUserCeiling}
                  onChange={(e) => setNewUserCeiling(parseInt(e.target.value))}
                  className="w-full accent-emerald-400"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 text-xs font-semibold rounded-lg hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-bold rounded-lg shadow-lg"
                >
                  Add Profile & Run
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  Search,
  UserMinus,
  X,
} from 'lucide-react';
import {
  addStudentToSection,
  fetchSectionCredentials,
  fetchSectionRoster,
  updateStudentInSection,
} from '../services/schoolFirestore';
import type { SectionCredential, SectionRoster, StudentItem } from '../types/school';

interface StudentRosterEditorProps {
  sectionId: string;
  availableSections?: string[];
  onChangeSection?: (sectionId: string) => void;
  onNotify: (msg: string) => void;
}

export const StudentRosterEditor: React.FC<StudentRosterEditorProps> = ({
  sectionId,
  availableSections,
  onChangeSection,
  onNotify,
}) => {
  const [roster, setRoster] = useState<SectionRoster | null>(null);
  const [creds, setCreds] = useState<SectionCredential | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'left'>('all');
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Edit student modal state
  const [editingStudent, setEditingStudent] = useState<StudentItem | null>(null);
  const [editName, setEditName] = useState('');
  const [editStatus, setEditStatus] = useState<'active' | 'left'>('active');
  const [editPhone, setEditPhone] = useState('');
  const [editNewCode, setEditNewCode] = useState('');

  // Add student modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [addName, setAddName] = useState('');
  const [addPhone, setAddPhone] = useState('');
  const [addCode, setAddCode] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setRevealedIds({});
    Promise.all([fetchSectionRoster(sectionId), fetchSectionCredentials(sectionId)])
      .then(([r, c]) => {
        if (!active) return;
        setRoster(r);
        setCreds(c || { sectionId, records: {}, updatedAt: '' });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [sectionId]);

  const students = roster?.students || [];
  const activeCount = students.filter((s) => s.status === 'active').length;
  const leftCount = students.length - activeCount;

  const filtered = students.filter((st) => {
    if (statusFilter !== 'all' && st.status !== statusFilter) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      st.name.toLowerCase().includes(q) ||
      st.id.toLowerCase().includes(q) ||
      String(st.rollNo) === q
    );
  });

  const openEdit = (st: StudentItem) => {
    const rec = creds?.records?.[st.id];
    setEditingStudent(st);
    setEditName(st.name);
    setEditStatus(st.status);
    setEditPhone(rec?.parentPhone || '');
    setEditNewCode('');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roster || !creds || !editingStudent) return;
    if (!editName.trim()) return;
    setSaving(true);
    try {
      const updated = await updateStudentInSection({
        roster,
        credentials: creds,
        studentId: editingStudent.id,
        name: editName,
        status: editStatus,
        parentPhone: editPhone,
        newAccessCode: editNewCode || undefined,
      });
      setRoster(updated.roster);
      setCreds(updated.credentials);
      setEditingStudent(null);
      onNotify(`Updated student record for ${editName.trim()}`);
    } finally {
      setSaving(false);
    }
  };

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roster || !creds || !addName.trim()) return;
    setSaving(true);
    try {
      const res = await addStudentToSection({
        roster,
        credentials: creds,
        name: addName,
        parentPhone: addPhone,
        accessCode: addCode || `Stud@${Math.floor(200 + Math.random() * 750)}`,
      });
      setRoster(res.roster);
      setCreds(res.credentials);
      setShowAddModal(false);
      setAddName('');
      setAddPhone('');
      setAddCode('');
      onNotify(`Admitted ${res.newStudent.name} (${res.newStudent.id}) to Class ${sectionId}`);
    } finally {
      setSaving(false);
    }
  };

  const handleCopyCredentials = (studentId: string) => {
    const code = creds?.records?.[studentId]?.issuedCode || '';
    navigator.clipboard?.writeText(`Student ID: ${studentId} | Password: ${code}`);
    setCopiedId(studentId);
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="space-y-5">
      {/* Controls bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#D9C9B2]">
        <div className="flex flex-wrap items-center gap-3">
          {availableSections && availableSections.length > 1 && onChangeSection ? (
            <select
              value={sectionId}
              onChange={(e) => onChangeSection(e.target.value)}
              aria-label="Select school section"
              className="px-3 py-2 text-sm font-mono bg-[#FDFCF8] border border-[#D9C9B2] rounded-md text-[#2E3A2F]"
            >
              {availableSections.map((sec) => (
                <option key={sec} value={sec}>
                  Class {sec}
                </option>
              ))}
            </select>
          ) : (
            <div className="text-sm font-semibold text-[#2E3A2F]">
              Class {sectionId} Roster
            </div>
          )}

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#5C665B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search name, roll, or ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-3 py-1.5 text-sm bg-[#FDFCF8] border border-[#D9C9B2] rounded-md text-[#2E3A2F] w-56"
            />
          </div>

          <div className="inline-flex p-0.5 rounded-md bg-[#EFECE2] border border-[#D9C9B2]">
            {(['all', 'active', 'left'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 text-xs font-medium rounded capitalize transition-colors cursor-pointer ${
                  statusFilter === st
                    ? 'bg-[#2E3A2F] text-[#F8F6EE]'
                    : 'text-[#5C665B] hover:text-[#2E3A2F]'
                }`}
              >
                {st === 'left' ? `Left (${leftCount})` : st === 'active' ? `Active (${activeCount})` : `All (${students.length})`}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="px-3.5 py-2 text-xs font-medium bg-[#2E3A2F] text-[#F8F6EE] rounded-md hover:bg-[#243025] transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Student</span>
        </button>
      </div>

      {loading ? (
        <div className="py-12 flex items-center justify-center gap-2 text-sm text-[#5C665B]">
          <Loader2 className="w-4 h-4 animate-spin text-[#6B7F5B]" />
          <span>Loading Class {sectionId} student roster...</span>
        </div>
      ) : (
        <div className="bg-[#FDFCF8] border border-[#D9C9B2] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#D9C9B2] bg-[#F8F6EE]/70 text-xs text-[#5C665B]">
                  <th className="py-2.5 px-4 font-medium w-14">Roll</th>
                  <th className="py-2.5 px-4 font-medium w-36">Student ID</th>
                  <th className="py-2.5 px-4 font-medium">Student Name</th>
                  <th className="py-2.5 px-4 font-medium w-28">Status</th>
                  <th className="py-2.5 px-4 font-medium w-44">Issued Login Code</th>
                  <th className="py-2.5 px-4 font-medium w-36">Guardian Phone</th>
                  <th className="py-2.5 px-4 font-medium text-right w-28">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D9C9B2]/60 text-sm">
                {filtered.map((st) => {
                  const rec = creds?.records?.[st.id];
                  const isRevealed = Boolean(revealedIds[st.id]);
                  return (
                    <tr
                      key={st.id}
                      className={`transition-colors ${
                        st.status === 'left'
                          ? 'bg-[#EFECE2]/45 text-[#5C665B]'
                          : 'hover:bg-[#F8F6EE]/60'
                      }`}
                    >
                      <td className="py-2.5 px-4 font-mono text-xs tabular-nums">
                        {String(st.rollNo).padStart(2, '0')}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-xs tabular-nums text-[#5C665B]">
                        {st.id}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-[#2E3A2F]">
                        <span className={st.status === 'left' ? 'line-through text-[#5C665B]' : ''}>
                          {st.name}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-xs font-medium">
                        {st.status === 'active' ? (
                          <span className="text-[#6B7F5B]">Active</span>
                        ) : (
                          <span className="text-[#C96F4F] inline-flex items-center gap-1">
                            <UserMinus className="w-3 h-3" />
                            Left School
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="flex items-center gap-2 font-mono text-xs">
                          <span className="text-[#2E3A2F] tabular-nums">
                            {isRevealed ? rec?.issuedCode || '—' : '••••••••'}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setRevealedIds((p) => ({ ...p, [st.id]: !p[st.id] }))
                            }
                            aria-label="Reveal student password"
                            className="text-[#5C665B] hover:text-[#2E3A2F] cursor-pointer"
                          >
                            {isRevealed ? (
                              <EyeOff className="w-3.5 h-3.5" />
                            ) : (
                              <Eye className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopyCredentials(st.id)}
                            aria-label="Copy login credentials"
                            className="text-[#5C665B] hover:text-[#2E3A2F] cursor-pointer"
                          >
                            {copiedId === st.id ? (
                              <Check className="w-3.5 h-3.5 text-[#6B7F5B]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="py-2.5 px-4 font-mono text-xs text-[#5C665B] tabular-nums">
                        {rec?.parentPhone || '—'}
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => openEdit(st)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium border border-[#D9C9B2] rounded text-[#2E3A2F] hover:bg-[#EFECE2] transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-sm text-[#5C665B]">
                      No students match the current filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Edit Student Modal */}
      {editingStudent && (
        <div className="fixed inset-0 z-50 bg-[#2E3A2F]/50 flex items-center justify-center p-4">
          <div className="bg-[#FDFCF8] border border-[#D9C9B2] rounded-lg max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-editorial text-xl font-semibold text-[#2E3A2F]">
                  Edit Student Record
                </h3>
                <p className="text-xs font-mono text-[#5C665B]">
                  {editingStudent.id} · Class {sectionId}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingStudent(null)}
                className="text-[#5C665B] hover:text-[#2E3A2F] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#2E3A2F] mb-1">
                  Student Full Name
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F8F6EE] border border-[#D9C9B2] rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#2E3A2F] mb-1">
                  Enrollment Status
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setEditStatus('active')}
                    className={`py-2 px-3 rounded-md text-xs font-medium border cursor-pointer ${
                      editStatus === 'active'
                        ? 'bg-[#6B7F5B] text-[#F8F6EE] border-[#6B7F5B]'
                        : 'bg-[#F8F6EE] text-[#2E3A2F] border-[#D9C9B2]'
                    }`}
                  >
                    Active Student
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditStatus('left')}
                    className={`py-2 px-3 rounded-md text-xs font-medium border cursor-pointer ${
                      editStatus === 'left'
                        ? 'bg-[#C96F4F] text-[#F8F6EE] border-[#C96F4F]'
                        : 'bg-[#F8F6EE] text-[#2E3A2F] border-[#D9C9B2]'
                    }`}
                  >
                    Left School
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#2E3A2F] mb-1">
                  Guardian Phone
                </label>
                <input
                  type="text"
                  maxLength={32}
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-[#F8F6EE] border border-[#D9C9B2] rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#2E3A2F] mb-1">
                  Reset Portal Password (Optional)
                </label>
                <input
                  type="text"
                  maxLength={64}
                  placeholder="Leave blank to keep existing password"
                  value={editNewCode}
                  onChange={(e) => setEditNewCode(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-[#F8F6EE] border border-[#D9C9B2] rounded-md"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingStudent(null)}
                  className="px-4 py-2 text-xs font-medium border border-[#D9C9B2] rounded-md text-[#2E3A2F] hover:bg-[#EFECE2] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-medium bg-[#2E3A2F] text-[#F8F6EE] rounded-md hover:bg-[#243025] disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Student Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-[#2E3A2F]/50 flex items-center justify-center p-4">
          <div className="bg-[#FDFCF8] border border-[#D9C9B2] rounded-lg max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-editorial text-xl font-semibold text-[#2E3A2F]">
                Add Student to Class {sectionId}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-[#5C665B] hover:text-[#2E3A2F] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddStudent} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#2E3A2F] mb-1">
                  Student Full Name
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  placeholder="e.g., Kabir Deshmukh"
                  value={addName}
                  onChange={(e) => setAddName(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F8F6EE] border border-[#D9C9B2] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#2E3A2F] mb-1">
                  Guardian Phone
                </label>
                <input
                  type="text"
                  maxLength={32}
                  placeholder="+91 98XXXXXXXX"
                  value={addPhone}
                  onChange={(e) => setAddPhone(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-[#F8F6EE] border border-[#D9C9B2] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#2E3A2F] mb-1">
                  Initial Student Login Password
                </label>
                <input
                  type="text"
                  maxLength={64}
                  placeholder="Leave blank to auto-generate (e.g. Stud@412)"
                  value={addCode}
                  onChange={(e) => setAddCode(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-[#F8F6EE] border border-[#D9C9B2] rounded-md"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-xs font-medium border border-[#D9C9B2] rounded-md text-[#2E3A2F] hover:bg-[#EFECE2] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-medium bg-[#2E3A2F] text-[#F8F6EE] rounded-md hover:bg-[#243025] disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Adding...' : 'Admit Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

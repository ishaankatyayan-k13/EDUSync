import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarClock,
  Check,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  GraduationCap,
  LayoutGrid,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Settings,
  UserCheck,
  UserMinus,
  Users,
  X,
} from 'lucide-react';
import {
  BELL_SCHEDULE,
  DAY_KEYS,
  DAY_LABELS,
  getHolidayStatus,
  getLiveBellState,
  getMonthSaturdaySchedule,
  parseDateStr,
} from '../lib/bellAndCalendar';
import {
  ALL_SECTIONS,
  auditTimetables,
  CO_CURRICULAR_ACTIVITIES,
} from '../lib/schoolGenerator';
import {
  computeDailySubstitutions,
  findFreeTeachersForPeriod,
} from '../lib/substitutionEngine';
import {
  addOrReplaceTeacher,
  fetchAllSectionRosters,
  fetchAllTeacherCredentials,
  fetchAllTeachers,
  fetchAllTimetables,
  fetchSubstitutionsForDate,
  resetTeacherCredential,
  saveSubstitutionsForDate,
  saveTeacherProfile,
  saveTimetableDaySlot,
  updateSchoolSettings,
} from '../services/schoolFirestore';
import type {
  DayKey,
  GradeBand,
  LeaveStatus,
  PeriodKind,
  PeriodSlot,
  PortalSession,
  SchoolConfig,
  SectionRoster,
  SubstitutionAssignment,
  Teacher,
  TeacherCredential,
  TimetableDoc,
} from '../types/school';
import { AttendanceDiaryPanel } from './AttendanceDiaryPanel';
import { StudentRosterEditor } from './StudentRosterEditor';
import { WorkspaceShell, type NavItem } from './WorkspaceShell';

interface PrincipalDashboardProps {
  schoolConfig: SchoolConfig;
  session: PortalSession;
  selectedDate: string;
  onChangeDate: (dateStr: string) => void;
  onUpdateSchoolConfig: (cfg: SchoolConfig) => void;
  onLogoutPortal: () => void;
}

export const PrincipalDashboard: React.FC<PrincipalDashboardProps> = ({
  schoolConfig,
  session,
  selectedDate,
  onChangeDate,
  onUpdateSchoolConfig,
  onLogoutPortal,
}) => {
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [teacherCreds, setTeacherCreds] = useState<Record<string, TeacherCredential>>({});
  const [timetables, setTimetables] = useState<TimetableDoc[]>([]);
  const [rosters, setRosters] = useState<SectionRoster[]>([]);
  const [substitutions, setSubstitutions] = useState<SubstitutionAssignment[]>([]);

  // Selection states across tabs
  const [selectedSectionId, setSelectedSectionId] = useState('LKG-A');
  const [timetableViewMode, setTimetableViewMode] = useState<'section' | 'teacher'>('section');
  const [selectedTeacherForTT, setSelectedTeacherForTT] = useState('TCH001');
  const [staffSearch, setStaffSearch] = useState('');
  const [staffBandFilter, setStaffBandFilter] = useState<'ALL' | GradeBand>('ALL');
  const [staffStatusFilter, setStaffStatusFilter] = useState<'all' | 'active' | 'left'>('all');
  const [revealedTeacherIds, setRevealedTeacherIds] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Leave Quick Form
  const [leaveTeacherId, setLeaveTeacherId] = useState('TCH001');
  const [leaveStatusInput, setLeaveStatusInput] = useState<LeaveStatus>('absent');
  const [leaveDaysInput, setLeaveDaysInput] = useState(2);
  const [leaveReasonInput, setLeaveReasonInput] = useState('');

  // Teacher Edit Modal
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
  const [editTchName, setEditTchName] = useState('');
  const [editTchSubject, setEditTchSubject] = useState('');
  const [editTchSection, setEditTchSection] = useState('LKG-A');
  const [editTchBand, setEditTchBand] = useState<GradeBand>('Foundational');
  const [editTchStatus, setEditTchStatus] = useState<'active' | 'left'>('active');
  const [editTchPhone, setEditTchPhone] = useState('');
  const [editTchNewCode, setEditTchNewCode] = useState('');

  // Add Teacher Modal
  const [showAddTeacher, setShowAddTeacher] = useState(false);
  const [newTchId, setNewTchId] = useState('');
  const [newTchName, setNewTchName] = useState('');
  const [newTchSubject, setNewTchSubject] = useState('');
  const [newTchSection, setNewTchSection] = useState('LKG-A');
  const [newTchBand, setNewTchBand] = useState<GradeBand>('Foundational');
  const [newTchPhone, setNewTchPhone] = useState('');
  const [newTchCode, setNewTchCode] = useState('');

  // Timetable Slot Editor Modal
  const [editingSlotCtx, setEditingSlotCtx] = useState<{
    timetable: TimetableDoc;
    dayKey: DayKey;
    slot: PeriodSlot;
  } | null>(null);
  const [slotType, setSlotType] = useState<PeriodKind>('academic');
  const [slotSubject, setSlotSubject] = useState('');
  const [slotTeacherId, setSlotTeacherId] = useState('');

  // School Settings form
  const [settingsSchoolName, setSettingsSchoolName] = useState(schoolConfig.schoolName);
  const [settingsPrincipalName, setSettingsPrincipalName] = useState(schoolConfig.principalName);
  const [settingsNewPass, setSettingsNewPass] = useState('');

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      fetchAllTeachers(),
      fetchAllTeacherCredentials(),
      fetchAllTimetables(),
      fetchAllSectionRosters(),
    ])
      .then(([tList, tCreds, ttList, rList]) => {
        if (!active) return;
        setTeachers(tList);
        setTeacherCreds(tCreds);
        setTimetables(ttList);
        setRosters(rList);
        if (tList.length > 0) {
          setLeaveTeacherId(tList[0].id);
          setSelectedTeacherForTT(tList[0].id);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Load or compute substitutions whenever date, teachers, or timetables update
  useEffect(() => {
    if (teachers.length === 0 || timetables.length === 0) return;
    let active = true;
    fetchSubstitutionsForDate(selectedDate).then((docData) => {
      if (!active) return;
      if (docData && docData.assignments.length > 0) {
        setSubstitutions(docData.assignments);
      } else {
        setSubstitutions(computeDailySubstitutions(selectedDate, teachers, timetables));
      }
    });
    return () => {
      active = false;
    };
  }, [selectedDate, teachers, timetables]);

  const allSectionIds = useMemo(() => ALL_SECTIONS.map((s) => s.sectionId), []);
  const teacherMap = useMemo(() => new Map(teachers.map((t) => [t.id, t])), [teachers]);
  const timetableAudit = useMemo(
    () => auditTimetables(timetables, teachers),
    [timetables, teachers]
  );

  const holiday = getHolidayStatus(selectedDate);
  const liveBell = getLiveBellState(selectedDate);
  const parsedDate = parseDateStr(selectedDate);
  const monthSaturdays = useMemo(
    () => getMonthSaturdaySchedule(parsedDate.getFullYear(), parsedDate.getMonth()),
    [parsedDate.getFullYear(), parsedDate.getMonth()]
  );

  const activeTeachers = teachers.filter((t) => t.employmentStatus === 'active');
  const presentTeachers = activeTeachers.filter((t) => t.leaveStatus === 'present');
  const absentOrLeaveTeachers = activeTeachers.filter(
    (t) => t.leaveStatus === 'absent' || t.leaveStatus === 'on_leave'
  );

  const totalActiveStudents = useMemo(
    () =>
      rosters.reduce(
        (sum, r) => sum + r.students.filter((s) => s.status === 'active').length,
        0
      ),
    [rosters]
  );

  const navItems: NavItem[] = [
    { id: 'overview', label: 'School Pulse', icon: <LayoutGrid className="w-4 h-4" /> },
    { id: 'substitutions', label: 'Leave & Substitutions', icon: <UserCheck className="w-4 h-4" /> },
    { id: 'timetable', label: 'Master Timetable', icon: <CalendarClock className="w-4 h-4" /> },
    { id: 'staff', label: 'Staff Directory', icon: <Users className="w-4 h-4" /> },
    { id: 'students', label: 'Student Directory', icon: <GraduationCap className="w-4 h-4" /> },
    { id: 'diaries', label: 'Attendance & Diaries', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'settings', label: 'School Settings', icon: <Settings className="w-4 h-4" /> },
  ];

  // ============================================================================
  // LEAVE & SUBSTITUTION HANDLERS
  // ============================================================================

  const handleApplyTeacherLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = teacherMap.get(leaveTeacherId);
    if (!target) return;
    setSaving(true);
    try {
      const updatedTeacher: Teacher = {
        ...target,
        leaveStatus: leaveStatusInput,
        leaveStartDate: leaveStatusInput === 'present' ? '' : selectedDate,
        leaveDays: leaveStatusInput === 'present' ? 0 : Math.max(1, leaveDaysInput),
        leaveReason: leaveStatusInput === 'present' ? '' : leaveReasonInput.trim(),
        updatedAt: new Date().toISOString(),
      };
      await saveTeacherProfile(updatedTeacher);

      const nextTeachers = teachers.map((t) =>
        t.id === updatedTeacher.id ? updatedTeacher : t
      );
      setTeachers(nextTeachers);

      const recalc = computeDailySubstitutions(
        selectedDate,
        nextTeachers,
        timetables,
        substitutions
      );
      await saveSubstitutionsForDate(selectedDate, recalc);
      setSubstitutions(recalc);

      notify(
        leaveStatusInput === 'present'
          ? `${updatedTeacher.name} marked Present — substitutions refreshed`
          : `${updatedTeacher.name} marked ${leaveStatusInput === 'absent' ? 'Absent' : 'On Leave'} (${updatedTeacher.leaveDays}d) — coverage computed`
      );
    } finally {
      setSaving(false);
    }
  };

  const handleQuickMarkPresent = async (teacher: Teacher) => {
    setSaving(true);
    try {
      const updatedTeacher: Teacher = {
        ...teacher,
        leaveStatus: 'present',
        leaveStartDate: '',
        leaveDays: 0,
        leaveReason: '',
        updatedAt: new Date().toISOString(),
      };
      await saveTeacherProfile(updatedTeacher);
      const nextTeachers = teachers.map((t) =>
        t.id === updatedTeacher.id ? updatedTeacher : t
      );
      setTeachers(nextTeachers);

      const recalc = computeDailySubstitutions(
        selectedDate,
        nextTeachers,
        timetables,
        substitutions
      );
      await saveSubstitutionsForDate(selectedDate, recalc);
      setSubstitutions(recalc);
      notify(`${teacher.name} returned to Present status`);
    } finally {
      setSaving(false);
    }
  };

  const handleOverrideSubstitution = async (
    assignmentId: string,
    newTeacherIdOrFree: string
  ) => {
    setSaving(true);
    try {
      const nextSubs = substitutions.map((sub) => {
        if (sub.id !== assignmentId) return sub;
        if (newTeacherIdOrFree === '__FREE__') {
          return {
            ...sub,
            mode: 'free_period' as const,
            substituteTeacherId: '',
            substituteTeacherName: '',
            manualOverride: true,
          };
        }
        const chosen = teacherMap.get(newTeacherIdOrFree);
        return {
          ...sub,
          mode: 'substitute' as const,
          substituteTeacherId: chosen?.id || newTeacherIdOrFree,
          substituteTeacherName: chosen?.name || newTeacherIdOrFree,
          manualOverride: true,
        };
      });
      await saveSubstitutionsForDate(selectedDate, nextSubs);
      setSubstitutions(nextSubs);
      notify('Substitution assignment updated and synced live');
    } finally {
      setSaving(false);
    }
  };

  const handleRecomputeAllSubstitutions = async () => {
    setSaving(true);
    try {
      const fresh = computeDailySubstitutions(selectedDate, teachers, timetables, []);
      await saveSubstitutionsForDate(selectedDate, fresh);
      setSubstitutions(fresh);
      notify(`Re-balanced ${fresh.length} affected periods for ${selectedDate}`);
    } finally {
      setSaving(false);
    }
  };

  // ============================================================================
  // STAFF CRUD HANDLERS
  // ============================================================================

  const openEditTeacher = (t: Teacher) => {
    setEditingTeacher(t);
    setEditTchName(t.name);
    setEditTchSubject(t.subject);
    setEditTchSection(t.assignedSectionId);
    setEditTchBand(t.gradeBand);
    setEditTchStatus(t.employmentStatus);
    setEditTchPhone(teacherCreds[t.id]?.phone || '');
    setEditTchNewCode('');
  };

  const handleSaveTeacherEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTeacher || !editTchName.trim()) return;
    setSaving(true);
    try {
      const updated: Teacher = {
        ...editingTeacher,
        name: editTchName.trim(),
        subject: editTchSubject.trim(),
        assignedSectionId: editTchSection,
        gradeBand: editTchBand,
        employmentStatus: editTchStatus,
        updatedAt: new Date().toISOString(),
      };
      await saveTeacherProfile(updated);
      setTeachers((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));

      const existingCred = teacherCreds[updated.id];
      if (editTchNewCode.trim() || editTchPhone !== (existingCred?.phone || '')) {
        const nextCred = await resetTeacherCredential(
          updated.id,
          editTchNewCode.trim() || existingCred?.issuedCode || `Teach@${Math.floor(100 + Math.random() * 800)}`,
          editTchPhone
        );
        setTeacherCreds((prev) => ({ ...prev, [updated.id]: nextCred }));
      }

      setEditingTeacher(null);
      notify(`Saved staff profile for ${updated.name} (${updated.id})`);
    } finally {
      setSaving(false);
    }
  };

  const handleAddTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTchName.trim() || !newTchSubject.trim()) return;
    setSaving(true);
    try {
      const fallbackId = `TCH${String(teachers.length + 1).padStart(3, '0')}`;
      const res = await addOrReplaceTeacher({
        id: newTchId.trim() || fallbackId,
        name: newTchName,
        subject: newTchSubject,
        assignedSectionId: newTchSection,
        gradeBand: newTchBand,
        phone: newTchPhone,
        issuedCode: newTchCode.trim() || `Teach@${Math.floor(200 + Math.random() * 750)}`,
      });
      setTeachers((prev) => [...prev, res.teacher].sort((a, b) => a.id.localeCompare(b.id)));
      setTeacherCreds((prev) => ({ ...prev, [res.teacher.id]: res.credential }));
      setShowAddTeacher(false);
      setNewTchId('');
      setNewTchName('');
      setNewTchSubject('');
      setNewTchPhone('');
      setNewTchCode('');
      notify(`Added teacher ${res.teacher.name} (${res.teacher.id})`);
    } finally {
      setSaving(false);
    }
  };

  // ============================================================================
  // TIMETABLE SLOT EDIT HANDLER
  // ============================================================================

  const openSlotEditor = (tt: TimetableDoc, dayKey: DayKey, slot: PeriodSlot) => {
    if (slot.type === 'lunch') return;
    setEditingSlotCtx({ timetable: tt, dayKey, slot });
    setSlotType(slot.type);
    setSlotSubject(slot.subject);
    setSlotTeacherId(slot.teacherId || '');
  };

  const handleSaveSlotEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSlotCtx) return;
    setSaving(true);
    try {
      const updatedSlot: PeriodSlot = {
        period: editingSlotCtx.slot.period,
        type: slotType,
        subject:
          slotType === 'academic'
            ? slotSubject.trim() || 'Academic Session'
            : slotType === 'cocurricular'
            ? slotSubject || 'Music'
            : 'Library & Guided Study',
        teacherId: slotType === 'academic' ? slotTeacherId : '',
      };
      const savedDoc = await saveTimetableDaySlot(
        editingSlotCtx.timetable,
        editingSlotCtx.dayKey,
        updatedSlot
      );
      setTimetables((prev) =>
        prev.map((t) => (t.sectionId === savedDoc.sectionId ? savedDoc : t))
      );
      setEditingSlotCtx(null);
      notify(
        `Updated Class ${savedDoc.sectionId} · ${DAY_LABELS[editingSlotCtx.dayKey]} Period ${updatedSlot.period}`
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSchoolSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await updateSchoolSettings(
        {
          ...schoolConfig,
          schoolName: settingsSchoolName,
          principalName: settingsPrincipalName,
        },
        settingsNewPass || undefined
      );
      onUpdateSchoolConfig(updated);
      setSettingsNewPass('');
      notify('School settings and Principal profile updated');
    } finally {
      setSaving(false);
    }
  };

  // Filtered staff list
  const filteredTeachers = teachers.filter((t) => {
    if (staffBandFilter !== 'ALL' && t.gradeBand !== staffBandFilter) return false;
    if (staffStatusFilter !== 'all' && t.employmentStatus !== staffStatusFilter) return false;
    if (!staffSearch.trim()) return true;
    const q = staffSearch.toLowerCase();
    return (
      t.name.toLowerCase().includes(q) ||
      t.id.toLowerCase().includes(q) ||
      t.subject.toLowerCase().includes(q) ||
      t.assignedSectionId.toLowerCase().includes(q)
    );
  });

  const activeSectionTimetable = timetables.find((t) => t.sectionId === selectedSectionId);

  // Build teacher-perspective weekly schedule for Master Timetable -> By Teacher
  const teacherWeeklySchedule = useMemo(() => {
    const grid: Record<DayKey, Record<number, { sectionId: string; subject: string } | null>> = {
      Mon: {},
      Tue: {},
      Wed: {},
      Thu: {},
      Fri: {},
      Sat: {},
    };
    for (const d of DAY_KEYS) {
      for (const tt of timetables) {
        const match = tt.days[d]?.find((s) => s.teacherId === selectedTeacherForTT);
        if (match) {
          grid[d][match.period] = { sectionId: tt.sectionId, subject: match.subject };
        }
      }
    }
    return grid;
  }, [timetables, selectedTeacherForTT]);

  return (
    <WorkspaceShell
      schoolConfig={schoolConfig}
      session={session}
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      selectedDate={selectedDate}
      onChangeDate={onChangeDate}
      onLogoutPortal={onLogoutPortal}
      toastMessage={toast}
    >
      {loading ? (
        <div className="py-24 flex flex-col items-center justify-center gap-3 text-sm text-[#5C665B]">
          <Loader2 className="w-6 h-6 animate-spin text-[#6B7F5B]" />
          <span>Synchronizing 48 sections, 48 teachers, and live school timetables...</span>
        </div>
      ) : (
        <>
          {/* ================================================================ */}
          {/* TAB 1: SCHOOL PULSE OVERVIEW                                     */}
          {/* ================================================================ */}
          {activeTab === 'overview' && (
            <div className="space-y-8">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-mono text-[#6B7F5B]">
                    PRINCIPAL COMMAND · {schoolConfig.academicYear}
                  </p>
                  <h1 className="font-editorial text-3xl font-semibold text-[#2E3A2F] mt-1">
                    {schoolConfig.schoolName}
                  </h1>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setActiveTab('substitutions')}
                    className="px-4 py-2 text-xs font-medium bg-[#2E3A2F] text-[#F8F6EE] rounded-md hover:bg-[#243025] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Manage Leave &amp; Substitutions
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('timetable')}
                    className="px-4 py-2 text-xs font-medium border border-[#D9C9B2] bg-[#FDFCF8] text-[#2E3A2F] rounded-md hover:bg-[#EFECE2] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Inspect 48 Timetables
                  </button>
                </div>
              </div>

              {holiday.isHoliday && (
                <div className="p-4 rounded-lg bg-[#C96F4F]/10 border border-[#C96F4F]/40 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-[#8F4329]">
                      School Leave Today — {holiday.reason}
                    </div>
                    <p className="text-xs text-[#8F4329]/90 mt-0.5">
                      Students and teachers are on scheduled leave. Switch the Active School Date in
                      the sidebar to preview any working day.
                    </p>
                  </div>
                </div>
              )}

              {/* 4-Column Executive KPI Strip (Single-Elevation, Zero Nested Cards) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-[#FDFCF8] border border-[#D9C9B2] rounded-lg p-5">
                  <div className="text-xs text-[#5C665B]">Teachers Present Today</div>
                  <div className="mt-2 font-mono text-2xl font-semibold text-[#2E3A2F] tabular-nums">
                    {presentTeachers.length} / {activeTeachers.length}
                  </div>
                  <div className="mt-1 text-xs text-[#6B7F5B]">
                    6 sessions + 1 free period/day
                  </div>
                </div>

                <div className="bg-[#FDFCF8] border border-[#D9C9B2] rounded-lg p-5">
                  <div className="text-xs text-[#5C665B]">Absent or On Leave</div>
                  <div className="mt-2 font-mono text-2xl font-semibold text-[#C96F4F] tabular-nums">
                    {absentOrLeaveTeachers.length}
                  </div>
                  <div className="mt-1 text-xs text-[#5C665B]">
                    {substitutions.filter((s) => s.mode === 'substitute').length} covered ·{' '}
                    {substitutions.filter((s) => s.mode === 'free_period').length} free periods
                  </div>
                </div>

                <div className="bg-[#FDFCF8] border border-[#D9C9B2] rounded-lg p-5">
                  <div className="text-xs text-[#5C665B]">Active Enrolled Students</div>
                  <div className="mt-2 font-mono text-2xl font-semibold text-[#2E3A2F] tabular-nums">
                    {totalActiveStudents.toLocaleString()}
                  </div>
                  <div className="mt-1 text-xs text-[#5C665B]">
                    48 sections (LKG through Class 10)
                  </div>
                </div>

                <div className="bg-[#FDFCF8] border border-[#D9C9B2] rounded-lg p-5">
                  <div className="text-xs text-[#5C665B]">Timetable Integrity</div>
                  <div className="mt-2 font-mono text-2xl font-semibold text-[#6B7F5B] tabular-nums">
                    {timetableAudit.conflictCount === 0 ? '0 Conflicts' : `${timetableAudit.conflictCount} Alerts`}
                  </div>
                  <div className="mt-1 text-xs text-[#5C665B]">
                    Mon co-curricular: {timetableAudit.coCurricularByDay.Mon}/48 (lowest)
                  </div>
                </div>
              </div>

              {/* 8-Period Daily Bell Strip */}
              <section className="bg-[#FDFCF8] border border-[#D9C9B2] rounded-lg p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-editorial text-xl font-semibold text-[#2E3A2F]">
                      Daily Bell Schedule (08:00 AM – 02:00 PM)
                    </h2>
                    <p className="text-xs text-[#5C665B] mt-0.5">
                      4 morning periods (45m) · 1 lunch break (30m) · 3 afternoon periods (50m)
                    </p>
                  </div>
                  <div className="text-xs font-mono text-[#6B7F5B] tabular-nums">
                    {liveBell.label}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
                  {BELL_SCHEDULE.map((slot) => {
                    const isNow =
                      liveBell.status === 'in_period' &&
                      liveBell.currentPeriod?.period === slot.period;
                    return (
                      <div
                        key={slot.period}
                        className={`p-3 rounded-md border text-xs ${
                          isNow
                            ? 'bg-[#2E3A2F] text-[#F8F6EE] border-[#2E3A2F]'
                            : slot.isLunch
                            ? 'bg-[#EFECE2] text-[#2E3A2F] border-[#D9C9B2]'
                            : 'bg-[#F8F6EE]/70 text-[#2E3A2F] border-[#D9C9B2]'
                        }`}
                      >
                        <div className="font-semibold flex items-center justify-between">
                          <span>{slot.isLunch ? 'Lunch' : `P${slot.period}`}</span>
                          <span className="font-mono text-[11px] opacity-80">
                            {slot.durationMinutes}m
                          </span>
                        </div>
                        <div className="font-mono text-[11px] mt-1.5 tabular-nums opacity-90">
                          {slot.displayRange}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Two-Column Operational Split: Active Absences & 2nd/4th Saturday Calendar */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                <section className="lg:col-span-7 bg-[#FDFCF8] border border-[#D9C9B2] rounded-lg p-6 flex flex-col justify-between space-y-4">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="font-editorial text-xl font-semibold text-[#2E3A2F]">
                        Absent &amp; On-Leave Teachers Today
                      </h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab('substitutions')}
                        className="text-xs font-medium text-[#6B7F5B] hover:text-[#2E3A2F] cursor-pointer"
                      >
                        Open Substitution Desk
                      </button>
                    </div>

                    {absentOrLeaveTeachers.length === 0 ? (
                      <p className="text-sm text-[#5C665B] py-6">
                        All {activeTeachers.length} active teachers are marked Present today.
                      </p>
                    ) : (
                      <div className="divide-y divide-[#D9C9B2]/70">
                        {absentOrLeaveTeachers.map((t) => {
                          const affected = substitutions.filter(
                            (s) => s.originalTeacherId === t.id
                          );
                          const subCount = affected.filter((s) => s.mode === 'substitute').length;
                          const freeCount = affected.filter((s) => s.mode === 'free_period').length;
                          return (
                            <div
                              key={t.id}
                              className="py-3 flex flex-wrap items-center justify-between gap-3"
                            >
                              <div>
                                <div className="text-sm font-semibold text-[#2E3A2F]">
                                  {t.name}{' '}
                                  <span className="font-mono text-xs font-normal text-[#5C665B]">
                                    ({t.id} · Class {t.assignedSectionId})
                                  </span>
                                </div>
                                <div className="text-xs text-[#5C665B] mt-0.5">
                                  <span className="text-[#C96F4F] font-medium">
                                    {t.leaveStatus === 'absent' ? 'Absent' : 'On Leave'} · Day{' '}
                                    {t.leaveDays}
                                  </span>{' '}
                                  · {t.leaveDays > 3 ? 'Extended Leave Policy (Sub + Free Mix)' : '1–3 Day Full Substitution'}
                                  {t.leaveReason ? ` · ${t.leaveReason}` : ''}
                                </div>
                              </div>
                              <div className="text-xs font-mono text-[#2E3A2F] tabular-nums">
                                {subCount} substituted · {freeCount} free
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </section>

                <section className="lg:col-span-5 bg-[#FDFCF8] border border-[#D9C9B2] rounded-lg p-6 space-y-4">
                  <div>
                    <h2 className="font-editorial text-xl font-semibold text-[#2E3A2F]">
                      Monthly Saturday Calendar
                    </h2>
                    <p className="text-xs text-[#5C665B] mt-0.5">
                      Every 2nd &amp; 4th Saturday is a scheduled holiday for both students and
                      teachers.
                    </p>
                  </div>
                  <div className="divide-y divide-[#D9C9B2]/70 text-sm">
                    {monthSaturdays.map((sat) => (
                      <div
                        key={sat.dateStr}
                        className="py-2.5 flex items-center justify-between gap-2"
                      >
                        <button
                          type="button"
                          onClick={() => onChangeDate(sat.dateStr)}
                          className="text-left hover:underline text-[#2E3A2F] cursor-pointer"
                        >
                          {sat.label}
                        </button>
                        <span
                          className={`text-xs font-medium ${
                            sat.isHoliday ? 'text-[#C96F4F]' : 'text-[#6B7F5B]'
                          }`}
                        >
                          {sat.isHoliday ? 'School Leave (Off)' : 'Working Saturday'}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          )}

          {/* ================================================================ */}
          {/* TAB 2: TEACHER LEAVE & SMART SUBSTITUTION DESK                   */}
          {/* ================================================================ */}
          {activeTab === 'substitutions' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="font-editorial text-3xl font-semibold text-[#2E3A2F]">
                    Teacher Leave &amp; Smart Substitutions
                  </h1>
                  <p className="text-sm text-[#5C665B] mt-1">
                    1–3 day absences automatically assign free teachers. Absences exceeding 3 days
                    balance core substitutions with supervised Free Periods.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={saving || holiday.isHoliday}
                  onClick={handleRecomputeAllSubstitutions}
                  className="px-4 py-2 text-xs font-medium border border-[#D9C9B2] bg-[#FDFCF8] text-[#2E3A2F] rounded-md hover:bg-[#EFECE2] transition-colors flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${saving ? 'animate-spin' : ''}`} />
                  <span>Auto-Rebalance All Periods</span>
                </button>
              </div>

              {/* Record Teacher Leave Form */}
              <form
                onSubmit={handleApplyTeacherLeave}
                className="bg-[#FDFCF8] border border-[#D9C9B2] rounded-lg p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4 items-end"
              >
                <div className="lg:col-span-4">
                  <label className="block text-xs font-medium text-[#2E3A2F] mb-1">
                    Select Teacher (48 Staff)
                  </label>
                  <select
                    value={leaveTeacherId}
                    onChange={(e) => {
                      setLeaveTeacherId(e.target.value);
                      const found = teacherMap.get(e.target.value);
                      if (found) {
                        setLeaveStatusInput(found.leaveStatus);
                        setLeaveDaysInput(Math.max(1, found.leaveDays || 1));
                        setLeaveReasonInput(found.leaveReason || '');
                      }
                    }}
                    className="w-full px-3 py-2 text-sm bg-[#F8F6EE] border border-[#D9C9B2] rounded-md"
                  >
                    {activeTeachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.id} · {t.name} (Class {t.assignedSectionId} · {t.subject})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="lg:col-span-2">
                  <label className="block text-xs font-medium text-[#2E3A2F] mb-1">
                    Status
                  </label>
                  <select
                    value={leaveStatusInput}
                    onChange={(e) => setLeaveStatusInput(e.target.value as LeaveStatus)}
                    className="w-full px-3 py-2 text-sm bg-[#F8F6EE] border border-[#D9C9B2] rounded-md"
                  >
                    <option value="present">Present</option>
                    <option value="absent">Absent</option>
                    <option value="on_leave">On Leave</option>
                  </select>
                </div>

                <div className="lg:col-span-2">
                  <label className="block text-xs font-medium text-[#2E3A2F] mb-1">
                    Absence Duration (Days)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    disabled={leaveStatusInput === 'present'}
                    value={leaveDaysInput}
                    onChange={(e) => setLeaveDaysInput(Number(e.target.value) || 1)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#F8F6EE] border border-[#D9C9B2] rounded-md disabled:opacity-50"
                  />
                </div>

                <div className="lg:col-span-2">
                  <label className="block text-xs font-medium text-[#2E3A2F] mb-1">
                    Reason (Optional)
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    disabled={leaveStatusInput === 'present'}
                    placeholder="e.g., Medical leave"
                    value={leaveReasonInput}
                    onChange={(e) => setLeaveReasonInput(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#F8F6EE] border border-[#D9C9B2] rounded-md disabled:opacity-50"
                  />
                </div>

                <div className="lg:col-span-2">
                  <button
                    type="submit"
                    disabled={saving}
                    className="w-full py-2 px-4 text-xs font-medium bg-[#2E3A2F] text-[#F8F6EE] rounded-md hover:bg-[#243025] transition-colors whitespace-nowrap disabled:opacity-60 cursor-pointer"
                  >
                    {saving ? 'Updating...' : 'Update & Auto-Assign'}
                  </button>
                </div>
              </form>

              {/* Active Absent Teachers Quick Return Bar */}
              {absentOrLeaveTeachers.length > 0 && (
                <div className="bg-[#FDFCF8] border border-[#D9C9B2] rounded-lg p-4 space-y-2.5">
                  <div className="text-xs font-semibold text-[#2E3A2F]">
                    Currently Absent / On Leave ({absentOrLeaveTeachers.length})
                  </div>
                  <div className="flex flex-wrap gap-3">
                    {absentOrLeaveTeachers.map((t) => (
                      <div
                        key={t.id}
                        className="flex items-center gap-3 px-3 py-2 rounded-md bg-[#F8F6EE] border border-[#D9C9B2] text-xs"
                      >
                        <span className="font-medium text-[#2E3A2F]">{t.name}</span>
                        <span className="font-mono text-[#C96F4F]">
                          {t.leaveDays}d {t.leaveStatus === 'absent' ? 'Absent' : 'Leave'}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleQuickMarkPresent(t)}
                          className="text-[#6B7F5B] hover:text-[#2E3A2F] font-medium underline cursor-pointer"
                        >
                          Mark Present
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Daily Substitutions Table with Manual Override */}
              <div className="bg-[#FDFCF8] border border-[#D9C9B2] rounded-lg overflow-hidden">
                <div className="px-5 py-4 border-b border-[#D9C9B2] flex items-center justify-between">
                  <h2 className="font-editorial text-lg font-semibold text-[#2E3A2F]">
                    Affected Periods &amp; Coverage ({selectedDate})
                  </h2>
                  <span className="text-xs font-mono text-[#5C665B] tabular-nums">
                    {substitutions.length} affected periods
                  </span>
                </div>

                {holiday.isHoliday ? (
                  <div className="p-8 text-center text-sm text-[#5C665B]">
                    No substitutions required — {holiday.reason}.
                  </div>
                ) : substitutions.length === 0 ? (
                  <div className="p-8 text-center text-sm text-[#5C665B]">
                    All scheduled classes are covered by their regular teachers today.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[#D9C9B2] bg-[#F8F6EE]/70 text-xs text-[#5C665B]">
                          <th className="py-2.5 px-4 font-medium w-28">Period</th>
                          <th className="py-2.5 px-4 font-medium w-24">Class</th>
                          <th className="py-2.5 px-4 font-medium">Subject</th>
                          <th className="py-2.5 px-4 font-medium">Absent Teacher</th>
                          <th className="py-2.5 px-4 font-medium w-32">Policy</th>
                          <th className="py-2.5 px-4 font-medium w-72">Assigned Coverage (Override)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#D9C9B2]/60 text-sm">
                        {substitutions.map((sub) => {
                          const periodInfo = BELL_SCHEDULE.find((b) => b.period === sub.period);
                          const usedInSamePeriod = new Set(
                            substitutions
                              .filter(
                                (other) =>
                                  other.id !== sub.id &&
                                  other.period === sub.period &&
                                  other.mode === 'substitute' &&
                                  other.substituteTeacherId
                              )
                              .map((other) => other.substituteTeacherId)
                          );
                          const freeList = holiday.dayKey
                            ? findFreeTeachersForPeriod(
                                holiday.dayKey,
                                sub.period,
                                teachers,
                                timetables,
                                usedInSamePeriod
                              )
                            : [];

                          return (
                            <tr key={sub.id} className="hover:bg-[#F8F6EE]/50">
                              <td className="py-3 px-4 font-mono text-xs tabular-nums">
                                <div className="font-semibold text-[#2E3A2F]">P{sub.period}</div>
                                <div className="text-[#5C665B] text-[11px]">
                                  {periodInfo?.displayRange}
                                </div>
                              </td>
                              <td className="py-3 px-4 font-mono text-xs font-semibold text-[#2E3A2F]">
                                {sub.sectionId}
                              </td>
                              <td className="py-3 px-4 text-[#2E3A2F]">{sub.subject}</td>
                              <td className="py-3 px-4">
                                <div className="text-sm font-medium text-[#2E3A2F]">
                                  {sub.originalTeacherName}
                                </div>
                                <div className="text-xs font-mono text-[#C96F4F]">
                                  {sub.originalTeacherId} · {sub.absenceDayCount}d away
                                </div>
                              </td>
                              <td className="py-3 px-4 text-xs">
                                {sub.absenceDayCount > 3 ? (
                                  <span className="text-[#C96F4F] font-medium">
                                    Extended (&gt;3d)
                                  </span>
                                ) : (
                                  <span className="text-[#6B7F5B] font-medium">Short (1–3d)</span>
                                )}
                              </td>
                              <td className="py-3 px-4">
                                <select
                                  value={
                                    sub.mode === 'free_period'
                                      ? '__FREE__'
                                      : sub.substituteTeacherId
                                  }
                                  onChange={(e) =>
                                    handleOverrideSubstitution(sub.id, e.target.value)
                                  }
                                  className={`w-full px-2.5 py-1.5 text-xs rounded-md border ${
                                    sub.mode === 'free_period'
                                      ? 'bg-[#C96F4F]/10 border-[#C96F4F]/40 text-[#8F4329] font-medium'
                                      : 'bg-[#F8F6EE] border-[#D9C9B2] text-[#2E3A2F]'
                                  }`}
                                >
                                  <option value="__FREE__">
                                    Free / Supervised Self-Study Period
                                  </option>
                                  {sub.mode === 'substitute' &&
                                    sub.substituteTeacherId &&
                                    !freeList.some((f) => f.id === sub.substituteTeacherId) && (
                                      <option value={sub.substituteTeacherId}>
                                        {sub.substituteTeacherName} ({sub.substituteTeacherId}) — Current
                                      </option>
                                    )}
                                  {freeList.map((ft) => (
                                    <option key={ft.id} value={ft.id}>
                                      {ft.name} ({ft.id} · Free · {ft.gradeBand})
                                    </option>
                                  ))}
                                </select>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================================================================ */}
          {/* TAB 3: MASTER TIMETABLE & CO-CURRICULAR AUDIT                    */}
          {/* ================================================================ */}
          {activeTab === 'timetable' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="font-editorial text-3xl font-semibold text-[#2E3A2F]">
                    Master Timetable &amp; Co-Curricular Matrix
                  </h1>
                  <p className="text-sm text-[#5C665B] mt-1">
                    Click any instructional period cell in Section View to edit subject, activity,
                    or assigned teacher.
                  </p>
                </div>

                <div className="inline-flex p-0.5 rounded-md bg-[#EFECE2] border border-[#D9C9B2]">
                  <button
                    type="button"
                    onClick={() => setTimetableViewMode('section')}
                    className={`px-3 py-1.5 text-xs font-medium rounded cursor-pointer ${
                      timetableViewMode === 'section'
                        ? 'bg-[#2E3A2F] text-[#F8F6EE]'
                        : 'text-[#5C665B] hover:text-[#2E3A2F]'
                    }`}
                  >
                    By Section (48)
                  </button>
                  <button
                    type="button"
                    onClick={() => setTimetableViewMode('teacher')}
                    className={`px-3 py-1.5 text-xs font-medium rounded cursor-pointer ${
                      timetableViewMode === 'teacher'
                        ? 'bg-[#2E3A2F] text-[#F8F6EE]'
                        : 'text-[#5C665B] hover:text-[#2E3A2F]'
                    }`}
                  >
                    By Teacher (48)
                  </button>
                </div>
              </div>

              {/* Live Mathematical Audit Strip */}
              <div className="bg-[#FDFCF8] border border-[#D9C9B2] rounded-lg p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4 text-xs">
                  <div className="flex flex-wrap items-center gap-3 text-[#2E3A2F]">
                    <span className="font-mono font-semibold text-[#6B7F5B]">
                      {timetableAudit.teachersExactSixPlusOne}/{activeTeachers.length} Teachers on 6+1 Load
                    </span>
                    <span className="text-[#D9C9B2]">·</span>
                    <span className="font-mono font-semibold">
                      {timetableAudit.conflictCount} Double-Bookings
                    </span>
                    <span className="text-[#D9C9B2]">·</span>
                    <span className="font-mono">
                      Max {timetableAudit.maxCoCurricularPerSectionWeek} Co-Curricular/Week · Max{' '}
                      {timetableAudit.maxCoCurricularPerSectionDay}/Day
                    </span>
                  </div>
                  <span className="text-xs font-medium text-[#6B7F5B]">
                    {timetableAudit.mondayIsLowest
                      ? 'Verified: Monday has the fewest co-curricular classes school-wide'
                      : 'Notice: Adjust Monday slots to keep Monday lowest'}
                  </span>
                </div>

                {/* School-wide Co-Curricular Distribution by Day */}
                <div className="grid grid-cols-6 gap-2.5 pt-2 border-t border-[#D9C9B2]/60">
                  {DAY_KEYS.map((d) => {
                    const count = timetableAudit.coCurricularByDay[d];
                    const isMon = d === 'Mon';
                    return (
                      <div
                        key={d}
                        className={`p-2.5 rounded border text-xs ${
                          isMon
                            ? 'bg-[#6B7F5B]/10 border-[#6B7F5B]/40'
                            : 'bg-[#F8F6EE]/70 border-[#D9C9B2]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-[#2E3A2F]">{d}</span>
                          <span className="font-mono tabular-nums font-semibold text-[#2E3A2F]">
                            {count}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#5C665B] mt-0.5">
                          {isMon ? 'Least school-wide' : 'Activity rotation'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {timetableViewMode === 'section' ? (
                <div className="bg-[#FDFCF8] border border-[#D9C9B2] rounded-lg overflow-hidden">
                  <div className="px-5 py-4 border-b border-[#D9C9B2] flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <label
                        htmlFor="tt-section-select"
                        className="text-xs font-medium text-[#5C665B]"
                      >
                        Section Timetable
                      </label>
                      <select
                        id="tt-section-select"
                        value={selectedSectionId}
                        onChange={(e) => setSelectedSectionId(e.target.value)}
                        className="px-3 py-1.5 text-sm font-mono bg-[#F8F6EE] border border-[#D9C9B2] rounded-md text-[#2E3A2F]"
                      >
                        {allSectionIds.map((sec) => (
                          <option key={sec} value={sec}>
                            Class {sec}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="text-xs text-[#5C665B]">
                      Click any class cell to edit subject, co-curricular activity, or teacher
                    </div>
                  </div>

                  {activeSectionTimetable && (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse min-w-[820px]">
                        <thead>
                          <tr className="border-b border-[#D9C9B2] bg-[#F8F6EE]/80 text-xs text-[#5C665B]">
                            <th className="py-3 px-4 font-medium w-32">Period / Time</th>
                            {DAY_KEYS.map((d) => (
                              <th key={d} className="py-3 px-3 font-medium">
                                {DAY_LABELS[d]}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#D9C9B2]/60 text-xs">
                          {BELL_SCHEDULE.map((bell) => (
                            <tr
                              key={bell.period}
                              className={bell.isLunch ? 'bg-[#EFECE2]/65' : ''}
                            >
                              <td className="py-3 px-4 font-mono tabular-nums align-top">
                                <div className="font-semibold text-[#2E3A2F]">
                                  {bell.isLunch ? 'Lunch (P5)' : `Period ${bell.period}`}
                                </div>
                                <div className="text-[11px] text-[#5C665B]">
                                  {bell.displayRange} ({bell.durationMinutes}m)
                                </div>
                              </td>
                              {DAY_KEYS.map((d) => {
                                const slot = activeSectionTimetable.days[d]?.find(
                                  (s) => s.period === bell.period
                                );
                                if (!slot || bell.isLunch) {
                                  return (
                                    <td
                                      key={d}
                                      className="py-3 px-3 text-[#5C665B] italic"
                                    >
                                      30 min Lunch Break
                                    </td>
                                  );
                                }
                                const tch = slot.teacherId
                                  ? teacherMap.get(slot.teacherId)
                                  : null;
                                return (
                                  <td key={d} className="p-2 align-top">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        openSlotEditor(activeSectionTimetable, d, slot)
                                      }
                                      className={`w-full text-left p-2.5 rounded border transition-colors cursor-pointer ${
                                        slot.type === 'cocurricular'
                                          ? 'bg-[#6B7F5B]/12 border-[#6B7F5B]/35 hover:border-[#2E3A2F]'
                                          : slot.type === 'self_study'
                                          ? 'bg-[#D9C9B2]/25 border-[#D9C9B2] hover:border-[#2E3A2F]'
                                          : 'bg-[#FDFCF8] border-[#D9C9B2]/80 hover:border-[#2E3A2F]'
                                      }`}
                                    >
                                      <div className="font-semibold text-[#2E3A2F] leading-snug">
                                        {slot.subject}
                                      </div>
                                      <div className="text-[11px] text-[#5C665B] mt-1 truncate">
                                        {tch
                                          ? `${tch.name} (${tch.id})`
                                          : slot.type === 'cocurricular'
                                          ? 'Co-Curricular Rotation'
                                          : 'Supervised Study'}
                                      </div>
                                    </button>
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              ) : (
                /* By Teacher Weekly View */
                <div className="bg-[#FDFCF8] border border-[#D9C9B2] rounded-lg overflow-hidden">
                  <div className="px-5 py-4 border-b border-[#D9C9B2] flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <label
                        htmlFor="tt-teacher-select"
                        className="text-xs font-medium text-[#5C665B]"
                      >
                        Teacher Load Schedule
                      </label>
                      <select
                        id="tt-teacher-select"
                        value={selectedTeacherForTT}
                        onChange={(e) => setSelectedTeacherForTT(e.target.value)}
                        className="px-3 py-1.5 text-sm bg-[#F8F6EE] border border-[#D9C9B2] rounded-md text-[#2E3A2F]"
                      >
                        {teachers.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.id} · {t.name} ({t.subject} · Class {t.assignedSectionId})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="text-xs font-mono text-[#6B7F5B]">
                      6 Teaching Sessions + 1 Free Period per day
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[820px]">
                      <thead>
                        <tr className="border-b border-[#D9C9B2] bg-[#F8F6EE]/80 text-xs text-[#5C665B]">
                          <th className="py-3 px-4 font-medium w-32">Period / Time</th>
                          {DAY_KEYS.map((d) => (
                            <th key={d} className="py-3 px-3 font-medium">
                              {DAY_LABELS[d]}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#D9C9B2]/60 text-xs">
                        {BELL_SCHEDULE.map((bell) => (
                          <tr
                            key={bell.period}
                            className={bell.isLunch ? 'bg-[#EFECE2]/65' : ''}
                          >
                            <td className="py-3 px-4 font-mono tabular-nums">
                              <div className="font-semibold text-[#2E3A2F]">
                                {bell.isLunch ? 'Lunch (P5)' : `Period ${bell.period}`}
                              </div>
                              <div className="text-[11px] text-[#5C665B]">
                                {bell.displayRange}
                              </div>
                            </td>
                            {DAY_KEYS.map((d) => {
                              if (bell.isLunch) {
                                return (
                                  <td key={d} className="py-3 px-3 text-[#5C665B] italic">
                                    Lunch Break
                                  </td>
                                );
                              }
                              const assignment = teacherWeeklySchedule[d]?.[bell.period];
                              return (
                                <td key={d} className="py-3 px-3">
                                  {assignment ? (
                                    <div>
                                      <div className="font-semibold text-[#2E3A2F]">
                                        Class {assignment.sectionId}
                                      </div>
                                      <div className="text-[11px] text-[#5C665B]">
                                        {assignment.subject}
                                      </div>
                                    </div>
                                  ) : (
                                    <span className="font-medium text-[#6B7F5B]">
                                      Free Period
                                    </span>
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================================================================ */}
          {/* TAB 4: STAFF DIRECTORY (48 TEACHERS + CREDENTIALS + EDIT/LEAVE)  */}
          {/* ================================================================ */}
          {activeTab === 'staff' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="font-editorial text-3xl font-semibold text-[#2E3A2F]">
                    Staff Directory &amp; Credentials
                  </h1>
                  <p className="text-sm text-[#5C665B] mt-1">
                    Edit teacher names, subjects, assigned sections, mark staff who have left
                    school, or add replacement teachers.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowAddTeacher(true)}
                  className="px-4 py-2 text-xs font-medium bg-[#2E3A2F] text-[#F8F6EE] rounded-md hover:bg-[#243025] transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Teacher</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3 pb-4 border-b border-[#D9C9B2]">
                <input
                  type="text"
                  placeholder="Search teacher name, ID, subject, or section..."
                  value={staffSearch}
                  onChange={(e) => setStaffSearch(e.target.value)}
                  className="px-3.5 py-2 text-sm bg-[#FDFCF8] border border-[#D9C9B2] rounded-md w-72"
                />

                <select
                  value={staffBandFilter}
                  onChange={(e) => setStaffBandFilter(e.target.value as 'ALL' | GradeBand)}
                  className="px-3 py-2 text-xs bg-[#FDFCF8] border border-[#D9C9B2] rounded-md"
                >
                  <option value="ALL">All Grade Bands</option>
                  <option value="Foundational">Foundational (LKG–UKG)</option>
                  <option value="Primary">Primary (1–3)</option>
                  <option value="Middle">Middle (4–7)</option>
                  <option value="Secondary">Secondary (8–10)</option>
                </select>

                <div className="inline-flex p-0.5 rounded-md bg-[#EFECE2] border border-[#D9C9B2]">
                  {(['all', 'active', 'left'] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setStaffStatusFilter(s)}
                      className={`px-2.5 py-1 text-xs font-medium rounded capitalize cursor-pointer ${
                        staffStatusFilter === s
                          ? 'bg-[#2E3A2F] text-[#F8F6EE]'
                          : 'text-[#5C665B]'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-[#FDFCF8] border border-[#D9C9B2] rounded-lg overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#D9C9B2] bg-[#F8F6EE]/70 text-xs text-[#5C665B]">
                        <th className="py-2.5 px-4 font-medium w-24">Staff ID</th>
                        <th className="py-2.5 px-4 font-medium">Teacher Name</th>
                        <th className="py-2.5 px-4 font-medium">Subject</th>
                        <th className="py-2.5 px-4 font-medium w-28">Class Teacher</th>
                        <th className="py-2.5 px-4 font-medium w-32">Today / Status</th>
                        <th className="py-2.5 px-4 font-medium w-44">Issued Login Code</th>
                        <th className="py-2.5 px-4 font-medium text-right w-24">Edit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#D9C9B2]/60 text-sm">
                      {filteredTeachers.map((t) => {
                        const cred = teacherCreds[t.id];
                        const revealed = Boolean(revealedTeacherIds[t.id]);
                        return (
                          <tr
                            key={t.id}
                            className={
                              t.employmentStatus === 'left'
                                ? 'bg-[#EFECE2]/45 text-[#5C665B]'
                                : 'hover:bg-[#F8F6EE]/60'
                            }
                          >
                            <td className="py-2.5 px-4 font-mono text-xs tabular-nums text-[#5C665B]">
                              {t.id}
                            </td>
                            <td className="py-2.5 px-4 font-medium text-[#2E3A2F]">
                              <span className={t.employmentStatus === 'left' ? 'line-through text-[#5C665B]' : ''}>
                                {t.name}
                              </span>
                            </td>
                            <td className="py-2.5 px-4 text-xs text-[#5C665B]">{t.subject}</td>
                            <td className="py-2.5 px-4 font-mono text-xs text-[#2E3A2F]">
                              Class {t.assignedSectionId}
                            </td>
                            <td className="py-2.5 px-4 text-xs font-medium">
                              {t.employmentStatus === 'left' ? (
                                <span className="text-[#C96F4F] inline-flex items-center gap-1">
                                  <UserMinus className="w-3 h-3" /> Left School
                                </span>
                              ) : t.leaveStatus === 'present' ? (
                                <span className="text-[#6B7F5B]">Present</span>
                              ) : (
                                <span className="text-[#C96F4F]">
                                  {t.leaveStatus === 'absent' ? 'Absent' : 'On Leave'} ({t.leaveDays}d)
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 px-4">
                              <div className="flex items-center gap-2 font-mono text-xs">
                                <span className="tabular-nums">
                                  {revealed ? cred?.issuedCode || '—' : '••••••••'}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setRevealedTeacherIds((p) => ({ ...p, [t.id]: !p[t.id] }))
                                  }
                                  className="text-[#5C665B] hover:text-[#2E3A2F] cursor-pointer"
                                  aria-label="Reveal staff password"
                                >
                                  {revealed ? (
                                    <EyeOff className="w-3.5 h-3.5" />
                                  ) : (
                                    <Eye className="w-3.5 h-3.5" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard?.writeText(
                                      `Staff ID: ${t.id} | Password: ${cred?.issuedCode || ''}`
                                    );
                                    setCopiedId(t.id);
                                    setTimeout(() => setCopiedId(null), 1600);
                                  }}
                                  className="text-[#5C665B] hover:text-[#2E3A2F] cursor-pointer"
                                  aria-label="Copy staff credentials"
                                >
                                  {copiedId === t.id ? (
                                    <Check className="w-3.5 h-3.5 text-[#6B7F5B]" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              </div>
                            </td>
                            <td className="py-2.5 px-4 text-right">
                              <button
                                type="button"
                                onClick={() => openEditTeacher(t)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium border border-[#D9C9B2] rounded text-[#2E3A2F] hover:bg-[#EFECE2] cursor-pointer"
                              >
                                <Edit3 className="w-3 h-3" />
                                <span>Edit</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ================================================================ */}
          {/* TAB 5: STUDENT DIRECTORY (ALL 48 SECTIONS / 1,680+ STUDENTS)     */}
          {/* ================================================================ */}
          {activeTab === 'students' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-editorial text-3xl font-semibold text-[#2E3A2F]">
                  Student Directory &amp; Credentials
                </h1>
                <p className="text-sm text-[#5C665B] mt-1">
                  Principal access across all 48 sections ({totalActiveStudents.toLocaleString()}{' '}
                  active students). Edit student names, record departures, admit new students, or
                  reset login codes.
                </p>
              </div>
              <StudentRosterEditor
                sectionId={selectedSectionId}
                availableSections={allSectionIds}
                onChangeSection={setSelectedSectionId}
                onNotify={notify}
              />
            </div>
          )}

          {/* ================================================================ */}
          {/* TAB 6: GLOBAL ATTENDANCE & STUDY DIARIES                         */}
          {/* ================================================================ */}
          {activeTab === 'diaries' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-editorial text-3xl font-semibold text-[#2E3A2F]">
                  School Attendance &amp; Study Diaries
                </h1>
                <p className="text-sm text-[#5C665B] mt-1">
                  Inspect and edit daily attendance registers and student homework diaries for any
                  of the 48 school sections.
                </p>
              </div>
              <AttendanceDiaryPanel
                sectionId={selectedSectionId}
                availableSections={allSectionIds}
                onChangeSection={setSelectedSectionId}
                selectedDate={selectedDate}
                actorLabel={`${schoolConfig.principalName} (Principal)`}
                actorId={session.portalId}
                onNotify={notify}
              />
            </div>
          )}

          {/* ================================================================ */}
          {/* TAB 7: SCHOOL & PRINCIPAL CREDENTIAL SETTINGS                    */}
          {/* ================================================================ */}
          {activeTab === 'settings' && (
            <div className="max-w-2xl space-y-6">
              <div>
                <h1 className="font-editorial text-3xl font-semibold text-[#2E3A2F]">
                  School &amp; Principal Settings
                </h1>
                <p className="text-sm text-[#5C665B] mt-1">
                  Update institutional identity or rotate the Principal Staff Login password.
                </p>
              </div>

              <form
                onSubmit={handleSaveSchoolSettings}
                className="bg-[#FDFCF8] border border-[#D9C9B2] rounded-lg p-6 space-y-4"
              >
                <div>
                  <label className="block text-xs font-medium text-[#2E3A2F] mb-1">
                    School Name
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={settingsSchoolName}
                    onChange={(e) => setSettingsSchoolName(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm bg-[#F8F6EE] border border-[#D9C9B2] rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#2E3A2F] mb-1">
                    Principal Display Name
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={settingsPrincipalName}
                    onChange={(e) => setSettingsPrincipalName(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm bg-[#F8F6EE] border border-[#D9C9B2] rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#2E3A2F] mb-1">
                    Rotate Principal Portal Password (Optional)
                  </label>
                  <input
                    type="password"
                    minLength={6}
                    placeholder="Leave blank to keep current password"
                    value={settingsNewPass}
                    onChange={(e) => setSettingsNewPass(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm bg-[#F8F6EE] border border-[#D9C9B2] rounded-md"
                  />
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2 text-xs font-medium bg-[#2E3A2F] text-[#F8F6EE] rounded-md hover:bg-[#243025] flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{saving ? 'Saving...' : 'Save School Settings'}</span>
                  </button>
                </div>
              </form>
            </div>
          )}
        </>
      )}

      {/* ==================================================================== */}
      {/* MODALS: EDIT TEACHER / ADD TEACHER / EDIT TIMETABLE SLOT             */}
      {/* ==================================================================== */}
      {editingTeacher && (
        <div className="fixed inset-0 z-50 bg-[#2E3A2F]/50 flex items-center justify-center p-4">
          <div className="bg-[#FDFCF8] border border-[#D9C9B2] rounded-lg max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-editorial text-xl font-semibold text-[#2E3A2F]">
                  Edit Staff Member
                </h3>
                <p className="text-xs font-mono text-[#5C665B]">{editingTeacher.id}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingTeacher(null)}
                className="text-[#5C665B] hover:text-[#2E3A2F] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTeacherEdit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-[#2E3A2F] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={editTchName}
                  onChange={(e) => setEditTchName(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F8F6EE] border border-[#D9C9B2] rounded-md"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#2E3A2F] mb-1">Subject</label>
                  <input
                    type="text"
                    required
                    maxLength={60}
                    value={editTchSubject}
                    onChange={(e) => setEditTchSubject(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#F8F6EE] border border-[#D9C9B2] rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#2E3A2F] mb-1">
                    Class Teacher Of
                  </label>
                  <select
                    value={editTchSection}
                    onChange={(e) => setEditTchSection(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-[#F8F6EE] border border-[#D9C9B2] rounded-md"
                  >
                    {allSectionIds.map((sec) => (
                      <option key={sec} value={sec}>
                        {sec}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#2E3A2F] mb-1">
                    Grade Band
                  </label>
                  <select
                    value={editTchBand}
                    onChange={(e) => setEditTchBand(e.target.value as GradeBand)}
                    className="w-full px-3 py-2 text-sm bg-[#F8F6EE] border border-[#D9C9B2] rounded-md"
                  >
                    <option value="Foundational">Foundational</option>
                    <option value="Primary">Primary</option>
                    <option value="Middle">Middle</option>
                    <option value="Secondary">Secondary</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#2E3A2F] mb-1">
                    Employment Status
                  </label>
                  <select
                    value={editTchStatus}
                    onChange={(e) => setEditTchStatus(e.target.value as 'active' | 'left')}
                    className="w-full px-3 py-2 text-sm bg-[#F8F6EE] border border-[#D9C9B2] rounded-md"
                  >
                    <option value="active">Active Staff</option>
                    <option value="left">Left School</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#2E3A2F] mb-1">Phone</label>
                <input
                  type="text"
                  maxLength={32}
                  value={editTchPhone}
                  onChange={(e) => setEditTchPhone(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-[#F8F6EE] border border-[#D9C9B2] rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#2E3A2F] mb-1">
                  Reset Staff Login Password (Optional)
                </label>
                <input
                  type="text"
                  maxLength={64}
                  placeholder="Leave blank to keep existing password"
                  value={editTchNewCode}
                  onChange={(e) => setEditTchNewCode(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-[#F8F6EE] border border-[#D9C9B2] rounded-md"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingTeacher(null)}
                  className="px-4 py-2 text-xs font-medium border border-[#D9C9B2] rounded-md cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-medium bg-[#2E3A2F] text-[#F8F6EE] rounded-md disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save Staff Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAddTeacher && (
        <div className="fixed inset-0 z-50 bg-[#2E3A2F]/50 flex items-center justify-center p-4">
          <div className="bg-[#FDFCF8] border border-[#D9C9B2] rounded-lg max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-editorial text-xl font-semibold text-[#2E3A2F]">
                Add New / Replacement Teacher
              </h3>
              <button
                type="button"
                onClick={() => setShowAddTeacher(false)}
                className="text-[#5C665B] hover:text-[#2E3A2F] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddTeacher} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#2E3A2F] mb-1">
                    Staff ID (Auto if blank)
                  </label>
                  <input
                    type="text"
                    placeholder={`TCH${String(teachers.length + 1).padStart(3, '0')}`}
                    value={newTchId}
                    onChange={(e) => setNewTchId(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 text-sm font-mono bg-[#F8F6EE] border border-[#D9C9B2] rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#2E3A2F] mb-1">
                    Assigned Section
                  </label>
                  <select
                    value={newTchSection}
                    onChange={(e) => setNewTchSection(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-[#F8F6EE] border border-[#D9C9B2] rounded-md"
                  >
                    {allSectionIds.map((sec) => (
                      <option key={sec} value={sec}>
                        {sec}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#2E3A2F] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  placeholder="e.g., Dr. Rohan Kulkarni"
                  value={newTchName}
                  onChange={(e) => setNewTchName(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F8F6EE] border border-[#D9C9B2] rounded-md"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#2E3A2F] mb-1">Subject</label>
                  <input
                    type="text"
                    required
                    maxLength={60}
                    placeholder="e.g., Mathematics"
                    value={newTchSubject}
                    onChange={(e) => setNewTchSubject(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#F8F6EE] border border-[#D9C9B2] rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#2E3A2F] mb-1">
                    Grade Band
                  </label>
                  <select
                    value={newTchBand}
                    onChange={(e) => setNewTchBand(e.target.value as GradeBand)}
                    className="w-full px-3 py-2 text-sm bg-[#F8F6EE] border border-[#D9C9B2] rounded-md"
                  >
                    <option value="Foundational">Foundational</option>
                    <option value="Primary">Primary</option>
                    <option value="Middle">Middle</option>
                    <option value="Secondary">Secondary</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#2E3A2F] mb-1">Phone</label>
                  <input
                    type="text"
                    placeholder="+91 98XXXXXXXX"
                    value={newTchPhone}
                    onChange={(e) => setNewTchPhone(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-[#F8F6EE] border border-[#D9C9B2] rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#2E3A2F] mb-1">
                    Initial Password
                  </label>
                  <input
                    type="text"
                    placeholder="Auto-generated"
                    value={newTchCode}
                    onChange={(e) => setNewTchCode(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-[#F8F6EE] border border-[#D9C9B2] rounded-md"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddTeacher(false)}
                  className="px-4 py-2 text-xs font-medium border border-[#D9C9B2] rounded-md cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-medium bg-[#2E3A2F] text-[#F8F6EE] rounded-md disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Adding...' : 'Add Teacher'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingSlotCtx && (
        <div className="fixed inset-0 z-50 bg-[#2E3A2F]/50 flex items-center justify-center p-4">
          <div className="bg-[#FDFCF8] border border-[#D9C9B2] rounded-lg max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-editorial text-xl font-semibold text-[#2E3A2F]">
                  Edit Timetable Slot
                </h3>
                <p className="text-xs font-mono text-[#5C665B]">
                  Class {editingSlotCtx.timetable.sectionId} · {DAY_LABELS[editingSlotCtx.dayKey]}{' '}
                  · Period {editingSlotCtx.slot.period}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingSlotCtx(null)}
                className="text-[#5C665B] hover:text-[#2E3A2F] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSlotEdit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#2E3A2F] mb-1">Slot Type</label>
                <select
                  value={slotType}
                  onChange={(e) => {
                    const val = e.target.value as PeriodKind;
                    setSlotType(val);
                    if (val === 'cocurricular') {
                      setSlotSubject('Music');
                      setSlotTeacherId('');
                    } else if (val === 'self_study') {
                      setSlotSubject('Library & Guided Study');
                      setSlotTeacherId('');
                    }
                  }}
                  className="w-full px-3 py-2 text-sm bg-[#F8F6EE] border border-[#D9C9B2] rounded-md"
                >
                  <option value="academic">Academic Class</option>
                  <option value="cocurricular">Co-Curricular Activity</option>
                  <option value="self_study">Library &amp; Guided Study</option>
                </select>
              </div>

              {slotType === 'cocurricular' ? (
                <div>
                  <label className="block text-xs font-medium text-[#2E3A2F] mb-1">
                    Activity
                  </label>
                  <select
                    value={slotSubject}
                    onChange={(e) => setSlotSubject(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#F8F6EE] border border-[#D9C9B2] rounded-md"
                  >
                    {CO_CURRICULAR_ACTIVITIES.map((act) => (
                      <option key={act} value={act}>
                        {act}
                      </option>
                    ))}
                  </select>
                </div>
              ) : slotType === 'academic' ? (
                <>
                  <div>
                    <label className="block text-xs font-medium text-[#2E3A2F] mb-1">
                      Subject Name
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={60}
                      value={slotSubject}
                      onChange={(e) => setSlotSubject(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-[#F8F6EE] border border-[#D9C9B2] rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#2E3A2F] mb-1">
                      Assigned Teacher
                    </label>
                    <select
                      value={slotTeacherId}
                      onChange={(e) => {
                        setSlotTeacherId(e.target.value);
                        const chosen = teacherMap.get(e.target.value);
                        if (chosen) setSlotSubject(chosen.subject);
                      }}
                      className="w-full px-3 py-2 text-sm bg-[#F8F6EE] border border-[#D9C9B2] rounded-md"
                    >
                      <option value="">Unassigned</option>
                      {activeTeachers.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.id} · {t.name} ({t.subject})
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              ) : null}

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingSlotCtx(null)}
                  className="px-4 py-2 text-xs font-medium border border-[#D9C9B2] rounded-md cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-medium bg-[#2E3A2F] text-[#F8F6EE] rounded-md disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Update Slot'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </WorkspaceShell>
  );
};

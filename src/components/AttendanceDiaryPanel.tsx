import React, { useEffect, useState } from 'react';
import { BookOpenCheck, CheckCheck, Loader2, Save, Users } from 'lucide-react';
import {
  formatReadableDate,
  getHolidayStatus,
  getNextWorkingDate,
} from '../lib/bellAndCalendar';
import {
  fetchAttendance,
  fetchDiary,
  fetchSectionRoster,
  fetchSectionTimetable,
  saveAttendanceRecord,
  saveDiaryEntry,
} from '../services/schoolFirestore';
import type {
  AttendanceState,
  DiaryDoc,
  SectionRoster,
  TimetableDoc,
} from '../types/school';

interface AttendanceDiaryPanelProps {
  sectionId: string;
  availableSections?: string[];
  onChangeSection?: (sectionId: string) => void;
  selectedDate: string;
  actorLabel: string;
  actorId: string;
  defaultMode?: 'attendance' | 'diary';
  lockMode?: 'attendance' | 'diary';
  onNotify: (msg: string) => void;
}

export const AttendanceDiaryPanel: React.FC<AttendanceDiaryPanelProps> = ({
  sectionId,
  availableSections,
  onChangeSection,
  selectedDate,
  actorLabel,
  actorId,
  defaultMode = 'attendance',
  lockMode,
  onNotify,
}) => {
  const [mode, setMode] = useState<'attendance' | 'diary'>(lockMode || defaultMode);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [roster, setRoster] = useState<SectionRoster | null>(null);
  const [timetable, setTimetable] = useState<TimetableDoc | null>(null);
  const [statuses, setStatuses] = useState<Record<string, AttendanceState>>({});
  const [attendanceMarkedBy, setAttendanceMarkedBy] = useState('');

  // Diary form fields
  const [todayTopics, setTodayTopics] = useState('');
  const [homework, setHomework] = useState('');
  const [tomorrowPlan, setTomorrowPlan] = useState('');
  const [specialNotice, setSpecialNotice] = useState('');
  const [diaryMeta, setDiaryMeta] = useState<DiaryDoc | null>(null);

  useEffect(() => {
    if (lockMode) setMode(lockMode);
  }, [lockMode]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      fetchSectionRoster(sectionId),
      fetchAttendance(sectionId, selectedDate),
      fetchDiary(sectionId, selectedDate),
      fetchSectionTimetable(sectionId),
    ])
      .then(([r, att, diary, tt]) => {
        if (!active) return;
        setRoster(r);
        setTimetable(tt);

        // Build default status map for active students
        const activeStudents = (r?.students || []).filter((s) => s.status === 'active');
        const nextStatuses: Record<string, AttendanceState> = {};
        for (const st of activeStudents) {
          nextStatuses[st.id] = att?.statuses?.[st.id] || 'present';
        }
        setStatuses(nextStatuses);
        setAttendanceMarkedBy(att?.markedBy || '');

        setDiaryMeta(diary);
        setTodayTopics(diary?.todayTopics || '');
        setHomework(diary?.homework || '');
        setTomorrowPlan(diary?.tomorrowPlan || '');
        setSpecialNotice(diary?.specialNotice || '');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [sectionId, selectedDate]);

  const holiday = getHolidayStatus(selectedDate);
  const nextWorkingDate = getNextWorkingDate(selectedDate);
  const nextWorkingHoliday = getHolidayStatus(nextWorkingDate);
  const tomorrowSlots =
    timetable && nextWorkingHoliday.dayKey
      ? timetable.days[nextWorkingHoliday.dayKey] || []
      : [];
  const tomorrowActivity = tomorrowSlots.find((s) => s.type === 'cocurricular');

  const activeStudents = (roster?.students || []).filter((s) => s.status === 'active');
  const departedCount = (roster?.students || []).length - activeStudents.length;

  const presentCount = activeStudents.filter((s) => statuses[s.id] === 'present').length;
  const absentCount = activeStudents.filter((s) => statuses[s.id] === 'absent').length;
  const lateCount = activeStudents.filter((s) => statuses[s.id] === 'late').length;

  const handleMarkAllPresent = () => {
    const next: Record<string, AttendanceState> = {};
    for (const st of activeStudents) next[st.id] = 'present';
    setStatuses(next);
  };

  const handleSaveAttendance = async () => {
    setSaving(true);
    try {
      await saveAttendanceRecord({
        sectionId,
        dateStr: selectedDate,
        markedBy: actorId,
        statuses,
      });
      setAttendanceMarkedBy(actorId);
      onNotify(`Attendance saved for Class ${sectionId} (${selectedDate})`);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveDiary = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const saved = await saveDiaryEntry({
        sectionId,
        dateStr: selectedDate,
        todayTopics,
        homework,
        tomorrowPlan,
        specialNotice,
        updatedBy: actorLabel,
      });
      setDiaryMeta(saved);
      onNotify(`Study diary updated for Class ${sectionId} (${selectedDate})`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#D9C9B2]">
        <div className="flex flex-wrap items-center gap-4">
          {availableSections && availableSections.length > 1 && onChangeSection ? (
            <div className="flex items-center gap-2">
              <label
                htmlFor="att-diary-section"
                className="text-xs font-medium text-[#5C665B] whitespace-nowrap"
              >
                Section
              </label>
              <select
                id="att-diary-section"
                value={sectionId}
                onChange={(e) => onChangeSection(e.target.value)}
                className="px-3 py-1.5 text-sm font-mono bg-[#FDFCF8] border border-[#D9C9B2] rounded-md text-[#2E3A2F]"
              >
                {availableSections.map((sec) => (
                  <option key={sec} value={sec}>
                    Class {sec}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="text-sm font-semibold text-[#2E3A2F]">
              Class {sectionId}
              <span className="text-[#5C665B] font-normal"> · {formatReadableDate(selectedDate)}</span>
            </div>
          )}

          {!lockMode && (
            <div className="inline-flex p-0.5 rounded-md bg-[#EFECE2] border border-[#D9C9B2]">
              <button
                type="button"
                onClick={() => setMode('attendance')}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  mode === 'attendance'
                    ? 'bg-[#2E3A2F] text-[#F8F6EE]'
                    : 'text-[#5C665B] hover:text-[#2E3A2F]'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Attendance Register</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('diary')}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  mode === 'diary'
                    ? 'bg-[#2E3A2F] text-[#F8F6EE]'
                    : 'text-[#5C665B] hover:text-[#2E3A2F]'
                }`}
              >
                <BookOpenCheck className="w-3.5 h-3.5" />
                <span>Study Diary &amp; Homework</span>
              </button>
            </div>
          )}
        </div>

        <div className="text-xs text-[#5C665B] font-mono tabular-nums">
          {activeStudents.length} active students
          {departedCount > 0 ? ` · ${departedCount} left school` : ''}
        </div>
      </div>

      {holiday.isHoliday && (
        <div className="p-4 rounded-md bg-[#C96F4F]/10 border border-[#C96F4F]/35 text-sm text-[#8F4329]">
          <strong className="font-semibold">Scheduled School Holiday:</strong> {holiday.reason}.
          Regular classes are paused on Sundays and every 2nd &amp; 4th Saturday.
        </div>
      )}

      {loading ? (
        <div className="py-12 flex items-center justify-center gap-2 text-sm text-[#5C665B]">
          <Loader2 className="w-4 h-4 animate-spin text-[#6B7F5B]" />
          <span>Loading Class {sectionId} records...</span>
        </div>
      ) : mode === 'attendance' ? (
        <div className="bg-[#FDFCF8] border border-[#D9C9B2] rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-[#D9C9B2] flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <span className="font-mono tabular-nums text-[#2E3A2F] font-semibold">
                Present: {presentCount}
              </span>
              <span className="text-[#D9C9B2]">·</span>
              <span className="font-mono tabular-nums text-[#C96F4F] font-semibold">
                Absent: {absentCount}
              </span>
              <span className="text-[#D9C9B2]">·</span>
              <span className="font-mono tabular-nums text-[#6B7F5B] font-semibold">
                Late: {lateCount}
              </span>
              {attendanceMarkedBy && (
                <>
                  <span className="text-[#D9C9B2]">·</span>
                  <span className="text-[#5C665B]">Last saved by {attendanceMarkedBy}</span>
                </>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleMarkAllPresent}
                className="px-3 py-1.5 text-xs font-medium border border-[#D9C9B2] text-[#2E3A2F] rounded-md hover:bg-[#EFECE2] transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5 text-[#6B7F5B]" />
                <span>Mark All Present</span>
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveAttendance}
                className="px-4 py-1.5 text-xs font-medium bg-[#2E3A2F] text-[#F8F6EE] rounded-md hover:bg-[#243025] transition-colors flex items-center gap-1.5 whitespace-nowrap disabled:opacity-60 cursor-pointer"
              >
                {saving ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                <span>Save Attendance</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#D9C9B2] bg-[#F8F6EE]/70 text-xs text-[#5C665B]">
                  <th className="py-2.5 px-5 font-medium w-16">Roll</th>
                  <th className="py-2.5 px-4 font-medium w-40">Student ID</th>
                  <th className="py-2.5 px-4 font-medium">Student Name</th>
                  <th className="py-2.5 px-5 font-medium text-right w-64">Daily Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D9C9B2]/60 text-sm">
                {activeStudents.map((st) => {
                  const current = statuses[st.id] || 'present';
                  return (
                    <tr key={st.id} className="hover:bg-[#F8F6EE]/60 transition-colors">
                      <td className="py-2.5 px-5 font-mono text-xs text-[#5C665B] tabular-nums">
                        {String(st.rollNo).padStart(2, '0')}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-xs text-[#5C665B] tabular-nums">
                        {st.id}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-[#2E3A2F]">{st.name}</td>
                      <td className="py-2.5 px-5 text-right">
                        <div className="inline-flex rounded-md border border-[#D9C9B2] bg-[#F8F6EE] p-0.5">
                          {(['present', 'absent', 'late'] as AttendanceState[]).map((val) => {
                            const selected = current === val;
                            return (
                              <button
                                key={val}
                                type="button"
                                onClick={() =>
                                  setStatuses((prev) => ({ ...prev, [st.id]: val }))
                                }
                                className={`px-2.5 py-1 text-xs font-medium rounded capitalize transition-colors cursor-pointer ${
                                  selected
                                    ? val === 'present'
                                      ? 'bg-[#6B7F5B] text-[#F8F6EE]'
                                      : val === 'absent'
                                      ? 'bg-[#C96F4F] text-[#F8F6EE]'
                                      : 'bg-[#2E3A2F] text-[#F8F6EE]'
                                    : 'text-[#5C665B] hover:text-[#2E3A2F]'
                                }`}
                              >
                                {val}
                              </button>
                            );
                          })}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Study Diary & Homework Editor */
        <form
          onSubmit={handleSaveDiary}
          className="bg-[#FDFCF8] border border-[#D9C9B2] rounded-lg p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#D9C9B2]">
            <div>
              <h3 className="font-editorial text-xl font-semibold text-[#2E3A2F]">
                Class {sectionId} Daily Study Diary
              </h3>
              <p className="text-xs text-[#5C665B] mt-0.5">
                Published immediately to Class {sectionId} students in read-only mode.
                {diaryMeta ? ` Last updated by ${diaryMeta.updatedBy}.` : ''}
              </p>
            </div>
            <div className="text-xs text-[#5C665B]">
              Next school day: <span className="font-medium text-[#2E3A2F]">{formatReadableDate(nextWorkingDate)}</span>
              {tomorrowActivity && (
                <span>
                  {' '}
                  · Activity: <strong className="text-[#6B7F5B]">{tomorrowActivity.subject}</strong>
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-semibold text-[#2E3A2F] mb-1.5">
                What Students Studied Today (Classwork &amp; Topics)
              </label>
              <textarea
                rows={4}
                maxLength={2000}
                placeholder="Summarize chapters, exercises, and concepts covered today..."
                value={todayTopics}
                onChange={(e) => setTodayTopics(e.target.value)}
                className="w-full p-3 text-sm bg-[#F8F6EE]/60 border border-[#D9C9B2] rounded-md text-[#2E3A2F] leading-relaxed"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2E3A2F] mb-1.5">
                Today&apos;s Homework Assignments
              </label>
              <textarea
                rows={4}
                maxLength={2000}
                placeholder="List written homework, worksheets, or reading pages due..."
                value={homework}
                onChange={(e) => setHomework(e.target.value)}
                className="w-full p-3 text-sm bg-[#F8F6EE]/60 border border-[#D9C9B2] rounded-md text-[#2E3A2F] leading-relaxed"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2E3A2F] mb-1.5">
                What to Study Tomorrow ({formatReadableDate(nextWorkingDate)})
              </label>
              <textarea
                rows={4}
                maxLength={2000}
                placeholder="Upcoming lessons, quiz preparation, and books/activity gear to bring tomorrow..."
                value={tomorrowPlan}
                onChange={(e) => setTomorrowPlan(e.target.value)}
                className="w-full p-3 text-sm bg-[#F8F6EE]/60 border border-[#D9C9B2] rounded-md text-[#2E3A2F] leading-relaxed"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2E3A2F] mb-1.5">
                Notice for Students &amp; Parents (Optional)
              </label>
              <textarea
                rows={4}
                maxLength={600}
                placeholder="Circular reminders, uniform notes, or parent-teacher updates..."
                value={specialNotice}
                onChange={(e) => setSpecialNotice(e.target.value)}
                className="w-full p-3 text-sm bg-[#F8F6EE]/60 border border-[#D9C9B2] rounded-md text-[#2E3A2F] leading-relaxed"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 text-sm font-medium bg-[#2E3A2F] text-[#F8F6EE] rounded-md hover:bg-[#243025] transition-colors flex items-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>Publish Study Diary</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
};

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Calendar,
  Clock,
  Loader2,
  Lock,
} from 'lucide-react';
import {
  BELL_SCHEDULE,
  DAY_KEYS,
  DAY_LABELS,
  formatReadableDate,
  getHolidayStatus,
  getLiveBellState,
  getMonthSaturdaySchedule,
  getNextWorkingDate,
  parseDateStr,
} from '../lib/bellAndCalendar';
import {
  fetchAllTeachers,
  fetchDiary,
  fetchSectionAttendanceHistory,
  fetchSectionTimetable,
  fetchSubstitutionsForDate,
} from '../services/schoolFirestore';
import type {
  AttendanceDoc,
  DiaryDoc,
  PortalSession,
  SchoolConfig,
  SubstitutionAssignment,
  Teacher,
  TimetableDoc,
} from '../types/school';
import { WorkspaceShell, type NavItem } from './WorkspaceShell';

interface StudentDashboardProps {
  schoolConfig: SchoolConfig;
  session: PortalSession;
  selectedDate: string;
  onChangeDate: (dateStr: string) => void;
  onLogoutPortal: () => void;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  schoolConfig,
  session,
  selectedDate,
  onChangeDate,
  onLogoutPortal,
}) => {
  const [activeTab, setActiveTab] = useState('today');
  const [loading, setLoading] = useState(true);

  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [timetable, setTimetable] = useState<TimetableDoc | null>(null);
  const [substitutions, setSubstitutions] = useState<SubstitutionAssignment[]>([]);
  const [todayDiary, setTodayDiary] = useState<DiaryDoc | null>(null);
  const [attendanceHistory, setAttendanceHistory] = useState<AttendanceDoc[]>([]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      fetchAllTeachers(),
      fetchSectionTimetable(session.sectionId),
      fetchSubstitutionsForDate(selectedDate),
      fetchDiary(session.sectionId, selectedDate),
      fetchSectionAttendanceHistory(session.sectionId),
    ])
      .then(([tList, tt, subDoc, diary, attHist]) => {
        if (!active) return;
        setTeachers(tList);
        setTimetable(tt);
        setSubstitutions(
          (subDoc?.assignments || []).filter((a) => a.sectionId === session.sectionId)
        );
        setTodayDiary(diary);
        setAttendanceHistory(attHist);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [session.sectionId, selectedDate]);

  const teacherMap = useMemo(() => new Map(teachers.map((t) => [t.id, t])), [teachers]);
  const holiday = getHolidayStatus(selectedDate);
  const liveBell = getLiveBellState(selectedDate);
  const nextWorkingDate = getNextWorkingDate(selectedDate);
  const nextWorkingHoliday = getHolidayStatus(nextWorkingDate);

  const parsedDate = parseDateStr(selectedDate);
  const monthSaturdays = useMemo(
    () => getMonthSaturdaySchedule(parsedDate.getFullYear(), parsedDate.getMonth()),
    [parsedDate.getFullYear(), parsedDate.getMonth()]
  );

  const todaySlots = useMemo(() => {
    if (!timetable || holiday.isHoliday || !holiday.dayKey) return [];
    return timetable.days[holiday.dayKey] || [];
  }, [timetable, holiday]);

  const tomorrowSlots = useMemo(() => {
    if (!timetable || !nextWorkingHoliday.dayKey) return [];
    return timetable.days[nextWorkingHoliday.dayKey] || [];
  }, [timetable, nextWorkingHoliday]);

  // All absent teachers teaching this student's section today
  const absentTeachersTodayForMyClass = useMemo(() => {
    const ids = new Set<string>();
    for (const slot of todaySlots) {
      if (slot.teacherId) {
        const t = teacherMap.get(slot.teacherId);
        if (t && (t.leaveStatus === 'absent' || t.leaveStatus === 'on_leave')) {
          ids.add(t.id);
        }
      }
    }
    return Array.from(ids)
      .map((id) => teacherMap.get(id)!)
      .filter(Boolean);
  }, [todaySlots, teacherMap]);

  // Personal attendance stats
  const myAttendanceRows = useMemo(() => {
    return attendanceHistory
      .map((rec) => ({
        dateStr: rec.dateStr,
        status: rec.statuses[session.portalId] || null,
      }))
      .filter((r) => r.status !== null);
  }, [attendanceHistory, session.portalId]);

  const attendancePct = useMemo(() => {
    if (myAttendanceRows.length === 0) return null;
    const presentOrLate = myAttendanceRows.filter(
      (r) => r.status === 'present' || r.status === 'late'
    ).length;
    return Math.round((presentOrLate / myAttendanceRows.length) * 100);
  }, [myAttendanceRows]);

  const currentSlot =
    liveBell.status === 'in_period' && liveBell.currentPeriod
      ? todaySlots.find((s) => s.period === liveBell.currentPeriod?.period) || null
      : null;

  const navItems: NavItem[] = [
    { id: 'today', label: "Today's Classes", icon: <Clock className="w-4 h-4" /> },
    { id: 'diary', label: 'Study Diary', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'weekly', label: 'Weekly & Attendance', icon: <Calendar className="w-4 h-4" /> },
  ];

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
      toastMessage={null}
    >
      {loading ? (
        <div className="py-24 flex flex-col items-center justify-center gap-3 text-sm text-[#5C665B]">
          <Loader2 className="w-6 h-6 animate-spin text-[#6B7F5B]" />
          <span>Loading your Class {session.sectionId} classes and study diary...</span>
        </div>
      ) : (
        <>
          {/* ================================================================ */}
          {/* TAB 1: RIGHT NOW, ABSENT TEACHERS & TODAY'S CLASSES              */}
          {/* ================================================================ */}
          {activeTab === 'today' && (
            <div className="space-y-7">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-mono text-[#6B7F5B]">
                    CLASS {session.sectionId} · STUDENT PORTAL (READ-ONLY)
                  </p>
                  <h1 className="font-editorial text-3xl font-semibold text-[#2E3A2F] mt-1">
                    Hello, {session.displayName}
                  </h1>
                </div>
                <div className="text-xs text-[#5C665B] inline-flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#6B7F5B]" />
                  <span>Read-only student view</span>
                </div>
              </div>

              {/* Focal Anchor: Right Now / Holiday Banner */}
              {holiday.isHoliday ? (
                <section className="bg-[#2E3A2F] text-[#F8F6EE] rounded-lg p-7 space-y-2">
                  <p className="text-xs font-mono text-[#D9C9B2]">SCHEDULED SCHOOL LEAVE</p>
                  <h2 className="font-editorial text-2xl font-semibold">{holiday.reason}</h2>
                  <p className="text-sm text-[#F8F6EE]/80">
                    No regular classes today. Next school day is{' '}
                    <strong>{formatReadableDate(nextWorkingDate)}</strong> — review your Study Diary
                    to prepare ahead.
                  </p>
                </section>
              ) : (
                <section className="bg-[#2E3A2F] text-[#F8F6EE] rounded-lg p-7 flex flex-wrap items-center justify-between gap-6">
                  <div className="space-y-1.5">
                    <p className="text-xs font-mono text-[#D9C9B2]">
                      {liveBell.status === 'in_period'
                        ? `HAPPENING NOW · ${liveBell.currentPeriod?.displayRange}`
                        : 'TODAY AT SCHOOL · 08:00 AM – 02:00 PM'}
                    </p>
                    <h2 className="font-editorial text-2xl sm:text-3xl font-semibold">
                      {currentSlot
                        ? currentSlot.type === 'lunch'
                          ? 'Lunch Break (30 mins)'
                          : currentSlot.subject
                        : liveBell.label}
                    </h2>
                    {currentSlot && currentSlot.type !== 'lunch' && (
                      <p className="text-sm text-[#D9C9B2]">
                        {(() => {
                          const sub = substitutions.find((s) => s.period === currentSlot.period);
                          if (sub) {
                            return sub.mode === 'substitute'
                              ? `Substitute Teacher: ${sub.substituteTeacherName} (covering for ${sub.originalTeacherName})`
                              : `Free / Supervised Self-Study Period (${sub.originalTeacherName} is on extended leave)`;
                          }
                          const reg = currentSlot.teacherId
                            ? teacherMap.get(currentSlot.teacherId)
                            : null;
                          return reg
                            ? `Teacher: ${reg.name}`
                            : currentSlot.type === 'cocurricular'
                            ? 'Co-Curricular Activity Session'
                            : 'Guided Reading & Self-Study';
                        })()}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('diary')}
                    className="px-4 py-2.5 text-xs font-medium bg-[#F8F6EE] text-[#2E3A2F] rounded-md hover:bg-[#EFECE2] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Open Today &amp; Tomorrow Study Diary
                  </button>
                </section>
              )}

              {/* Absent Teachers & Substitutions Alert for Student */}
              {!holiday.isHoliday &&
                (absentTeachersTodayForMyClass.length > 0 || substitutions.length > 0) && (
                  <section className="bg-[#FDFCF8] border border-[#C96F4F]/45 rounded-lg p-5 space-y-3">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#8F4329]">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>Teacher Absence &amp; Period Updates Today</span>
                    </div>
                    <div className="divide-y divide-[#D9C9B2]/60 text-sm">
                      {substitutions.map((sub) => {
                        const bell = BELL_SCHEDULE.find((b) => b.period === sub.period);
                        return (
                          <div
                            key={sub.id}
                            className="py-2.5 flex flex-wrap items-center justify-between gap-2"
                          >
                            <div>
                              <span className="font-mono text-xs font-semibold text-[#2E3A2F]">
                                Period {sub.period} ({bell?.displayRange})
                              </span>{' '}
                              · <strong>{sub.subject}</strong> ·{' '}
                              <span className="text-[#C96F4F]">
                                {sub.originalTeacherName} is absent
                              </span>
                            </div>
                            <div className="text-xs font-medium text-[#2E3A2F]">
                              {sub.mode === 'substitute'
                                ? `Substitute: ${sub.substituteTeacherName}`
                                : 'Free / Self-Study Period'}
                            </div>
                          </div>
                        );
                      })}
                      {substitutions.length === 0 &&
                        absentTeachersTodayForMyClass.map((t) => (
                          <div key={t.id} className="py-2 text-xs text-[#8F4329]">
                            {t.name} ({t.subject}) is away today — substitution pending from
                            Principal&apos;s office.
                          </div>
                        ))}
                    </div>
                  </section>
                )}

              {/* Today's 8-Period Class Schedule */}
              {!holiday.isHoliday && holiday.dayKey && (
                <section className="bg-[#FDFCF8] border border-[#D9C9B2] rounded-lg overflow-hidden">
                  <div className="px-5 py-4 border-b border-[#D9C9B2] flex items-center justify-between">
                    <h2 className="font-editorial text-xl font-semibold text-[#2E3A2F]">
                      Class {session.sectionId} Schedule — {DAY_LABELS[holiday.dayKey]}
                    </h2>
                    <span className="text-xs font-mono text-[#5C665B]">08:00 AM – 02:00 PM</span>
                  </div>

                  <div className="divide-y divide-[#D9C9B2]/60">
                    {BELL_SCHEDULE.map((bell) => {
                      const slot = todaySlots.find((s) => s.period === bell.period);
                      const sub = substitutions.find((s) => s.period === bell.period);
                      const regTeacher = slot?.teacherId
                        ? teacherMap.get(slot.teacherId)
                        : null;
                      const isNow =
                        liveBell.status === 'in_period' &&
                        liveBell.currentPeriod?.period === bell.period;

                      return (
                        <div
                          key={bell.period}
                          className={`px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 ${
                            isNow
                              ? 'bg-[#6B7F5B]/12'
                              : bell.isLunch
                              ? 'bg-[#EFECE2]/60'
                              : ''
                          }`}
                        >
                          <div className="flex items-center gap-5">
                            <div className="w-32 font-mono text-xs tabular-nums">
                              <div className="font-semibold text-[#2E3A2F]">{bell.label}</div>
                              <div className="text-[#5C665B]">
                                {bell.displayRange} ({bell.durationMinutes}m)
                              </div>
                            </div>
                            <div>
                              {bell.isLunch ? (
                                <div className="text-sm italic text-[#5C665B]">
                                  Lunch Break (30 minutes)
                                </div>
                              ) : (
                                <>
                                  <div className="text-sm font-semibold text-[#2E3A2F]">
                                    {slot?.subject || 'Scheduled Period'}
                                    {slot?.type === 'cocurricular' && (
                                      <span className="ml-2 text-xs font-normal text-[#6B7F5B]">
                                        · Co-Curricular
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-xs text-[#5C665B] mt-0.5">
                                    {sub ? (
                                      sub.mode === 'substitute' ? (
                                        <span className="text-[#C96F4F] font-medium">
                                          Substitute: {sub.substituteTeacherName} (Regular teacher{' '}
                                          {sub.originalTeacherName} absent)
                                        </span>
                                      ) : (
                                        <span className="text-[#C96F4F] font-medium">
                                          Free / Supervised Self-Study ({sub.originalTeacherName}{' '}
                                          away)
                                        </span>
                                      )
                                    ) : regTeacher ? (
                                      `Teacher: ${regTeacher.name}`
                                    ) : (
                                      'Activity / Guided Study'
                                    )}
                                  </div>
                                </>
                              )}
                            </div>
                          </div>

                          {isNow && (
                            <span className="text-xs font-mono font-semibold text-[#2E3A2F]">
                              Now · {liveBell.minutesRemaining}m left
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>
          )}

          {/* ================================================================ */}
          {/* TAB 2: STUDY DIARY (TODAY & TOMORROW — STRICTLY READ-ONLY)       */}
          {/* ================================================================ */}
          {activeTab === 'diary' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="font-editorial text-3xl font-semibold text-[#2E3A2F]">
                    Class {session.sectionId} Study Diary
                  </h1>
                  <p className="text-sm text-[#5C665B] mt-1">
                    What to study today and how to prepare for your next school day (
                    {formatReadableDate(nextWorkingDate)}).
                  </p>
                </div>
                <span className="text-xs text-[#5C665B] inline-flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#6B7F5B]" />
                  <span>Published by Class Teacher &amp; Principal (Read-Only)</span>
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
                {/* Today Column */}
                <section className="bg-[#FDFCF8] border border-[#D9C9B2] rounded-lg p-6 space-y-5">
                  <div className="pb-3 border-b border-[#D9C9B2]">
                    <p className="text-xs font-mono text-[#6B7F5B]">
                      TODAY · {formatReadableDate(selectedDate)}
                    </p>
                    <h2 className="font-editorial text-xl font-semibold text-[#2E3A2F] mt-1">
                      What to Study Today &amp; Homework
                    </h2>
                  </div>

                  {todayDiary ? (
                    <div className="space-y-5 text-sm leading-relaxed">
                      <div>
                        <div className="text-xs font-semibold text-[#5C665B] mb-1">
                          Classwork &amp; Topics Covered
                        </div>
                        <p className="text-[#2E3A2F] whitespace-pre-line">
                          {todayDiary.todayTopics || 'No topics logged yet for this date.'}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-[#D9C9B2]/60">
                        <div className="text-xs font-semibold text-[#C96F4F] mb-1">
                          Homework Due
                        </div>
                        <p className="text-[#2E3A2F] whitespace-pre-line">
                          {todayDiary.homework || 'No written homework assigned today.'}
                        </p>
                      </div>

                      {todayDiary.specialNotice && (
                        <div className="pt-4 border-t border-[#D9C9B2]/60">
                          <div className="text-xs font-semibold text-[#5C665B] mb-1">
                            Class Notice
                          </div>
                          <p className="text-[#2E3A2F] whitespace-pre-line">
                            {todayDiary.specialNotice}
                          </p>
                        </div>
                      )}

                      <div className="pt-3 text-xs text-[#5C665B]">
                        Updated by {todayDiary.updatedBy}
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-[#5C665B] py-6">
                      Your teacher has not published a diary entry for {selectedDate} yet. Check
                      back after school hours or review your daily timetable.
                    </p>
                  )}
                </section>

                {/* Tomorrow Column */}
                <section className="bg-[#FDFCF8] border border-[#D9C9B2] rounded-lg p-6 space-y-5">
                  <div className="pb-3 border-b border-[#D9C9B2]">
                    <p className="text-xs font-mono text-[#C96F4F]">
                      NEXT WORKING DAY · {formatReadableDate(nextWorkingDate)}
                    </p>
                    <h2 className="font-editorial text-xl font-semibold text-[#2E3A2F] mt-1">
                      What to Prepare for Tomorrow
                    </h2>
                  </div>

                  <div className="space-y-5 text-sm leading-relaxed">
                    <div>
                      <div className="text-xs font-semibold text-[#5C665B] mb-1">
                        Teacher&apos;s Tomorrow Plan
                      </div>
                      <p className="text-[#2E3A2F] whitespace-pre-line">
                        {todayDiary?.tomorrowPlan ||
                          'Bring notebooks and textbooks for the scheduled subjects listed below.'}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-[#D9C9B2]/60 space-y-2.5">
                      <div className="text-xs font-semibold text-[#5C665B]">
                        Books &amp; Subjects Scheduled Tomorrow (
                        {nextWorkingHoliday.dayKey ? DAY_LABELS[nextWorkingHoliday.dayKey] : ''})
                      </div>
                      <div className="divide-y divide-[#D9C9B2]/50 text-xs">
                        {tomorrowSlots
                          .filter((s) => s.type !== 'lunch')
                          .map((slot) => (
                            <div
                              key={slot.period}
                              className="py-2 flex items-center justify-between"
                            >
                              <span className="font-medium text-[#2E3A2F]">
                                P{slot.period} · {slot.subject}
                              </span>
                              <span
                                className={
                                  slot.type === 'cocurricular'
                                    ? 'text-[#6B7F5B] font-medium'
                                    : 'text-[#5C665B]'
                                }
                              >
                                {slot.type === 'cocurricular'
                                  ? 'Co-Curricular Gear'
                                  : slot.type === 'self_study'
                                  ? 'Reading / Library'
                                  : 'Textbook & Notebook'}
                              </span>
                            </div>
                          ))}
                      </div>
                    </div>
                  </div>
                </section>
              </div>
            </div>
          )}

          {/* ================================================================ */}
          {/* TAB 3: WEEKLY TIMETABLE, HOLIDAYS & MY ATTENDANCE                */}
          {/* ================================================================ */}
          {activeTab === 'weekly' && (
            <div className="space-y-8">
              <div>
                <h1 className="font-editorial text-3xl font-semibold text-[#2E3A2F]">
                  Weekly Timetable &amp; My Attendance
                </h1>
                <p className="text-sm text-[#5C665B] mt-1">
                  Full Monday–Saturday class timetable, 2nd &amp; 4th Saturday leave calendar, and
                  your personal attendance record.
                </p>
              </div>

              {/* Weekly Timetable */}
              {timetable && (
                <section className="bg-[#FDFCF8] border border-[#D9C9B2] rounded-lg overflow-hidden">
                  <div className="px-5 py-4 border-b border-[#D9C9B2]">
                    <h2 className="font-editorial text-xl font-semibold text-[#2E3A2F]">
                      Class {session.sectionId} Weekly Timetable
                    </h2>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[780px] text-xs">
                      <thead>
                        <tr className="border-b border-[#D9C9B2] bg-[#F8F6EE]/80 text-[#5C665B]">
                          <th className="py-2.5 px-4 font-medium w-32">Period</th>
                          {DAY_KEYS.map((d) => (
                            <th key={d} className="py-2.5 px-3 font-medium">
                              {DAY_LABELS[d]}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#D9C9B2]/60">
                        {BELL_SCHEDULE.map((bell) => (
                          <tr key={bell.period} className={bell.isLunch ? 'bg-[#EFECE2]/60' : ''}>
                            <td className="py-2.5 px-4 font-mono tabular-nums">
                              <div className="font-semibold text-[#2E3A2F]">{bell.label}</div>
                              <div className="text-[11px] text-[#5C665B]">{bell.displayRange}</div>
                            </td>
                            {DAY_KEYS.map((d) => {
                              if (bell.isLunch) {
                                return (
                                  <td key={d} className="py-2.5 px-3 italic text-[#5C665B]">
                                    30m Lunch
                                  </td>
                                );
                              }
                              const slot = timetable.days[d]?.find((s) => s.period === bell.period);
                              const t = slot?.teacherId ? teacherMap.get(slot.teacherId) : null;
                              return (
                                <td key={d} className="py-2.5 px-3">
                                  <div
                                    className={`font-semibold ${
                                      slot?.type === 'cocurricular'
                                        ? 'text-[#6B7F5B]'
                                        : 'text-[#2E3A2F]'
                                    }`}
                                  >
                                    {slot?.subject}
                                  </div>
                                  <div className="text-[11px] text-[#5C665B]">
                                    {t ? t.name : slot?.type === 'cocurricular' ? 'Activity' : 'Study'}
                                  </div>
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Personal Attendance Log */}
                <section className="lg:col-span-7 bg-[#FDFCF8] border border-[#D9C9B2] rounded-lg p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-editorial text-xl font-semibold text-[#2E3A2F]">
                      My Attendance Record
                    </h2>
                    {attendancePct !== null && (
                      <span className="font-mono text-sm font-semibold text-[#6B7F5B] tabular-nums">
                        {attendancePct}% Attendance
                      </span>
                    )}
                  </div>

                  {myAttendanceRows.length === 0 ? (
                    <p className="text-sm text-[#5C665B] py-4">
                      No daily attendance has been recorded for Class {session.sectionId} yet. Once
                      your Class Teacher saves daily attendance, your log will appear here.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#D9C9B2]/60 text-sm">
                      {myAttendanceRows.map((row) => (
                        <div
                          key={row.dateStr}
                          className="py-2.5 flex items-center justify-between"
                        >
                          <span>{formatReadableDate(row.dateStr)}</span>
                          <span
                            className={`text-xs font-medium capitalize ${
                              row.status === 'present'
                                ? 'text-[#6B7F5B]'
                                : row.status === 'absent'
                                ? 'text-[#C96F4F]'
                                : 'text-[#2E3A2F]'
                            }`}
                          >
                            {row.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Monthly 2nd & 4th Saturday Holidays */}
                <section className="lg:col-span-5 bg-[#FDFCF8] border border-[#D9C9B2] rounded-lg p-6 space-y-4">
                  <div>
                    <h2 className="font-editorial text-xl font-semibold text-[#2E3A2F]">
                      Saturday Holiday Schedule
                    </h2>
                    <p className="text-xs text-[#5C665B] mt-0.5">
                      2nd &amp; 4th Saturdays are school holidays.
                    </p>
                  </div>
                  <div className="divide-y divide-[#D9C9B2]/60 text-sm">
                    {monthSaturdays.map((sat) => (
                      <div key={sat.dateStr} className="py-2.5 flex items-center justify-between">
                        <span>{sat.label}</span>
                        <span
                          className={`text-xs font-medium ${
                            sat.isHoliday ? 'text-[#C96F4F]' : 'text-[#6B7F5B]'
                          }`}
                        >
                          {sat.isHoliday ? 'Holiday (Off)' : 'School Day'}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          )}
        </>
      )}
    </WorkspaceShell>
  );
};

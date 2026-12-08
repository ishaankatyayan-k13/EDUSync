import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpenCheck,
  CalendarClock,
  ClipboardCheck,
  Loader2,
  Users,
} from 'lucide-react';
import {
  BELL_SCHEDULE,
  DAY_KEYS,
  DAY_LABELS,
  getHolidayStatus,
  getLiveBellState,
} from '../lib/bellAndCalendar';
import {
  fetchAllTeachers,
  fetchAllTimetables,
  fetchSubstitutionsForDate,
} from '../services/schoolFirestore';
import { computeDailySubstitutions } from '../lib/substitutionEngine';
import type {
  DayKey,
  PortalSession,
  SchoolConfig,
  SubstitutionAssignment,
  Teacher,
  TimetableDoc,
} from '../types/school';
import { AttendanceDiaryPanel } from './AttendanceDiaryPanel';
import { StudentRosterEditor } from './StudentRosterEditor';
import { WorkspaceShell, type NavItem } from './WorkspaceShell';

interface TeacherDashboardProps {
  schoolConfig: SchoolConfig;
  session: PortalSession;
  selectedDate: string;
  onChangeDate: (dateStr: string) => void;
  onLogoutPortal: () => void;
}

export const TeacherDashboard: React.FC<TeacherDashboardProps> = ({
  schoolConfig,
  session,
  selectedDate,
  onChangeDate,
  onLogoutPortal,
}) => {
  const [activeTab, setActiveTab] = useState('my-day');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [timetables, setTimetables] = useState<TimetableDoc[]>([]);
  const [substitutions, setSubstitutions] = useState<SubstitutionAssignment[]>([]);
  const [diarySectionId, setDiarySectionId] = useState(session.sectionId);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([fetchAllTeachers(), fetchAllTimetables()])
      .then(([tList, ttList]) => {
        if (!active) return;
        setTeachers(tList);
        setTimetables(ttList);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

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

  const myProfile = useMemo(
    () => teachers.find((t) => t.id === session.portalId) || null,
    [teachers, session.portalId]
  );

  // Sections this teacher teaches (for Diary editing)
  const myTaughtSections = useMemo(() => {
    const set = new Set<string>([session.sectionId]);
    for (const tt of timetables) {
      for (const d of DAY_KEYS) {
        if (tt.days[d]?.some((s) => s.teacherId === session.portalId)) {
          set.add(tt.sectionId);
        }
      }
    }
    return Array.from(set);
  }, [timetables, session.portalId, session.sectionId]);

  // Weekly grid for this teacher
  const myWeeklyGrid = useMemo(() => {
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
        const match = tt.days[d]?.find((s) => s.teacherId === session.portalId);
        if (match) {
          grid[d][match.period] = { sectionId: tt.sectionId, subject: match.subject };
        }
      }
    }
    return grid;
  }, [timetables, session.portalId]);

  const holiday = getHolidayStatus(selectedDate);
  const liveBell = getLiveBellState(selectedDate);

  const mySubDutiesToday = useMemo(
    () =>
      substitutions.filter(
        (s) => s.mode === 'substitute' && s.substituteTeacherId === session.portalId
      ),
    [substitutions, session.portalId]
  );

  const myCoveredClassesIfAbsent = useMemo(
    () => substitutions.filter((s) => s.originalTeacherId === session.portalId),
    [substitutions, session.portalId]
  );

  const navItems: NavItem[] = [
    { id: 'my-day', label: 'My Schedule & Duties', icon: <CalendarClock className="w-4 h-4" /> },
    { id: 'attendance', label: 'Class Attendance', icon: <ClipboardCheck className="w-4 h-4" /> },
    { id: 'diary', label: 'Homework & Diary', icon: <BookOpenCheck className="w-4 h-4" /> },
    { id: 'students', label: `Class ${session.sectionId} Roster`, icon: <Users className="w-4 h-4" /> },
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
      toastMessage={toast}
    >
      {loading ? (
        <div className="py-24 flex flex-col items-center justify-center gap-3 text-sm text-[#5C665B]">
          <Loader2 className="w-6 h-6 animate-spin text-[#6B7F5B]" />
          <span>Loading your teaching schedule and Class {session.sectionId} records...</span>
        </div>
      ) : (
        <>
          {activeTab === 'my-day' && (
            <div className="space-y-8">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-mono text-[#6B7F5B]">
                    CLASS TEACHER · CLASS {session.sectionId} · {myProfile?.subject || 'Faculty'}
                  </p>
                  <h1 className="font-editorial text-3xl font-semibold text-[#2E3A2F] mt-1">
                    {session.displayName}
                  </h1>
                </div>
                <div className="text-xs text-[#5C665B]">
                  Leave Status:{' '}
                  <strong
                    className={
                      myProfile?.leaveStatus === 'present'
                        ? 'text-[#6B7F5B]'
                        : 'text-[#C96F4F]'
                    }
                  >
                    {myProfile?.leaveStatus === 'present'
                      ? 'Present Today'
                      : myProfile?.leaveStatus === 'absent'
                      ? `Marked Absent (${myProfile.leaveDays}d)`
                      : `On Leave (${myProfile?.leaveDays || 1}d)`}
                  </strong>
                </div>
              </div>

              {holiday.isHoliday && (
                <div className="p-4 rounded-lg bg-[#C96F4F]/10 border border-[#C96F4F]/40 text-sm text-[#8F4329]">
                  <strong>Scheduled School Holiday:</strong> {holiday.reason}. Enjoy your leave!
                </div>
              )}

              {/* Substitution Duties Alert */}
              {!holiday.isHoliday && mySubDutiesToday.length > 0 && (
                <div className="bg-[#FDFCF8] border border-[#C96F4F]/45 rounded-lg p-5 space-y-3">
                  <div className="text-sm font-semibold text-[#8F4329]">
                    Assigned Substitution Duties Today ({mySubDutiesToday.length})
                  </div>
                  <div className="divide-y divide-[#D9C9B2]/60 text-sm">
                    {mySubDutiesToday.map((duty) => {
                      const bell = BELL_SCHEDULE.find((b) => b.period === duty.period);
                      return (
                        <div
                          key={duty.id}
                          className="py-2.5 flex flex-wrap items-center justify-between gap-2"
                        >
                          <div>
                            <span className="font-mono font-semibold text-[#2E3A2F]">
                              Period {duty.period} ({bell?.displayRange})
                            </span>{' '}
                            · <strong>Class {duty.sectionId}</strong> · {duty.subject}
                          </div>
                          <div className="text-xs text-[#5C665B]">
                            Covering for {duty.originalTeacherName} ({duty.originalTeacherId})
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {!holiday.isHoliday && myCoveredClassesIfAbsent.length > 0 && (
                <div className="bg-[#FDFCF8] border border-[#D9C9B2] rounded-lg p-5 space-y-2">
                  <div className="text-sm font-semibold text-[#2E3A2F]">
                    Your Classes Covered While Away ({myCoveredClassesIfAbsent.length} Periods)
                  </div>
                  <div className="text-xs text-[#5C665B] space-y-1">
                    {myCoveredClassesIfAbsent.map((item) => (
                      <div key={item.id}>
                        Period {item.period} · Class {item.sectionId}:{' '}
                        {item.mode === 'substitute'
                          ? `Substituted by ${item.substituteTeacherName}`
                          : 'Designated Free / Self-Study Period'}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Today's 8-Period Timeline */}
              {!holiday.isHoliday && holiday.dayKey && (
                <section className="bg-[#FDFCF8] border border-[#D9C9B2] rounded-lg overflow-hidden">
                  <div className="px-5 py-4 border-b border-[#D9C9B2] flex items-center justify-between">
                    <h2 className="font-editorial text-xl font-semibold text-[#2E3A2F]">
                      Today&apos;s Teaching Schedule ({DAY_LABELS[holiday.dayKey]})
                    </h2>
                    <span className="text-xs font-mono text-[#6B7F5B]">
                      6 Sessions · 1 Free Period · 30m Lunch
                    </span>
                  </div>

                  <div className="divide-y divide-[#D9C9B2]/60">
                    {BELL_SCHEDULE.map((bell) => {
                      const isCurrent =
                        liveBell.status === 'in_period' &&
                        liveBell.currentPeriod?.period === bell.period;
                      const regular = myWeeklyGrid[holiday.dayKey!]?.[bell.period];
                      const subDuty = mySubDutiesToday.find((d) => d.period === bell.period);

                      return (
                        <div
                          key={bell.period}
                          className={`px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 ${
                            isCurrent
                              ? 'bg-[#2E3A2F] text-[#F8F6EE]'
                              : bell.isLunch
                              ? 'bg-[#EFECE2]/60'
                              : ''
                          }`}
                        >
                          <div className="flex items-center gap-5">
                            <div className="w-32 font-mono text-xs tabular-nums">
                              <div className="font-semibold">{bell.label}</div>
                              <div className="opacity-75">
                                {bell.displayRange} ({bell.durationMinutes}m)
                              </div>
                            </div>
                            <div>
                              {bell.isLunch ? (
                                <div className="text-sm italic opacity-80">School Lunch Break</div>
                              ) : subDuty ? (
                                <div>
                                  <div className="text-sm font-semibold">
                                    Substitution · Class {subDuty.sectionId} ({subDuty.subject})
                                  </div>
                                  <div className="text-xs opacity-80">
                                    Covering for {subDuty.originalTeacherName}
                                  </div>
                                </div>
                              ) : regular ? (
                                <div>
                                  <div className="text-sm font-semibold">
                                    Class {regular.sectionId} · {regular.subject}
                                  </div>
                                  <div className="text-xs opacity-75">Regular Teaching Session</div>
                                </div>
                              ) : (
                                <div
                                  className={`text-sm font-medium ${
                                    isCurrent ? 'text-[#D9C9B2]' : 'text-[#6B7F5B]'
                                  }`}
                                >
                                  Free Period (Planning &amp; Substitution Standby)
                                </div>
                              )}
                            </div>
                          </div>

                          {isCurrent && (
                            <span className="text-xs font-mono text-[#D9C9B2]">
                              In Progress · {liveBell.minutesRemaining}m left
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Full Weekly Teaching Timetable */}
              <section className="bg-[#FDFCF8] border border-[#D9C9B2] rounded-lg overflow-hidden">
                <div className="px-5 py-4 border-b border-[#D9C9B2]">
                  <h2 className="font-editorial text-xl font-semibold text-[#2E3A2F]">
                    My Weekly Timetable (Mon–Sat)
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
                                <td key={d} className="py-2.5 px-3 text-[#5C665B] italic">
                                  Lunch
                                </td>
                              );
                            }
                            const slot = myWeeklyGrid[d]?.[bell.period];
                            return (
                              <td key={d} className="py-2.5 px-3">
                                {slot ? (
                                  <div>
                                    <div className="font-semibold text-[#2E3A2F]">
                                      Class {slot.sectionId}
                                    </div>
                                    <div className="text-[11px] text-[#5C665B]">{slot.subject}</div>
                                  </div>
                                ) : (
                                  <span className="font-medium text-[#6B7F5B]">Free Period</span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}

          {activeTab === 'attendance' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-editorial text-3xl font-semibold text-[#2E3A2F]">
                  Class {session.sectionId} Daily Attendance
                </h1>
                <p className="text-sm text-[#5C665B] mt-1">
                  Record daily attendance for your assigned homeroom students.
                </p>
              </div>
              <AttendanceDiaryPanel
                sectionId={session.sectionId}
                selectedDate={selectedDate}
                actorLabel={`${session.displayName} (${session.portalId})`}
                actorId={session.portalId}
                lockMode="attendance"
                onNotify={notify}
              />
            </div>
          )}

          {activeTab === 'diary' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-editorial text-3xl font-semibold text-[#2E3A2F]">
                  Homework &amp; Study Diary Editor
                </h1>
                <p className="text-sm text-[#5C665B] mt-1">
                  Publish today&apos;s topics, homework, and tomorrow&apos;s study plan for any
                  section you teach. Students receive this strictly in read-only mode.
                </p>
              </div>
              <AttendanceDiaryPanel
                sectionId={diarySectionId}
                availableSections={myTaughtSections}
                onChangeSection={setDiarySectionId}
                selectedDate={selectedDate}
                actorLabel={`${session.displayName} (${session.portalId})`}
                actorId={session.portalId}
                lockMode="diary"
                onNotify={notify}
              />
            </div>
          )}

          {activeTab === 'students' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-editorial text-3xl font-semibold text-[#2E3A2F]">
                  Class {session.sectionId} Roster &amp; Student Login IDs
                </h1>
                <p className="text-sm text-[#5C665B] mt-1">
                  Edit student names, mark students who have left school, admit new students, and
                  distribute private Student Login IDs and passwords.
                </p>
              </div>
              <StudentRosterEditor
                sectionId={session.sectionId}
                onNotify={notify}
              />
            </div>
          )}
        </>
      )}
    </WorkspaceShell>
  );
};

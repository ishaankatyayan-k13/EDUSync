import { getHolidayStatus, INSTRUCTIONAL_PERIODS } from './bellAndCalendar';
import type {
  DayKey,
  SubstitutionAssignment,
  Teacher,
  TimetableDoc,
} from '../types/school';

/**
 * Returns all active Present teachers who are FREE at a given day & period
 * (not teaching in any timetable slot and not already assigned another substitution in that period).
 */
export function findFreeTeachersForPeriod(
  dayKey: DayKey,
  period: number,
  teachers: Teacher[],
  timetables: TimetableDoc[],
  existingPeriodSubstitutes: Set<string>,
  preferredGradeBand?: string
): Teacher[] {
  const busyTeacherIds = new Set<string>();

  for (const tt of timetables) {
    const slot = tt.days[dayKey]?.find((p) => p.period === period);
    if (slot?.teacherId) {
      busyTeacherIds.add(slot.teacherId);
    }
  }

  const candidates = teachers.filter(
    (t) =>
      t.employmentStatus === 'active' &&
      t.leaveStatus === 'present' &&
      !busyTeacherIds.has(t.id) &&
      !existingPeriodSubstitutes.has(t.id)
  );

  // Prefer same grade band first for pedagogical fit
  return candidates.sort((a, b) => {
    const aMatch = preferredGradeBand && a.gradeBand === preferredGradeBand ? 0 : 1;
    const bMatch = preferredGradeBand && b.gradeBand === preferredGradeBand ? 0 : 1;
    if (aMatch !== bMatch) return aMatch - bMatch;
    return a.id.localeCompare(b.id);
  });
}

/**
 * Smart Teacher Leave & Substitution Engine:
 * - If a teacher is Absent / On Leave for 1–3 days:
 *   Every affected period is assigned to a Present teacher who is FREE in that exact slot
 *   (load-balanced so no single teacher gets overloaded with multiple substitutions).
 * - If a teacher's absence EXCEEDS 3 days (4+ days):
 *   Core morning periods stay covered by free teachers, while secondary / afternoon slots
 *   alternate into Free / Supervised Self-Study periods to avoid staff burnout
 *   (Principal can still manually override any period to a specific free teacher or Free Period).
 */
export function computeDailySubstitutions(
  dateStr: string,
  teachers: Teacher[],
  timetables: TimetableDoc[],
  previousAssignments: SubstitutionAssignment[] = []
): SubstitutionAssignment[] {
  const holiday = getHolidayStatus(dateStr);
  if (holiday.isHoliday || !holiday.dayKey) {
    return [];
  }

  const dayKey = holiday.dayKey;
  const teacherMap = new Map(teachers.map((t) => [t.id, t]));
  const absentTeachers = teachers.filter(
    (t) =>
      t.employmentStatus === 'active' &&
      (t.leaveStatus === 'absent' || t.leaveStatus === 'on_leave')
  );

  if (absentTeachers.length === 0) return [];

  const absentIdSet = new Set(absentTeachers.map((t) => t.id));
  const manualOverrides = new Map<string, SubstitutionAssignment>();
  for (const prev of previousAssignments) {
    if (prev.manualOverride && absentIdSet.has(prev.originalTeacherId)) {
      manualOverrides.set(prev.id, prev);
    }
  }

  // Track substitution usage per (period -> Set<teacherId>) and daily substitution count per teacher
  const assignedPerPeriod: Record<number, Set<string>> = {};
  for (const p of INSTRUCTIONAL_PERIODS) {
    assignedPerPeriod[p] = new Set<string>();
  }
  const dailySubLoad: Record<string, number> = {};

  // Reserve manual overrides first
  for (const ov of manualOverrides.values()) {
    if (ov.mode === 'substitute' && ov.substituteTeacherId) {
      assignedPerPeriod[ov.period]?.add(ov.substituteTeacherId);
      dailySubLoad[ov.substituteTeacherId] = (dailySubLoad[ov.substituteTeacherId] || 0) + 1;
    }
  }

  // Collect all affected periods across the 48 sections for absent teachers
  const affectedSlots: Array<{
    sectionId: string;
    period: number;
    subject: string;
    originalTeacher: Teacher;
  }> = [];

  for (const tt of timetables) {
    const daySlots = tt.days[dayKey] || [];
    for (const slot of daySlots) {
      if (slot.teacherId && absentIdSet.has(slot.teacherId)) {
        const tch = teacherMap.get(slot.teacherId);
        if (tch) {
          affectedSlots.push({
            sectionId: tt.sectionId,
            period: slot.period,
            subject: slot.subject,
            originalTeacher: tch,
          });
        }
      }
    }
  }

  // Deterministic ordering by period then section
  affectedSlots.sort((a, b) =>
    a.period !== b.period ? a.period - b.period : a.sectionId.localeCompare(b.sectionId)
  );

  // Track per-absent-teacher slot counter for 4+ day extended leave free-period rotation
  const extendedSlotCounter: Record<string, number> = {};
  const results: SubstitutionAssignment[] = [];

  for (const item of affectedSlots) {
    const assignmentId = `${item.sectionId}_P${item.period}_${item.originalTeacher.id}`;
    const existingOverride = manualOverrides.get(assignmentId);
    if (existingOverride) {
      results.push({
        ...existingOverride,
        absenceDayCount: Math.max(1, item.originalTeacher.leaveDays || 1),
      });
      continue;
    }

    const daysAway = Math.max(1, item.originalTeacher.leaveDays || 1);
    const seqIdx = extendedSlotCounter[item.originalTeacher.id] || 0;
    extendedSlotCounter[item.originalTeacher.id] = seqIdx + 1;

    // Rule: If leave exceeds 3 days, every 2nd afternoon/secondary period becomes a Free / Self-Study period
    const shouldMarkFreeForExtendedLeave =
      daysAway > 3 && (item.period >= 6 || seqIdx % 2 === 1);

    if (shouldMarkFreeForExtendedLeave) {
      results.push({
        id: assignmentId,
        sectionId: item.sectionId,
        period: item.period,
        subject: item.subject,
        originalTeacherId: item.originalTeacher.id,
        originalTeacherName: item.originalTeacher.name,
        substituteTeacherId: '',
        substituteTeacherName: '',
        mode: 'free_period',
        absenceDayCount: daysAway,
        manualOverride: false,
      });
      continue;
    }

    // Find best free teacher for this period (lowest daily substitution load first, same grade band preferred)
    const freeCandidates = findFreeTeachersForPeriod(
      dayKey,
      item.period,
      teachers,
      timetables,
      assignedPerPeriod[item.period],
      item.originalTeacher.gradeBand
    ).sort((a, b) => {
      const loadA = dailySubLoad[a.id] || 0;
      const loadB = dailySubLoad[b.id] || 0;
      if (loadA !== loadB) return loadA - loadB;
      const bandA = a.gradeBand === item.originalTeacher.gradeBand ? 0 : 1;
      const bandB = b.gradeBand === item.originalTeacher.gradeBand ? 0 : 1;
      return bandA - bandB;
    });

    if (freeCandidates.length > 0) {
      const chosen = freeCandidates[0];
      assignedPerPeriod[item.period].add(chosen.id);
      dailySubLoad[chosen.id] = (dailySubLoad[chosen.id] || 0) + 1;

      results.push({
        id: assignmentId,
        sectionId: item.sectionId,
        period: item.period,
        subject: item.subject,
        originalTeacherId: item.originalTeacher.id,
        originalTeacherName: item.originalTeacher.name,
        substituteTeacherId: chosen.id,
        substituteTeacherName: chosen.name,
        mode: 'substitute',
        absenceDayCount: daysAway,
        manualOverride: false,
      });
    } else {
      // Fallback if all teachers are engaged in that period
      results.push({
        id: assignmentId,
        sectionId: item.sectionId,
        period: item.period,
        subject: item.subject,
        originalTeacherId: item.originalTeacher.id,
        originalTeacherName: item.originalTeacher.name,
        substituteTeacherId: '',
        substituteTeacherName: '',
        mode: 'free_period',
        absenceDayCount: daysAway,
        manualOverride: false,
      });
    }
  }

  return results;
}

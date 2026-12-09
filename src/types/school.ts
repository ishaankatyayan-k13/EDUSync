export type GradeName =
  | 'LKG'
  | 'UKG'
  | '1'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | '10';

export type SectionLetter = 'A' | 'B' | 'C' | 'D';

export type GradeBand = 'Foundational' | 'Primary' | 'Middle' | 'Secondary';

export type DayKey = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';

export type PortalRole = 'principal' | 'teacher' | 'student';

export type EmploymentStatus = 'active' | 'left';
export type StudentStatus = 'active' | 'left';
export type LeaveStatus = 'present' | 'absent' | 'on_leave';
export type AttendanceState = 'present' | 'absent' | 'late';

export type PeriodKind = 'academic' | 'cocurricular' | 'lunch' | 'self_study';

export type CoCurricularActivity = 'Music' | 'Sports' | 'Yoga' | 'Art & Craft';

export interface BellPeriod {
  period: number; // 1..8 (5 is Lunch)
  label: string;
  startTime: string; // HH:mm 24h
  endTime: string; // HH:mm 24h
  displayRange: string; // e.g., "08:00 – 08:45"
  durationMinutes: number;
  isLunch: boolean;
}

export interface SchoolConfig {
  schoolName: string;
  academicYear: string;
  principalId: string;
  principalName: string;
  startTime: string;
  initialized: boolean;
  schoolCode: string;
  updatedAt: string;
}

export interface StudentIndexDoc {
  schoolCode: string;
  map: Record<string, string>; // studentId -> sectionId
  totalStudents: number;
  updatedAt: string;
}

export interface StaffAuthDoc {
  staffId: string;
  role: 'principal' | 'teacher';
  sectionId: string;
  passwordHash: string;
  salt: string;
  active: boolean;
  updatedAt: string;
}

export interface StudentAuthEntry {
  passwordHash: string;
  salt: string;
  active: boolean;
}

export interface SectionAuthDoc {
  sectionId: string;
  hashes: Record<string, StudentAuthEntry>;
  updatedAt: string;
}

export interface UserBinding {
  uid: string;
  role: PortalRole;
  portalId: string;
  sectionId: string;
  credentialProof: string;
  updatedAt: string;
}

export interface Teacher {
  id: string;
  schoolCode: string;
  name: string;
  subject: string;
  assignedSectionId: string;
  gradeBand: GradeBand;
  employmentStatus: EmploymentStatus;
  leaveStatus: LeaveStatus;
  leaveStartDate: string; // YYYY-MM-DD or ''
  leaveDays: number;
  leaveReason: string;
  updatedAt: string;
}

export interface TeacherCredential {
  teacherId: string;
  issuedCode: string;
  phone: string;
  updatedAt: string;
}

export interface StudentItem {
  id: string; // STU-2025-0001
  rollNo: number;
  name: string;
  status: StudentStatus;
}

export interface SectionRoster {
  sectionId: string; // LKG-A .. 10-D
  schoolCode: string;
  grade: GradeName;
  sectionLetter: SectionLetter;
  classTeacherId: string;
  students: StudentItem[];
  updatedAt: string;
}

export interface StudentCredentialRecord {
  studentId: string;
  issuedCode: string;
  parentPhone: string;
  updatedAt: string;
}

export interface SectionCredential {
  sectionId: string;
  records: Record<string, StudentCredentialRecord>;
  updatedAt: string;
}

export interface PeriodSlot {
  period: number; // 1..8
  subject: string;
  teacherId: string; // '' for lunch or activity/self-study
  type: PeriodKind;
}

export interface TimetableDoc {
  sectionId: string;
  schoolCode: string;
  days: Record<DayKey, PeriodSlot[]>;
  updatedAt: string;
}

export interface SubstitutionAssignment {
  id: string; // `${sectionId}_P${period}_${originalTeacherId}`
  sectionId: string;
  period: number;
  subject: string;
  originalTeacherId: string;
  originalTeacherName: string;
  substituteTeacherId: string; // '' if free_period
  substituteTeacherName: string; // '' if free_period
  mode: 'substitute' | 'free_period';
  absenceDayCount: number;
  manualOverride: boolean;
}

export interface SubstitutionDayDoc {
  dateStr: string; // YYYY-MM-DD
  schoolCode: string;
  assignments: SubstitutionAssignment[];
  updatedAt: string;
}

export interface AttendanceDoc {
  id: string; // `${sectionId}_${dateStr}`
  sectionId: string;
  dateStr: string;
  markedBy: string;
  statuses: Record<string, AttendanceState>;
  updatedAt: string;
}

export interface DiaryDoc {
  id: string; // `${sectionId}_${dateStr}`
  sectionId: string;
  dateStr: string;
  todayTopics: string;
  homework: string;
  tomorrowPlan: string;
  specialNotice: string;
  updatedBy: string;
  updatedAt: string;
}

export interface PortalSession {
  role: PortalRole;
  portalId: string;
  displayName: string;
  sectionId: string; // For student or class teacher; 'ALL' for principal
}

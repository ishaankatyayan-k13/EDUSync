/**
 * EduSync Firestore Rules Verification Specification (Dirty Dozen Test Matrix).
 * Documents expected PERMISSION_DENIED assertions against the 12 adversarial payloads.
 */

export interface SecurityTestCase {
  id: string;
  title: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  actor: 'anonymous' | 'unverified_admin' | 'student_LKG_A' | 'teacher_LKG_A' | 'principal';
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED' | 'ALLOWED';
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 'DD-01',
    title: 'Reject unauthenticated teacher read',
    operation: 'get',
    path: 'teachers/TCH001',
    actor: 'anonymous',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    title: 'Reject unverified admin email spoof on schoolConfig',
    operation: 'update',
    path: 'schoolConfig/main',
    actor: 'unverified_admin',
    payload: { schoolName: 'Spoofed' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    title: 'Reject non-admin binding themselves as principal',
    operation: 'create',
    path: 'userBindings/u_student_1',
    actor: 'student_LKG_A',
    payload: {
      uid: 'u_student_1',
      role: 'principal',
      portalId: 'PRIN001',
      sectionId: 'ALL',
      updatedAt: '2026-12-08T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    title: 'Reject student editing study diary',
    operation: 'create',
    path: 'diaries/LKG-A_2026-12-08',
    actor: 'student_LKG_A',
    payload: {
      id: 'LKG-A_2026-12-08',
      sectionId: 'LKG-A',
      dateStr: '2026-12-08',
      todayTopics: 'No homework!',
      homework: '',
      tomorrowPlan: '',
      specialNotice: '',
      updatedBy: 'STU-2025-0001',
      updatedAt: '2026-12-08T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05',
    title: 'Reject student forging daily attendance',
    operation: 'create',
    path: 'attendance/LKG-A_2026-12-08',
    actor: 'student_LKG_A',
    payload: {
      id: 'LKG-A_2026-12-08',
      sectionId: 'LKG-A',
      dateStr: '2026-12-08',
      markedBy: 'STU-2025-0001',
      statuses: { 'STU-2025-0001': 'present' },
      updatedAt: '2026-12-08T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06',
    title: 'Reject student reading private sectionCredentials PII',
    operation: 'get',
    path: 'sectionCredentials/LKG-A',
    actor: 'student_LKG_A',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    title: 'Reject teacher editing roster of another section (10-D)',
    operation: 'update',
    path: 'sectionRosters/10-D',
    actor: 'teacher_LKG_A',
    payload: { sectionId: '10-D', students: [] },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08',
    title: 'Reject teacher reading Principal-only teacherCredentials',
    operation: 'get',
    path: 'teacherCredentials/TCH002',
    actor: 'teacher_LKG_A',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09',
    title: 'Reject listing staffAuth credentials',
    operation: 'list',
    path: 'staffAuth',
    actor: 'teacher_LKG_A',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10',
    title: 'Reject shadow ghost field on diary write',
    operation: 'create',
    path: 'diaries/LKG-A_2026-12-08',
    actor: 'teacher_LKG_A',
    payload: {
      id: 'LKG-A_2026-12-08',
      sectionId: 'LKG-A',
      dateStr: '2026-12-08',
      todayTopics: 'Math',
      homework: 'Ex 1',
      tomorrowPlan: 'Ex 2',
      specialNotice: '',
      updatedBy: 'TCH001',
      updatedAt: '2026-12-08T00:00:00Z',
      ghostAdminFlag: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11',
    title: 'Reject section roster exceeding 60 student cap',
    operation: 'update',
    path: 'sectionRosters/LKG-A',
    actor: 'principal',
    payload: { sectionId: 'LKG-A', students: new Array(65).fill({ id: 'X' }) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    title: 'Reject oversized document ID poisoning on teachers',
    operation: 'create',
    path: `teachers/${'A'.repeat(160)}`,
    actor: 'principal',
    payload: { id: 'A'.repeat(160) },
    expected: 'PERMISSION_DENIED',
  },
];

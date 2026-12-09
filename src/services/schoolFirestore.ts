import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAP_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { generateSalt, hashPassword, verifyPassword } from '../lib/crypto';
import { generateInitialSchoolBundle, SCHOOL_CODE } from '../lib/schoolGenerator';
import { computeDailySubstitutions } from '../lib/substitutionEngine';
import type {
  AttendanceDoc,
  AttendanceState,
  DayKey,
  DiaryDoc,
  PeriodSlot,
  PortalSession,
  SchoolConfig,
  SectionAuthDoc,
  SectionCredential,
  SectionRoster,
  StaffAuthDoc,
  StudentIndexDoc,
  StudentItem,
  SubstitutionAssignment,
  SubstitutionDayDoc,
  Teacher,
  TeacherCredential,
  TimetableDoc,
  UserBinding,
} from '../types/school';

function isCurrentUserBootstrapAdmin(): boolean {
  const user = auth.currentUser;
  return Boolean(
    user &&
      user.email &&
      user.emailVerified &&
      user.email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase()
  );
}

export async function fetchSchoolConfig(): Promise<SchoolConfig | null> {
  const path = 'schoolConfig/main';
  try {
    const snap = await getDoc(doc(db, 'schoolConfig', 'main'));
    if (!snap.exists()) return null;
    return snap.data() as SchoolConfig;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function fetchUserBinding(uid: string): Promise<UserBinding | null> {
  const path = `userBindings/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'userBindings', uid));
    if (!snap.exists()) return null;
    return snap.data() as UserBinding;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

/**
 * Initializes the complete 48-section, 48-teacher, 1,680-student EduSync database
 * using batched writes (well under Firestore limits, completing in ~1–2s).
 */
export async function initializeSchoolCloud(params: {
  schoolName: string;
  principalName: string;
  principalId: string;
  principalPassword: string;
  todayStr: string;
  onProgress?: (label: string) => void;
}): Promise<SchoolConfig> {
  const nowIso = new Date().toISOString();
  const cleanPrincipalId = params.principalId.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '') || 'PRIN001';
  const cleanSchoolName = params.schoolName.trim().slice(0, 100) || 'Oakridge Valley Academy';
  const cleanPrincipalName = params.principalName.trim().slice(0, 100) || 'Dr. Meera Deshmukh';

  params.onProgress?.('Generating 48 sections, 48 teachers, and 1,680 student profiles...');
  const bundle = await generateInitialSchoolBundle(
    cleanPrincipalId,
    params.principalPassword,
    params.todayStr
  );

  const initialSubs = computeDailySubstitutions(
    params.todayStr,
    bundle.teachers,
    bundle.timetables
  );

  const config: SchoolConfig = {
    schoolName: cleanSchoolName,
    academicYear: '2026–2027',
    principalId: cleanPrincipalId,
    principalName: cleanPrincipalName,
    startTime: '08:00',
    initialized: true,
    schoolCode: SCHOOL_CODE,
    updatedAt: nowIso,
  };

  const studentIndex: StudentIndexDoc = {
    schoolCode: SCHOOL_CODE,
    map: bundle.studentIndexMap,
    totalStudents: Object.keys(bundle.studentIndexMap).length,
    updatedAt: nowIso,
  };

  const subDoc: SubstitutionDayDoc = {
    dateStr: params.todayStr,
    schoolCode: SCHOOL_CODE,
    assignments: initialSubs,
    updatedAt: nowIso,
  };

  // Batch 1: Config, StudentIndex, StaffAuth (49), Teachers (48), TeacherCredentials (48), Subs (1), Diaries (4) => 152 ops
  params.onProgress?.('Syncing staff profiles, credentials, and initial substitutions...');
  try {
    const batch1 = writeBatch(db);
    batch1.set(doc(db, 'schoolConfig', 'main'), config);
    batch1.set(doc(db, 'schoolConfig', 'studentIndex'), studentIndex);
    batch1.set(doc(db, 'substitutions', params.todayStr), subDoc);

    for (const sa of bundle.staffAuthDocs) {
      batch1.set(doc(db, 'staffAuth', sa.staffId), sa);
    }
    for (const t of bundle.teachers) {
      batch1.set(doc(db, 'teachers', t.id), t);
    }
    for (const tc of bundle.teacherCredentials) {
      batch1.set(doc(db, 'teacherCredentials', tc.teacherId), tc);
    }
    for (const diary of bundle.sampleDiaries) {
      batch1.set(doc(db, 'diaries', diary.id), diary);
    }

    if (auth.currentUser) {
      const principalStaffAuth = bundle.staffAuthDocs.find((s) => s.role === 'principal');
      const adminBinding: UserBinding = {
        uid: auth.currentUser.uid,
        role: 'principal',
        portalId: cleanPrincipalId,
        sectionId: 'ALL',
        credentialProof: principalStaffAuth?.passwordHash || '',
        updatedAt: nowIso,
      };
      batch1.set(doc(db, 'userBindings', auth.currentUser.uid), adminBinding);
    }

    await batch1.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'schoolConfig/batch1');
  }

  // Batch 2: 48 SectionRosters + 48 SectionCredentials + 48 SectionAuth + 48 Timetables => 192 ops
  params.onProgress?.('Syncing 48 section rosters (1,680 students) and conflict-free timetables...');
  try {
    const batch2 = writeBatch(db);
    for (const roster of bundle.sectionRosters) {
      batch2.set(doc(db, 'sectionRosters', roster.sectionId), roster);
    }
    for (const sc of bundle.sectionCredentials) {
      batch2.set(doc(db, 'sectionCredentials', sc.sectionId), sc);
    }
    for (const sa of bundle.sectionAuthDocs) {
      batch2.set(doc(db, 'sectionAuth', sa.sectionId), sa);
    }
    for (const tt of bundle.timetables) {
      batch2.set(doc(db, 'timetables', tt.sectionId), tt);
    }
    await batch2.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'sectionRosters/batch2');
  }

  return config;
}

/**
 * Staff Login (Role-Silent):
 * Looks up Staff ID in `staffAuth/{staffId}` without any role picker.
 * Verifies password hash and automatically returns either Principal or Teacher domain session.
 */
export async function authenticateStaffPortal(
  rawStaffId: string,
  password: string,
  config: SchoolConfig
): Promise<PortalSession> {
  const staffId = rawStaffId.trim().toUpperCase();
  if (!staffId || !/^[A-Z0-9_-]{3,32}$/.test(staffId)) {
    throw new Error('Please enter a valid Staff ID (e.g., PRIN001 or TCH001).');
  }
  if (!password.trim()) {
    throw new Error('Please enter your staff password.');
  }

  const path = `staffAuth/${staffId}`;
  let staffAuth: StaffAuthDoc | null = null;
  try {
    const snap = await getDoc(doc(db, 'staffAuth', staffId));
    if (snap.exists()) {
      staffAuth = snap.data() as StaffAuthDoc;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }

  if (!staffAuth || !staffAuth.active) {
    throw new Error('Invalid Staff ID or account is no longer active.');
  }

  const valid = await verifyPassword(password, staffAuth.salt, staffAuth.passwordHash);
  if (!valid) {
    throw new Error('Incorrect Staff ID or password. Please try again.');
  }

  // Principal access is locked strictly to the ONE authorized Principal Gmail account
  if (staffAuth.role === 'principal') {
    if (!isCurrentUserBootstrapAdmin()) {
      throw new Error(
        `Principal access is restricted exclusively to the authorized Principal Gmail (${BOOTSTRAP_ADMIN_EMAIL}). Please switch Google accounts to sign in as Principal.`
      );
    }
    if (auth.currentUser) {
      const binding: UserBinding = {
        uid: auth.currentUser.uid,
        role: 'principal',
        portalId: staffAuth.staffId,
        sectionId: 'ALL',
        credentialProof: staffAuth.passwordHash,
        updatedAt: new Date().toISOString(),
      };
      try {
        await setDoc(doc(db, 'userBindings', auth.currentUser.uid), binding);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `userBindings/${auth.currentUser.uid}`);
      }
    }
    return {
      role: 'principal',
      portalId: staffAuth.staffId,
      displayName: config.principalName,
      sectionId: 'ALL',
    };
  }

  // Teacher domain: ANY verified Gmail account works with a valid Teacher ID + Password
  let teacherName = staffAuth.staffId;
  try {
    const tSnap = await getDoc(doc(db, 'teachers', staffAuth.staffId));
    if (tSnap.exists()) {
      const t = tSnap.data() as Teacher;
      if (t.employmentStatus === 'left') {
        throw new Error('This staff account has been marked as Left School.');
      }
      teacherName = t.name;
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('Left School')) throw err;
    handleFirestoreError(err, OperationType.GET, `teachers/${staffAuth.staffId}`);
  }

  // Bind ANY signed-in Gmail user to this verified Teacher role & assigned section
  if (auth.currentUser && !isCurrentUserBootstrapAdmin()) {
    const binding: UserBinding = {
      uid: auth.currentUser.uid,
      role: 'teacher',
      portalId: staffAuth.staffId,
      sectionId: staffAuth.sectionId,
      credentialProof: staffAuth.passwordHash,
      updatedAt: new Date().toISOString(),
    };
    try {
      await setDoc(doc(db, 'userBindings', auth.currentUser.uid), binding);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `userBindings/${auth.currentUser.uid}`);
    }
  }

  return {
    role: 'teacher',
    portalId: staffAuth.staffId,
    displayName: teacherName,
    sectionId: staffAuth.sectionId,
  };
}

/**
 * Student Login:
 * Looks up section via `schoolConfig/studentIndex`, verifies salted hash in `sectionAuth/{sectionId}`,
 * and returns strictly read-only Student PortalSession.
 */
export async function authenticateStudentPortal(
  rawStudentId: string,
  password: string
): Promise<PortalSession> {
  const studentId = rawStudentId.trim().toUpperCase();
  if (!studentId || !/^[A-Z0-9_-]{4,32}$/.test(studentId)) {
    throw new Error('Please enter a valid Student ID (e.g., STU-2025-0001).');
  }
  if (!password.trim()) {
    throw new Error('Please enter the password issued by your Class Teacher.');
  }

  let indexDoc: StudentIndexDoc | null = null;
  try {
    const idxSnap = await getDoc(doc(db, 'schoolConfig', 'studentIndex'));
    if (idxSnap.exists()) {
      indexDoc = idxSnap.data() as StudentIndexDoc;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, 'schoolConfig/studentIndex');
  }

  const sectionId = indexDoc?.map?.[studentId];
  if (!sectionId) {
    throw new Error('Student ID not found. Please check with your Class Teacher.');
  }

  let secAuth: SectionAuthDoc | null = null;
  try {
    const authSnap = await getDoc(doc(db, 'sectionAuth', sectionId));
    if (authSnap.exists()) {
      secAuth = authSnap.data() as SectionAuthDoc;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `sectionAuth/${sectionId}`);
  }

  const entry = secAuth?.hashes?.[studentId];
  if (!entry || !entry.active) {
    throw new Error('This student account is inactive or marked as Left School.');
  }

  const valid = await verifyPassword(password, entry.salt, entry.passwordHash);
  if (!valid) {
    throw new Error('Incorrect Student ID or password.');
  }

  // Bind ANY signed-in Gmail user to this verified Student role BEFORE reading roster
  if (auth.currentUser && !isCurrentUserBootstrapAdmin()) {
    const binding: UserBinding = {
      uid: auth.currentUser.uid,
      role: 'student',
      portalId: studentId,
      sectionId,
      credentialProof: entry.passwordHash,
      updatedAt: new Date().toISOString(),
    };
    try {
      await setDoc(doc(db, 'userBindings', auth.currentUser.uid), binding);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `userBindings/${auth.currentUser.uid}`);
    }
  }

  let displayName = studentId;
  try {
    const rSnap = await getDoc(doc(db, 'sectionRosters', sectionId));
    if (rSnap.exists()) {
      const roster = rSnap.data() as SectionRoster;
      const found = roster.students.find((s) => s.id === studentId);
      if (found) {
        if (found.status === 'left') {
          throw new Error('This student record is marked as Left School.');
        }
        displayName = found.name;
      }
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('Left School')) throw err;
    handleFirestoreError(err, OperationType.GET, `sectionRosters/${sectionId}`);
  }

  return {
    role: 'student',
    portalId: studentId,
    displayName,
    sectionId,
  };
}

// ============================================================================
// READ OPERATIONS (Quota-Efficient & Bounded)
// ============================================================================

export async function fetchAllTeachers(): Promise<Teacher[]> {
  const path = 'teachers';
  try {
    const q = query(
      collection(db, 'teachers'),
      where('schoolCode', '==', SCHOOL_CODE),
      limit(80)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as Teacher)
      .sort((a, b) => a.id.localeCompare(b.id));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchAllTeacherCredentials(): Promise<Record<string, TeacherCredential>> {
  const path = 'teacherCredentials';
  try {
    const q = query(collection(db, 'teacherCredentials'), limit(80));
    const snap = await getDocs(q);
    const map: Record<string, TeacherCredential> = {};
    snap.docs.forEach((d) => {
      const item = d.data() as TeacherCredential;
      map[item.teacherId] = item;
    });
    return map;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchAllTimetables(): Promise<TimetableDoc[]> {
  const path = 'timetables';
  try {
    const q = query(
      collection(db, 'timetables'),
      where('schoolCode', '==', SCHOOL_CODE),
      limit(60)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as TimetableDoc);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchSectionTimetable(sectionId: string): Promise<TimetableDoc | null> {
  const path = `timetables/${sectionId}`;
  try {
    const snap = await getDoc(doc(db, 'timetables', sectionId));
    return snap.exists() ? (snap.data() as TimetableDoc) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function fetchAllSectionRosters(): Promise<SectionRoster[]> {
  const path = 'sectionRosters';
  try {
    const q = query(
      collection(db, 'sectionRosters'),
      where('schoolCode', '==', SCHOOL_CODE),
      limit(60)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as SectionRoster);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchSectionRoster(sectionId: string): Promise<SectionRoster | null> {
  const path = `sectionRosters/${sectionId}`;
  try {
    const snap = await getDoc(doc(db, 'sectionRosters', sectionId));
    return snap.exists() ? (snap.data() as SectionRoster) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function fetchSectionCredentials(sectionId: string): Promise<SectionCredential | null> {
  const path = `sectionCredentials/${sectionId}`;
  try {
    const snap = await getDoc(doc(db, 'sectionCredentials', sectionId));
    return snap.exists() ? (snap.data() as SectionCredential) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function fetchSubstitutionsForDate(dateStr: string): Promise<SubstitutionDayDoc | null> {
  const path = `substitutions/${dateStr}`;
  try {
    const snap = await getDoc(doc(db, 'substitutions', dateStr));
    return snap.exists() ? (snap.data() as SubstitutionDayDoc) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function fetchAttendance(sectionId: string, dateStr: string): Promise<AttendanceDoc | null> {
  const docId = `${sectionId}_${dateStr}`;
  const path = `attendance/${docId}`;
  try {
    const snap = await getDoc(doc(db, 'attendance', docId));
    return snap.exists() ? (snap.data() as AttendanceDoc) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function fetchSectionAttendanceHistory(sectionId: string): Promise<AttendanceDoc[]> {
  const path = 'attendance';
  try {
    const q = query(
      collection(db, 'attendance'),
      where('sectionId', '==', sectionId),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as AttendanceDoc)
      .sort((a, b) => b.dateStr.localeCompare(a.dateStr));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchDiary(sectionId: string, dateStr: string): Promise<DiaryDoc | null> {
  const docId = `${sectionId}_${dateStr}`;
  const path = `diaries/${docId}`;
  try {
    const snap = await getDoc(doc(db, 'diaries', docId));
    return snap.exists() ? (snap.data() as DiaryDoc) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

// ============================================================================
// WRITE / MUTATION OPERATIONS (Validated & Role-Checked)
// ============================================================================

export async function saveTeacherProfile(teacher: Teacher): Promise<void> {
  const nowIso = new Date().toISOString();
  const payload: Teacher = {
    ...teacher,
    name: teacher.name.trim().slice(0, 100),
    subject: teacher.subject.trim().slice(0, 60),
    leaveReason: teacher.leaveReason.trim().slice(0, 200),
    leaveDays: Math.max(0, Math.min(90, Math.floor(Number(teacher.leaveDays) || 0))),
    schoolCode: SCHOOL_CODE,
    updatedAt: nowIso,
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'teachers', payload.id), payload);

    // Sync active status in staffAuth if Principal toggles employmentStatus (active / left)
    const saSnap = await getDoc(doc(db, 'staffAuth', payload.id));
    if (saSnap.exists()) {
      const sa = saSnap.data() as StaffAuthDoc;
      batch.set(doc(db, 'staffAuth', payload.id), {
        ...sa,
        sectionId: payload.assignedSectionId,
        active: payload.employmentStatus === 'active',
        updatedAt: nowIso,
      });
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `teachers/${payload.id}`);
  }
}

export async function addOrReplaceTeacher(params: {
  id: string;
  name: string;
  subject: string;
  assignedSectionId: string;
  gradeBand: Teacher['gradeBand'];
  phone: string;
  issuedCode: string;
}): Promise<{ teacher: Teacher; credential: TeacherCredential }> {
  const nowIso = new Date().toISOString();
  const cleanId = params.id.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 32);
  const teacher: Teacher = {
    id: cleanId,
    schoolCode: SCHOOL_CODE,
    name: params.name.trim().slice(0, 100),
    subject: params.subject.trim().slice(0, 60),
    assignedSectionId: params.assignedSectionId,
    gradeBand: params.gradeBand,
    employmentStatus: 'active',
    leaveStatus: 'present',
    leaveStartDate: '',
    leaveDays: 0,
    leaveReason: '',
    updatedAt: nowIso,
  };

  const salt = generateSalt(10);
  const passwordHash = await hashPassword(params.issuedCode, salt);
  const staffAuth: StaffAuthDoc = {
    staffId: cleanId,
    role: 'teacher',
    sectionId: params.assignedSectionId,
    passwordHash,
    salt,
    active: true,
    updatedAt: nowIso,
  };
  const credential: TeacherCredential = {
    teacherId: cleanId,
    issuedCode: params.issuedCode.trim().slice(0, 64),
    phone: params.phone.trim().slice(0, 32),
    updatedAt: nowIso,
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'teachers', cleanId), teacher);
    batch.set(doc(db, 'staffAuth', cleanId), staffAuth);
    batch.set(doc(db, 'teacherCredentials', cleanId), credential);
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `teachers/${cleanId}`);
  }

  return { teacher, credential };
}

export async function resetTeacherCredential(
  teacherId: string,
  newCode: string,
  phone: string
): Promise<TeacherCredential> {
  const nowIso = new Date().toISOString();
  const cleanCode = newCode.trim().slice(0, 64);
  const salt = generateSalt(10);
  const passwordHash = await hashPassword(cleanCode, salt);

  const credential: TeacherCredential = {
    teacherId,
    issuedCode: cleanCode,
    phone: phone.trim().slice(0, 32),
    updatedAt: nowIso,
  };

  try {
    const saSnap = await getDoc(doc(db, 'staffAuth', teacherId));
    const existing = saSnap.exists() ? (saSnap.data() as StaffAuthDoc) : null;
    const batch = writeBatch(db);
    batch.set(doc(db, 'teacherCredentials', teacherId), credential);
    batch.set(doc(db, 'staffAuth', teacherId), {
      staffId: teacherId,
      role: existing?.role || 'teacher',
      sectionId: existing?.sectionId || 'LKG-A',
      passwordHash,
      salt,
      active: existing ? existing.active : true,
      updatedAt: nowIso,
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `teacherCredentials/${teacherId}`);
  }
  return credential;
}

export async function saveSubstitutionsForDate(
  dateStr: string,
  assignments: SubstitutionAssignment[]
): Promise<SubstitutionDayDoc> {
  const payload: SubstitutionDayDoc = {
    dateStr,
    schoolCode: SCHOOL_CODE,
    assignments,
    updatedAt: new Date().toISOString(),
  };
  try {
    await setDoc(doc(db, 'substitutions', dateStr), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `substitutions/${dateStr}`);
  }
  return payload;
}

export async function saveTimetableDaySlot(
  timetable: TimetableDoc,
  dayKey: DayKey,
  updatedSlot: PeriodSlot
): Promise<TimetableDoc> {
  const updatedDays: Record<DayKey, PeriodSlot[]> = {
    ...timetable.days,
    [dayKey]: timetable.days[dayKey].map((s) =>
      s.period === updatedSlot.period ? updatedSlot : s
    ),
  };
  const payload: TimetableDoc = {
    ...timetable,
    days: updatedDays,
    updatedAt: new Date().toISOString(),
  };
  try {
    await setDoc(doc(db, 'timetables', timetable.sectionId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `timetables/${timetable.sectionId}`);
  }
  return payload;
}

/**
 * Updates a student's name/status/credentials inside a section (used by both Principal & Class Teacher).
 */
export async function updateStudentInSection(params: {
  roster: SectionRoster;
  credentials: SectionCredential;
  studentId: string;
  name: string;
  status: 'active' | 'left';
  parentPhone?: string;
  newAccessCode?: string;
}): Promise<{ roster: SectionRoster; credentials: SectionCredential }> {
  const nowIso = new Date().toISOString();
  const cleanName = params.name.trim().slice(0, 100);

  const updatedStudents: StudentItem[] = params.roster.students.map((st) =>
    st.id === params.studentId ? { ...st, name: cleanName, status: params.status } : st
  );

  const updatedRoster: SectionRoster = {
    ...params.roster,
    students: updatedStudents,
    updatedAt: nowIso,
  };

  const existingCred = params.credentials.records[params.studentId] || {
    studentId: params.studentId,
    issuedCode: 'Stud@101',
    parentPhone: '',
    updatedAt: nowIso,
  };

  const nextCode = params.newAccessCode?.trim()
    ? params.newAccessCode.trim().slice(0, 64)
    : existingCred.issuedCode;

  const updatedCredentials: SectionCredential = {
    ...params.credentials,
    records: {
      ...params.credentials.records,
      [params.studentId]: {
        studentId: params.studentId,
        issuedCode: nextCode,
        parentPhone:
          params.parentPhone !== undefined
            ? params.parentPhone.trim().slice(0, 32)
            : existingCred.parentPhone,
        updatedAt: nowIso,
      },
    },
    updatedAt: nowIso,
  };

  try {
    const authSnap = await getDoc(doc(db, 'sectionAuth', params.roster.sectionId));
    const currentAuth: SectionAuthDoc = authSnap.exists()
      ? (authSnap.data() as SectionAuthDoc)
      : { sectionId: params.roster.sectionId, hashes: {}, updatedAt: nowIso };

    const existingAuthEntry = currentAuth.hashes[params.studentId];
    let nextHash = existingAuthEntry?.passwordHash || '';
    let nextSalt = existingAuthEntry?.salt || generateSalt(10);

    if (params.newAccessCode?.trim() || !existingAuthEntry) {
      nextSalt = generateSalt(10);
      nextHash = await hashPassword(nextCode, nextSalt);
    }

    const updatedAuth: SectionAuthDoc = {
      sectionId: params.roster.sectionId,
      hashes: {
        ...currentAuth.hashes,
        [params.studentId]: {
          passwordHash: nextHash,
          salt: nextSalt,
          active: params.status === 'active',
        },
      },
      updatedAt: nowIso,
    };

    const batch = writeBatch(db);
    batch.set(doc(db, 'sectionRosters', updatedRoster.sectionId), updatedRoster);
    batch.set(doc(db, 'sectionCredentials', updatedCredentials.sectionId), updatedCredentials);
    batch.set(doc(db, 'sectionAuth', updatedAuth.sectionId), updatedAuth);
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `sectionRosters/${params.roster.sectionId}`);
  }

  return { roster: updatedRoster, credentials: updatedCredentials };
}

/**
 * Adds a brand-new student admission to a section (up to 60 students/section).
 */
export async function addStudentToSection(params: {
  roster: SectionRoster;
  credentials: SectionCredential;
  name: string;
  parentPhone: string;
  accessCode: string;
}): Promise<{ roster: SectionRoster; credentials: SectionCredential; newStudent: StudentItem }> {
  if (params.roster.students.length >= 60) {
    throw new Error('Section capacity reached (maximum 60 students per section).');
  }

  const nowIso = new Date().toISOString();
  const nextRoll =
    params.roster.students.reduce((max, s) => Math.max(max, s.rollNo), 0) + 1;

  // Read global index to allocate a unique Student ID
  let indexDoc: StudentIndexDoc | null = null;
  try {
    const idxSnap = await getDoc(doc(db, 'schoolConfig', 'studentIndex'));
    if (idxSnap.exists()) {
      indexDoc = idxSnap.data() as StudentIndexDoc;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, 'schoolConfig/studentIndex');
  }

  const nextGlobalNum = (indexDoc?.totalStudents || 1680) + 1;
  const studentId = `STU-2025-${String(nextGlobalNum).padStart(4, '0')}`;
  const cleanCode = params.accessCode.trim().slice(0, 64) || `Stud@${100 + (nextGlobalNum % 899)}`;

  const newStudent: StudentItem = {
    id: studentId,
    rollNo: nextRoll,
    name: params.name.trim().slice(0, 100),
    status: 'active',
  };

  const updatedRoster: SectionRoster = {
    ...params.roster,
    students: [...params.roster.students, newStudent],
    updatedAt: nowIso,
  };

  const updatedCredentials: SectionCredential = {
    ...params.credentials,
    records: {
      ...params.credentials.records,
      [studentId]: {
        studentId,
        issuedCode: cleanCode,
        parentPhone: params.parentPhone.trim().slice(0, 32),
        updatedAt: nowIso,
      },
    },
    updatedAt: nowIso,
  };

  const salt = generateSalt(10);
  const passwordHash = await hashPassword(cleanCode, salt);

  try {
    const authSnap = await getDoc(doc(db, 'sectionAuth', params.roster.sectionId));
    const currentAuth: SectionAuthDoc = authSnap.exists()
      ? (authSnap.data() as SectionAuthDoc)
      : { sectionId: params.roster.sectionId, hashes: {}, updatedAt: nowIso };

    const updatedAuth: SectionAuthDoc = {
      sectionId: params.roster.sectionId,
      hashes: {
        ...currentAuth.hashes,
        [studentId]: { passwordHash, salt, active: true },
      },
      updatedAt: nowIso,
    };

    const batch = writeBatch(db);
    batch.set(doc(db, 'sectionRosters', updatedRoster.sectionId), updatedRoster);
    batch.set(doc(db, 'sectionCredentials', updatedCredentials.sectionId), updatedCredentials);
    batch.set(doc(db, 'sectionAuth', updatedAuth.sectionId), updatedAuth);
    if (indexDoc) {
      batch.set(doc(db, 'schoolConfig', 'studentIndex'), {
        ...indexDoc,
        map: { ...indexDoc.map, [studentId]: params.roster.sectionId },
        totalStudents: nextGlobalNum,
        updatedAt: nowIso,
      });
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `sectionRosters/${params.roster.sectionId}`);
  }

  return { roster: updatedRoster, credentials: updatedCredentials, newStudent };
}

export async function saveAttendanceRecord(params: {
  sectionId: string;
  dateStr: string;
  markedBy: string;
  statuses: Record<string, AttendanceState>;
}): Promise<AttendanceDoc> {
  const id = `${params.sectionId}_${params.dateStr}`;
  const payload: AttendanceDoc = {
    id,
    sectionId: params.sectionId,
    dateStr: params.dateStr,
    markedBy: params.markedBy.slice(0, 32),
    statuses: params.statuses,
    updatedAt: new Date().toISOString(),
  };
  try {
    await setDoc(doc(db, 'attendance', id), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `attendance/${id}`);
  }
  return payload;
}

export async function saveDiaryEntry(params: {
  sectionId: string;
  dateStr: string;
  todayTopics: string;
  homework: string;
  tomorrowPlan: string;
  specialNotice: string;
  updatedBy: string;
}): Promise<DiaryDoc> {
  const id = `${params.sectionId}_${params.dateStr}`;
  const payload: DiaryDoc = {
    id,
    sectionId: params.sectionId,
    dateStr: params.dateStr,
    todayTopics: params.todayTopics.trim().slice(0, 2000),
    homework: params.homework.trim().slice(0, 2000),
    tomorrowPlan: params.tomorrowPlan.trim().slice(0, 2000),
    specialNotice: params.specialNotice.trim().slice(0, 600),
    updatedBy: params.updatedBy.trim().slice(0, 64),
    updatedAt: new Date().toISOString(),
  };
  try {
    await setDoc(doc(db, 'diaries', id), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `diaries/${id}`);
  }
  return payload;
}

export async function updateSchoolSettings(
  config: SchoolConfig,
  newPrincipalPassword?: string
): Promise<SchoolConfig> {
  const nowIso = new Date().toISOString();
  const payload: SchoolConfig = {
    ...config,
    schoolName: config.schoolName.trim().slice(0, 100),
    principalName: config.principalName.trim().slice(0, 100),
    updatedAt: nowIso,
  };
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'schoolConfig', 'main'), payload);
    if (newPrincipalPassword && newPrincipalPassword.trim().length >= 6) {
      const salt = generateSalt(12);
      const passwordHash = await hashPassword(newPrincipalPassword.trim(), salt);
      batch.set(doc(db, 'staffAuth', payload.principalId), {
        staffId: payload.principalId,
        role: 'principal',
        sectionId: 'ALL',
        passwordHash,
        salt,
        active: true,
        updatedAt: nowIso,
      });
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'schoolConfig/main');
  }
  return payload;
}

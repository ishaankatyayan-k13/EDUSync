import { DAY_KEYS, INSTRUCTIONAL_PERIODS } from './bellAndCalendar';
import { generateAccessCode, generateSalt, hashPassword } from './crypto';
import type {
  CoCurricularActivity,
  DayKey,
  DiaryDoc,
  GradeBand,
  GradeName,
  PeriodSlot,
  SectionAuthDoc,
  SectionCredential,
  SectionLetter,
  SectionRoster,
  StaffAuthDoc,
  StudentCredentialRecord,
  StudentItem,
  Teacher,
  TeacherCredential,
  TimetableDoc,
} from '../types/school';

export const SCHOOL_CODE = 'EDUSYNC';

export const GRADES: GradeName[] = [
  'LKG',
  'UKG',
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
];

export const SECTION_LETTERS: SectionLetter[] = ['A', 'B', 'C', 'D'];

export const CO_CURRICULAR_ACTIVITIES: CoCurricularActivity[] = [
  'Music',
  'Sports',
  'Yoga',
  'Art & Craft',
];

export interface SectionDescriptor {
  index: number;
  sectionId: string;
  grade: GradeName;
  sectionLetter: SectionLetter;
  gradeBand: GradeBand;
}

export function getGradeBand(grade: GradeName): GradeBand {
  if (grade === 'LKG' || grade === 'UKG') return 'Foundational';
  if (grade === '1' || grade === '2' || grade === '3') return 'Primary';
  if (grade === '4' || grade === '5' || grade === '6' || grade === '7') return 'Middle';
  return 'Secondary';
}

export const ALL_SECTIONS: SectionDescriptor[] = (() => {
  const list: SectionDescriptor[] = [];
  let idx = 0;
  for (const grade of GRADES) {
    for (const sectionLetter of SECTION_LETTERS) {
      list.push({
        index: idx,
        sectionId: `${grade}-${sectionLetter}`,
        grade,
        sectionLetter,
        gradeBand: getGradeBand(grade),
      });
      idx += 1;
    }
  }
  return list;
})();

const TEACHER_FIRST_NAMES = [
  'Ananya', 'Rajesh', 'Kavita', 'Vikram', 'Sunita', 'Arvind', 'Priya', 'Deepak',
  'Meenakshi', 'Sanjay', 'Neha', 'Rohan', 'Shalini', 'Nikhil', 'Pooja', 'Manish',
  'Ritu', 'Suresh', 'Divya', 'Alok', 'Swati', 'Prashant', 'Geeta', 'Harish',
  'Komal', 'Varun', 'Aarti', 'Gaurav', 'Seema', 'Tarun', 'Rekha', 'Ashish',
  'Nidhi', 'Pankaj', 'Vandana', 'Rakesh', 'Shweta', 'Dinesh', 'Madhu', 'Vivek',
  'Bhavna', 'Karan', 'Archana', 'Amit', 'Smita', 'Hemant', 'Pallavi', 'Yogesh',
];

const TEACHER_LAST_NAMES = [
  'Sharma', 'Verma', 'Kulkarni', 'Nair', 'Patel', 'Reddy', 'Iyer', 'Desai',
  'Joshi', 'Menon', 'Gupta', 'Chatterjee', 'Bhatt', 'Rao', 'Malhotra', 'Kapoor',
  'Saxena', 'Banerjee', 'Trivedi', 'Pillai', 'Mishra', 'Tiwari', 'Choudhary', 'Sinha',
  'Bansal', 'Mehta', 'Kaur', 'Sengupta', 'Agarwal', 'Dubey', 'Naidu', 'Chauhan',
];

const STUDENT_FIRST_NAMES = [
  'Aarav', 'Diya', 'Vihaan', 'Anaya', 'Aditya', 'Saanvi', 'Reyansh', 'Myra',
  'Arjun', 'Aadhya', 'Kabir', 'Navya', 'Ishaan', 'Pari', 'Sai', 'Kiara',
  'Vivaan', 'Riya', 'Ayaan', 'Tara', 'Krishna', 'Avni', 'Dhruv', 'Meera',
  'Shaurya', 'Ira', 'Atharv', 'Zara', 'Rudra', 'Anvi', 'Pranav', 'Nitya',
  'Rohan', 'Siya', 'Yash', 'Kavya', 'Dev', 'Sara', 'Kunal', 'Trisha',
  'Nikhil', 'Aditi', 'Lakshya', 'Mahika', 'Samarth', 'Vanya', 'Parth', 'Esha',
];

const STUDENT_LAST_NAMES = [
  'Patel', 'Sharma', 'Rao', 'Nair', 'Singh', 'Kulkarni', 'Gupta', 'Mehta',
  'Reddy', 'Verma', 'Iyer', 'Joshi', 'Deshmukh', 'Bhatia', 'Das', 'Menon',
  'Chopra', 'Malik', 'Sen', 'Bose', 'Jain', 'Tiwari', 'Chawla', 'Kapoor',
];

const BAND_SUBJECTS: Record<GradeBand, string[]> = {
  Foundational: [
    'Phonics & Storytelling',
    'Early Numeracy',
    'Nature Discovery',
    'Hindi Rhymes',
    'Play & Motor Skills',
    'Picture Reading',
    'Pattern & Shapes',
    'Social Habits',
  ],
  Primary: [
    'English Language',
    'Mathematics',
    'Environmental Studies',
    'Hindi',
    'General Knowledge',
    'Computer Basics',
    'English Reading',
    'Mental Math',
    'Science Wonders',
    'Moral Science',
    'Grammar & Composition',
    'World Around Us',
  ],
  Middle: [
    'Mathematics',
    'Science',
    'English Literature',
    'Social Studies',
    'Hindi',
    'Computer Science',
    'Sanskrit',
    'Geography',
    'History & Civics',
    'Applied Math',
    'Lab Science',
    'English Grammar',
    'Environmental Science',
    'Logic & Coding',
    'Indian Heritage',
    'Creative Writing',
  ],
  Secondary: [
    'Mathematics',
    'Physics',
    'Chemistry',
    'Biology',
    'English Core',
    'History & Economics',
    'Computer Science',
    'Hindi Course A',
    'Geography',
    'Civics & Polity',
    'Statistics & Algebra',
    'Environmental Studies',
  ],
};

export interface GeneratedSchoolBundle {
  teachers: Teacher[];
  teacherCredentials: TeacherCredential[];
  staffAuthDocs: StaffAuthDoc[];
  sectionRosters: SectionRoster[];
  sectionCredentials: SectionCredential[];
  sectionAuthDocs: SectionAuthDoc[];
  studentIndexMap: Record<string, string>;
  timetables: TimetableDoc[];
  sampleDiaries: DiaryDoc[];
}

export interface TimetableAuditSummary {
  totalSections: number;
  totalTeachers: number;
  conflictCount: number;
  teachersExactSixPlusOne: number;
  coCurricularByDay: Record<DayKey, number>;
  maxCoCurricularPerSectionWeek: number;
  maxCoCurricularPerSectionDay: number;
  mondayIsLowest: boolean;
}

/**
 * Generates conflict-free weekly timetables for all 48 sections & 48 teachers:
 * - 8 periods/day: P1–P4 (45m), P5 Lunch (30m), P6–P8 (50m)
 * - Every teacher teaches EXACTLY 6 periods/day and has EXACTLY 1 free period/day
 * - Zero teacher double-bookings across the entire school
 * - Monday has the least co-curricular classes school-wide (2 out of 48)
 * - Tue–Sat rotates Music, Sports, Yoga, Art & Craft
 * - Strictly <= 4 co-curricular activities/week per section, never 2 in the same day
 */
export function generateConflictFreeTimetables(
  teachers: Teacher[],
  nowIso: string
): TimetableDoc[] {
  // Partition sections and teachers by gradeBand for realistic subject teaching
  const bands: GradeBand[] = ['Foundational', 'Primary', 'Middle', 'Secondary'];
  const timetablesBySection: Record<string, Record<DayKey, PeriodSlot[]>> = {};

  for (const sec of ALL_SECTIONS) {
    timetablesBySection[sec.sectionId] = {
      Mon: [],
      Tue: [],
      Wed: [],
      Thu: [],
      Fri: [],
      Sat: [],
    };
  }

  for (const band of bands) {
    const bandSections = ALL_SECTIONS.filter((s) => s.gradeBand === band);
    const bandTeachers = teachers.filter((t) => t.gradeBand === band);
    const B = bandSections.length;

    for (let d = 0; d < DAY_KEYS.length; d++) {
      const dayKey = DAY_KEYS[d];

      // Initialize 8 slots (P1..P8) per section in this band
      const daySlots: Record<string, PeriodSlot[]> = {};
      for (const sec of bandSections) {
        daySlots[sec.sectionId] = new Array(8);
        // Period 5 is always 30-min Lunch Break
        daySlots[sec.sectionId][4] = {
          period: 5,
          subject: 'Lunch Break',
          teacherId: '',
          type: 'lunch',
        };
      }

      // Assign all 7 instructional slots k=0..6 -> period numbers [1,2,3,4,6,7,8]
      for (let k = 0; k < INSTRUCTIONAL_PERIODS.length; k++) {
        const periodNum = INSTRUCTIONAL_PERIODS[k];
        const slotArrayIndex = periodNum - 1;

        const busySectionIndices: number[] = [];
        const busyTeacherIndices: number[] = [];

        for (let i = 0; i < B; i++) {
          if ((i + d) % 7 === k) {
            // Section i gets its 1 daily non-academic slot (Co-Curricular or Library/Self-Study)
            // Teacher i gets their 1 daily Free Period at this exact period!
            const sec = bandSections[i];
            const activitySlot = pickNonAcademicSlot(sec.index, d);
            daySlots[sec.sectionId][slotArrayIndex] = {
              period: periodNum,
              subject: activitySlot.subject,
              teacherId: '',
              type: activitySlot.type,
            };
          } else {
            busySectionIndices.push(i);
            busyTeacherIndices.push(i);
          }
        }

        // Bijection between busy sections and busy teachers (size M === M)
        const M = busySectionIndices.length;
        for (let r = 0; r < M; r++) {
          const secIdx = busySectionIndices[r];
          // k=0 (Period 1) maps r -> r so sections start with their own Class Teacher whenever active
          const teacherListPos = (r + k) % M;
          const tchIdx = busyTeacherIndices[teacherListPos];

          const sec = bandSections[secIdx];
          const tch = bandTeachers[tchIdx];

          daySlots[sec.sectionId][slotArrayIndex] = {
            period: periodNum,
            subject: tch.subject,
            teacherId: tch.id,
            type: 'academic',
          };
        }
      }

      for (const sec of bandSections) {
        timetablesBySection[sec.sectionId][dayKey] = daySlots[sec.sectionId];
      }
    }
  }

  return ALL_SECTIONS.map((sec) => ({
    sectionId: sec.sectionId,
    schoolCode: SCHOOL_CODE,
    days: timetablesBySection[sec.sectionId],
    updatedAt: nowIso,
  }));
}

/**
 * Decides what occupies a section's 1 daily non-academic slot on day d (0=Mon..5=Sat):
 * - Monday (d=0): Only 2 sections school-wide (index 0 and 4) get Music; remaining 46 get Library & Reading
 *   -> Guarantees Monday has the LEAST co-curricular classes in the entire school.
 * - Tue–Sat (d=1..5): 5 days total.
 *   - For sections with a Monday activity (2 sections): 3 Tue–Sat activities + 2 Library/Self-Study => 4/week total.
 *   - For all other 46 sections: 4 Tue–Sat activities (Music, Sports, Yoga, Art & Craft) + 1 Library/Self-Study => 4/week total.
 *   - Never 2 co-curricular activities on the same day.
 */
function pickNonAcademicSlot(
  sectionGlobalIndex: number,
  dayIndex: number
): { subject: string; type: 'cocurricular' | 'self_study' } {
  const hasMondayActivity = sectionGlobalIndex === 0 || sectionGlobalIndex === 4;

  if (dayIndex === 0) {
    if (hasMondayActivity) {
      return { subject: 'Music', type: 'cocurricular' };
    }
    return { subject: 'Library & Guided Study', type: 'self_study' };
  }

  // Tue=1 .. Sat=5 -> offset 0..4
  const tueSatIdx = dayIndex - 1; // 0..4
  const restDayOffset = sectionGlobalIndex % 5; // rotates which Tue–Sat day is Library/Self-Study

  if (tueSatIdx === restDayOffset) {
    return { subject: 'Library & Guided Study', type: 'self_study' };
  }

  // If this section already had Music on Monday, keep one additional Tue–Sat day as Self-Study so total === 4/week
  if (hasMondayActivity && tueSatIdx === (restDayOffset + 2) % 5) {
    return { subject: 'Library & Guided Study', type: 'self_study' };
  }

  // Map the remaining 4 Tue–Sat slots uniquely onto Music, Sports, Yoga, Art & Craft
  const activityPosition = (tueSatIdx - restDayOffset + 5) % 5; // 1..4
  const rotatedIndex = (activityPosition - 1 + (sectionGlobalIndex % 4)) % 4;
  const activity = CO_CURRICULAR_ACTIVITIES[rotatedIndex];
  return { subject: activity, type: 'cocurricular' };
}

/**
 * Runs a real mathematical verification audit over all 48 timetables.
 */
export function auditTimetables(
  timetables: TimetableDoc[],
  teachers: Teacher[]
): TimetableAuditSummary {
  const coCurricularByDay: Record<DayKey, number> = {
    Mon: 0,
    Tue: 0,
    Wed: 0,
    Thu: 0,
    Fri: 0,
    Sat: 0,
  };

  let conflictCount = 0;
  let maxCoCurricularPerSectionWeek = 0;
  let maxCoCurricularPerSectionDay = 0;

  // Track teacher sessions per day and conflicts per (day, period)
  const teacherDayCount: Record<string, Record<DayKey, number>> = {};
  for (const t of teachers) {
    teacherDayCount[t.id] = { Mon: 0, Tue: 0, Wed: 0, Thu: 0, Fri: 0, Sat: 0 };
  }

  for (const dayKey of DAY_KEYS) {
    for (const periodNum of INSTRUCTIONAL_PERIODS) {
      const seenTeachers = new Set<string>();
      for (const tt of timetables) {
        const slot = tt.days[dayKey]?.find((p) => p.period === periodNum);
        if (slot && slot.teacherId) {
          if (seenTeachers.has(slot.teacherId)) {
            conflictCount += 1;
          }
          seenTeachers.add(slot.teacherId);
          if (teacherDayCount[slot.teacherId]) {
            teacherDayCount[slot.teacherId][dayKey] += 1;
          }
        }
      }
    }
  }

  for (const tt of timetables) {
    let sectionWeekCo = 0;
    for (const dayKey of DAY_KEYS) {
      let sectionDayCo = 0;
      for (const slot of tt.days[dayKey] || []) {
        if (slot.type === 'cocurricular') {
          sectionDayCo += 1;
          sectionWeekCo += 1;
          coCurricularByDay[dayKey] += 1;
        }
      }
      if (sectionDayCo > maxCoCurricularPerSectionDay) {
        maxCoCurricularPerSectionDay = sectionDayCo;
      }
    }
    if (sectionWeekCo > maxCoCurricularPerSectionWeek) {
      maxCoCurricularPerSectionWeek = sectionWeekCo;
    }
  }

  let teachersExactSixPlusOne = 0;
  for (const t of teachers) {
    if (t.employmentStatus !== 'active') continue;
    const allDaysSix = DAY_KEYS.every((d) => teacherDayCount[t.id]?.[d] === 6);
    if (allDaysSix) teachersExactSixPlusOne += 1;
  }

  const monCount = coCurricularByDay.Mon;
  const mondayIsLowest = DAY_KEYS.slice(1).every((d) => monCount < coCurricularByDay[d]);

  return {
    totalSections: timetables.length,
    totalTeachers: teachers.length,
    conflictCount,
    teachersExactSixPlusOne,
    coCurricularByDay,
    maxCoCurricularPerSectionWeek,
    maxCoCurricularPerSectionDay,
    mondayIsLowest,
  };
}

/**
 * Generates the complete 48-teacher, 48-section, 1,680-student (35/section) dataset
 * with hashed portal credentials ready for Firestore initialization.
 */
export async function generateInitialSchoolBundle(
  principalId: string,
  principalPassword: string,
  todayStr: string
): Promise<GeneratedSchoolBundle> {
  const nowIso = new Date().toISOString();
  const teachers: Teacher[] = [];
  const teacherCredentials: TeacherCredential[] = [];
  const staffAuthDocs: StaffAuthDoc[] = [];

  // 1. Principal Auth Record
  const principalSalt = generateSalt(12);
  const principalHash = await hashPassword(principalPassword, principalSalt);
  staffAuthDocs.push({
    staffId: principalId,
    role: 'principal',
    sectionId: 'ALL',
    passwordHash: principalHash,
    salt: principalSalt,
    active: true,
    updatedAt: nowIso,
  });

  // 2. 48 Teachers (1 Class Teacher per Section)
  const bandCounters: Record<GradeBand, number> = {
    Foundational: 0,
    Primary: 0,
    Middle: 0,
    Secondary: 0,
  };

  for (let i = 0; i < ALL_SECTIONS.length; i++) {
    const sec = ALL_SECTIONS[i];
    const teacherId = `TCH${String(i + 1).padStart(3, '0')}`;
    const firstName = TEACHER_FIRST_NAMES[i % TEACHER_FIRST_NAMES.length];
    const lastName = TEACHER_LAST_NAMES[(i * 3 + 5) % TEACHER_LAST_NAMES.length];
    const bandSubjects = BAND_SUBJECTS[sec.gradeBand];
    const subject = bandSubjects[bandCounters[sec.gradeBand] % bandSubjects.length];
    bandCounters[sec.gradeBand] += 1;

    // Seed 2 realistic teacher absences so substitution workflow is immediately visible
    const isShortAbsent = i === 1; // TCH002 absent 2 days -> auto-substitute
    const isLongLeave = i === 9; // TCH010 on leave 5 days -> extended leave mixed rule

    teachers.push({
      id: teacherId,
      schoolCode: SCHOOL_CODE,
      name: `${firstName} ${lastName}`,
      subject,
      assignedSectionId: sec.sectionId,
      gradeBand: sec.gradeBand,
      employmentStatus: 'active',
      leaveStatus: isShortAbsent ? 'absent' : isLongLeave ? 'on_leave' : 'present',
      leaveStartDate: isShortAbsent || isLongLeave ? todayStr : '',
      leaveDays: isShortAbsent ? 2 : isLongLeave ? 5 : 0,
      leaveReason: isShortAbsent
        ? 'Medical checkup'
        : isLongLeave
        ? 'Family wedding leave'
        : '',
      updatedAt: nowIso,
    });

    const issuedCode = generateAccessCode('Teach', i + 1);
    const salt = generateSalt(10);
    const passwordHash = await hashPassword(issuedCode, salt);

    teacherCredentials.push({
      teacherId,
      issuedCode,
      phone: `+91 98${String(10000000 + i * 19381).slice(0, 8)}`,
      updatedAt: nowIso,
    });

    staffAuthDocs.push({
      staffId: teacherId,
      role: 'teacher',
      sectionId: sec.sectionId,
      passwordHash,
      salt,
      active: true,
      updatedAt: nowIso,
    });
  }

  // 3. 48 Section Rosters x 35 Students = 1,680 Students!
  // To keep initialization lightning-fast (<1.5s), use one shared salt per section with individual salted hashes
  const sectionRosters: SectionRoster[] = [];
  const sectionCredentials: SectionCredential[] = [];
  const sectionAuthDocs: SectionAuthDoc[] = [];
  const studentIndexMap: Record<string, string> = {};

  let globalStudentCounter = 1;
  const STUDENTS_PER_SECTION = 35;

  for (let sIdx = 0; sIdx < ALL_SECTIONS.length; sIdx++) {
    const sec = ALL_SECTIONS[sIdx];
    const classTeacherId = `TCH${String(sIdx + 1).padStart(3, '0')}`;
    const students: StudentItem[] = [];
    const credRecords: Record<string, StudentCredentialRecord> = {};
    const authHashes: Record<string, { passwordHash: string; salt: string; active: boolean }> = {};

    const sectionSalt = generateSalt(10);

    // Hash all 35 students in this section concurrently
    const studentJobs = Array.from({ length: STUDENTS_PER_SECTION }, (_, rIdx) => {
      const num = globalStudentCounter++;
      const studentId = `STU-2025-${String(num).padStart(4, '0')}`;
      const fName = STUDENT_FIRST_NAMES[(num * 7 + sIdx * 3) % STUDENT_FIRST_NAMES.length];
      const lName = STUDENT_LAST_NAMES[(num * 5 + rIdx) % STUDENT_LAST_NAMES.length];
      const issuedCode = generateAccessCode('Stud', num);
      const parentPhone = `+91 97${String(20000000 + num * 1049).slice(0, 8)}`;
      return {
        rollNo: rIdx + 1,
        studentId,
        name: `${fName} ${lName}`,
        issuedCode,
        parentPhone,
      };
    });

    const hashedResults = await Promise.all(
      studentJobs.map(async (job) => {
        const salt = `${sectionSalt}_${job.rollNo}`;
        const passwordHash = await hashPassword(job.issuedCode, salt);
        return { ...job, salt, passwordHash };
      })
    );

    for (const st of hashedResults) {
      students.push({
        id: st.studentId,
        rollNo: st.rollNo,
        name: st.name,
        status: 'active',
      });
      studentIndexMap[st.studentId] = sec.sectionId;
      credRecords[st.studentId] = {
        studentId: st.studentId,
        issuedCode: st.issuedCode,
        parentPhone: st.parentPhone,
        updatedAt: nowIso,
      };
      authHashes[st.studentId] = {
        passwordHash: st.passwordHash,
        salt: st.salt,
        active: true,
      };
    }

    sectionRosters.push({
      sectionId: sec.sectionId,
      schoolCode: SCHOOL_CODE,
      grade: sec.grade,
      sectionLetter: sec.sectionLetter,
      classTeacherId,
      students,
      updatedAt: nowIso,
    });

    sectionCredentials.push({
      sectionId: sec.sectionId,
      records: credRecords,
      updatedAt: nowIso,
    });

    sectionAuthDocs.push({
      sectionId: sec.sectionId,
      hashes: authHashes,
      updatedAt: nowIso,
    });
  }

  // 4. Generate Conflict-Free Timetables for all 48 sections
  const timetables = generateConflictFreeTimetables(teachers, nowIso);

  // 5. Seed rich initial diaries for key sections so students immediately see Today & Tomorrow content
  const sampleDiaries: DiaryDoc[] = [
    {
      id: `LKG-A_${todayStr}`,
      sectionId: 'LKG-A',
      dateStr: todayStr,
      todayTopics: 'Phonics sounds (A–F), counting blocks 1 to 20, and seasonal fruit identification.',
      homework: 'Trace letters D, E, and F in the green practice workbook (pages 12–13).',
      tomorrowPlan: 'Shape sorting circle time, Hindi rhymes revision, and Art & Craft finger painting (bring apron).',
      specialNotice: 'Please label water bottles and lunch boxes with student roll numbers.',
      updatedBy: 'Ananya Sharma (TCH001)',
      updatedAt: nowIso,
    },
    {
      id: `1-A_${todayStr}`,
      sectionId: '1-A',
      dateStr: todayStr,
      todayTopics: 'Two-digit addition without carry, Story reading: The Little Banyan Tree, Plants around us.',
      homework: 'Complete Mathematics Exercise 3.2 (Q1–Q6) and read page 18 aloud with a parent.',
      tomorrowPlan: 'Grammar: Naming words worksheet, Mental Math quiz, and Sports period (wear house track pants).',
      specialNotice: 'Bring colored pencils for Environmental Studies leaf-tracing activity.',
      updatedBy: 'Meenakshi Joshi (TCH009)',
      updatedAt: nowIso,
    },
    {
      id: `5-A_${todayStr}`,
      sectionId: '5-A',
      dateStr: todayStr,
      todayTopics: 'Fractions & Equivalent Ratios, States of Matter lab demo, Indian River Systems map work.',
      homework: 'Solve Fraction Word Problems sheet (Q1–Q8) and label 6 major rivers on the outline map.',
      tomorrowPlan: 'English comprehension passage, Science chapter 4 revision, and Yoga session in the courtyard.',
      specialNotice: 'Science project groups will be finalized during Period 3 tomorrow.',
      updatedBy: 'Swati Malhotra (TCH025)',
      updatedAt: nowIso,
    },
    {
      id: `10-A_${todayStr}`,
      sectionId: '10-A',
      dateStr: todayStr,
      todayTopics: 'Quadratic Equations (completing the square), Light Reflection & Refraction ray diagrams, Nationalism in Europe.',
      homework: 'NCERT Math Ex 4.3 Q1–Q5 and draw concave mirror ray diagrams for all 6 object positions.',
      tomorrowPlan: 'Chemistry periodic trends lab review, English poetry analysis, and timed Algebra practice.',
      specialNotice: 'Pre-board syllabus circular will be discussed in Period 1 homeroom.',
      updatedBy: 'Ashish Sengupta (TCH045)',
      updatedAt: nowIso,
    },
  ];

  return {
    teachers,
    teacherCredentials,
    staffAuthDocs,
    sectionRosters,
    sectionCredentials,
    sectionAuthDocs,
    studentIndexMap,
    timetables,
    sampleDiaries,
  };
}

# EduSync Firestore Security Specification

## 1. Data Invariants
1. **Default Deny**: Every unmatched path in Firestore is denied for read and write.
2. **Verified Principal Authority (`isAdmin`)**: Only the verified bootstrap Principal email (`ishaankatyayan108@gmail.com` with `email_verified == true`) or an entry in `/admins/{uid}` may write school config, staff auth, teacher records, timetables, and daily substitutions.
3. **Zero Privilege Escalation on `userBindings/{uid}`**: Non-admin users may only bind their own UID to `role in ['teacher', 'student']`—never `principal`—and cannot modify another user's binding.
4. **PII & Credential Isolation**: `teacherCredentials/{teacherId}` is strictly Principal-only. `sectionCredentials/{sectionId}` is strictly Principal or that section's bound Class Teacher—never accessible to students.
5. **Student Strictly Read-Only**: Bound students may read their own section's roster, timetable, daily substitutions, attendance, and study diaries, but are denied all write operations across academic collections.
6. **Teacher Scoped Writes**: Bound teachers may edit student rosters/credentials and mark attendance strictly for their bound `sectionId`, and publish study diaries for classes they teach, but cannot alter staff profiles, timetables, or Principal settings.
7. **Strict Schema & Volumetric Bounds**: All document IDs match `^[a-zA-Z0-9_\-]+$` (max 128 chars), every string enforces explicit `.size()` limits, every array (`students`, `assignments`) enforces strict max size (`<= 60` / `<= 350`), and shadow fields are blocked via `hasOnly()`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Read**: `GET /teachers/TCH001` with `auth == null` -> `PERMISSION_DENIED`.
2. **Unverified Admin Email Spoof**: `WRITE /schoolConfig/main` with `email == 'ishaankatyayan108@gmail.com'` and `email_verified == false` -> `PERMISSION_DENIED`.
3. **Self-Assigned Principal Escalation**: Non-admin `CREATE /userBindings/{uid}` with `{ role: 'principal' }` -> `PERMISSION_DENIED`.
4. **Student Diary Tampering**: Bound student `WRITE /diaries/LKG-A_2026-12-08` -> `PERMISSION_DENIED`.
5. **Student Attendance Forgery**: Bound student `WRITE /attendance/LKG-A_2026-12-08` -> `PERMISSION_DENIED`.
6. **Student PII Leak (`sectionCredentials`)**: Bound student `GET /sectionCredentials/LKG-A` -> `PERMISSION_DENIED`.
7. **Teacher Cross-Section Roster Edit**: Teacher bound to `LKG-A` attempting `UPDATE /sectionRosters/10-D` -> `PERMISSION_DENIED`.
8. **Teacher Reading Staff Credentials**: Teacher attempting `GET /teacherCredentials/TCH002` -> `PERMISSION_DENIED`.
9. **StaffAuth Enumeration (`list`)**: Authenticated user attempting `LIST /staffAuth` -> `PERMISSION_DENIED`.
10. **Shadow Field Injection**: Principal or Teacher writing `diaries/LKG-A_2026-12-08` with extra ghost field `isAdminOverride: true` -> `PERMISSION_DENIED`.
11. **Oversized Array Poisoning**: Writing `sectionRosters/LKG-A` with 61+ student entries -> `PERMISSION_DENIED`.
12. **Oversized Document ID Poisoning**: `CREATE /teachers/<200-char-junk-id>` -> `PERMISSION_DENIED`.

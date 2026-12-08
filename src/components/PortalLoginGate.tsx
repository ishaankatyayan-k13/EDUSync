import React, { useState } from 'react';
import type { User } from 'firebase/auth';
import { signInWithPopup, signOut } from 'firebase/auth';
import {
  ArrowRight,
  BookOpen,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LogOut,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { auth, BOOTSTRAP_ADMIN_EMAIL, googleProvider } from '../lib/firebase';
import { toDateStr } from '../lib/bellAndCalendar';
import {
  authenticateStaffPortal,
  authenticateStudentPortal,
  initializeSchoolCloud,
} from '../services/schoolFirestore';
import type { PortalSession, SchoolConfig } from '../types/school';
import { SoftwareInstallControl } from './SoftwareInstallControl';

const HERO_IMG = '/src/assets/images/edusync_campus_hero_1796747944963.jpg';
const CREST_IMG = '/src/assets/images/edusync_crest_1796747939800.jpg';

interface PortalLoginGateProps {
  firebaseUser: User | null;
  schoolConfig: SchoolConfig | null;
  configLoading: boolean;
  onSchoolInitialized: (cfg: SchoolConfig) => void;
  onAuthenticated: (session: PortalSession) => void;
}

export const PortalLoginGate: React.FC<PortalLoginGateProps> = ({
  firebaseUser,
  schoolConfig,
  configLoading,
  onSchoolInitialized,
  onAuthenticated,
}) => {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [crestImgFailed, setCrestImgFailed] = useState(false);

  // Two-tab login: 'staff' or 'student' (under Staff, NO role option is displayed!)
  const [loginTab, setLoginTab] = useState<'staff' | 'student'>('staff');
  const [portalId, setPortalId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // First-run school cloud initialization state (Principal only)
  const [setupSchoolName, setSetupSchoolName] = useState('Oakridge Valley Academy');
  const [setupPrincipalName, setSetupPrincipalName] = useState('Dr. Meera Deshmukh');
  const [setupPrincipalId, setSetupPrincipalId] = useState('PRIN001');
  const [setupPrincipalPassword, setSetupPrincipalPassword] = useState('');
  const [setupProgress, setSetupProgress] = useState('');
  const [showReferenceGuide, setShowReferenceGuide] = useState(false);

  const isBootstrapAdmin = Boolean(
    firebaseUser?.email &&
      firebaseUser.emailVerified &&
      firebaseUser.email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase()
  );

  const handleGoogleConnect = async () => {
    setErrorMsg('');
    setSubmitting(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to connect Google account.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleInitializeSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (setupPrincipalPassword.trim().length < 6) {
      setErrorMsg('Please set a Principal portal password of at least 6 characters.');
      return;
    }
    setSubmitting(true);
    try {
      const cfg = await initializeSchoolCloud({
        schoolName: setupSchoolName,
        principalName: setupPrincipalName,
        principalId: setupPrincipalId,
        principalPassword: setupPrincipalPassword,
        todayStr: toDateStr(new Date()),
        onProgress: setSetupProgress,
      });
      onSchoolInitialized(cfg);
      // Pre-fill Principal ID so they can immediately sign in or test
      setPortalId(cfg.principalId);
      setPassword('');
      setSetupProgress('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to initialize school cloud workspace.');
      setSetupProgress('');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePortalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schoolConfig) return;
    setErrorMsg('');
    setSubmitting(true);
    try {
      const session =
        loginTab === 'staff'
          ? await authenticateStaffPortal(portalId, password, schoolConfig)
          : await authenticateStudentPortal(portalId, password);
      onAuthenticated(session);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F6EE] text-[#2E3A2F] grid grid-cols-1 lg:grid-cols-12">
      {/* Left Architectural Visual Panel */}
      <div className="relative hidden lg:flex lg:col-span-5 xl:col-span-5 flex-col justify-between overflow-hidden bg-[#2E3A2F] text-[#F8F6EE]">
        {!heroImgFailed ? (
          <img
            src={HERO_IMG}
            alt="Sunlit private school courtyard with limestone walls and olive trees"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-85"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#2E3A2F] via-[#3F5141] to-[#6B7F5B]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#1E271F]/92 via-[#2E3A2F]/45 to-[#1E271F]/35" />

        <div className="relative z-10 p-10 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-md overflow-hidden bg-[#F8F6EE] border border-[#D9C9B2]/50 shrink-0 flex items-center justify-center">
            {!crestImgFailed ? (
              <img
                src={CREST_IMG}
                alt="EduSync School Crest"
                referrerPolicy="no-referrer"
                onError={() => setCrestImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <BookOpen className="w-5 h-5 text-[#2E3A2F]" />
            )}
          </div>
          <span className="font-editorial text-xl font-semibold tracking-tight text-[#F8F6EE]">
            EduSync
          </span>
        </div>

        <div className="relative z-10 p-10 space-y-6">
          <div className="space-y-3 max-w-md">
            <p className="text-xs font-mono tracking-wider text-[#D9C9B2]">
              PRIVATE ACADEMIC NETWORK · LKG TO CLASS 10
            </p>
            <h1 className="font-editorial text-4xl font-semibold leading-tight text-[#F8F6EE]">
              {schoolConfig?.schoolName || 'Calm, unified daily operations for your school.'}
            </h1>
            <p className="text-sm text-[#F8F6EE]/80 leading-relaxed">
              48 sections, 48 dedicated teachers, conflict-free 8-period timetables, smart
              substitution coverage, attendance registers, and read-only student study diaries.
            </p>
          </div>

          <div className="pt-5 border-t border-[#F8F6EE]/20 grid grid-cols-3 gap-6 text-xs">
            <div>
              <div className="font-mono text-lg font-medium text-[#F8F6EE] tabular-nums">48</div>
              <div className="text-[#D9C9B2] mt-0.5">Sections · LKG–10</div>
            </div>
            <div>
              <div className="font-mono text-lg font-medium text-[#F8F6EE] tabular-nums">
                08:00–02:00
              </div>
              <div className="text-[#D9C9B2] mt-0.5">8-Period Bell Day</div>
            </div>
            <div>
              <div className="font-mono text-lg font-medium text-[#F8F6EE] tabular-nums">
                2nd &amp; 4th Sat
              </div>
              <div className="text-[#D9C9B2] mt-0.5">Scheduled Leave</div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Authentication Workspace */}
      <div className="lg:col-span-7 xl:col-span-7 flex flex-col justify-between p-6 sm:p-10 lg:p-14">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 lg:hidden">
            <div className="w-9 h-9 rounded-md overflow-hidden border border-[#D9C9B2] bg-[#FDFCF8] flex items-center justify-center">
              {!crestImgFailed ? (
                <img
                  src={CREST_IMG}
                  alt="EduSync Crest"
                  referrerPolicy="no-referrer"
                  onError={() => setCrestImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <BookOpen className="w-4 h-4 text-[#2E3A2F]" />
              )}
            </div>
            <span className="font-editorial text-lg font-semibold text-[#2E3A2F]">EduSync</span>
          </div>

          <div className="ml-auto flex items-center gap-3 text-xs text-[#5C665B]">
            <SoftwareInstallControl variant="header" />
            {firebaseUser ? (
              <>
                <span className="truncate max-w-[200px] hidden sm:inline">{firebaseUser.email}</span>
                <button
                  type="button"
                  onClick={() => signOut(auth)}
                  className="inline-flex items-center gap-1.5 text-[#2E3A2F] hover:text-[#C96F4F] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Switch Account
                </button>
              </>
            ) : null}
          </div>
        </div>

        <div className="my-auto py-8 max-w-md w-full mx-auto">
          {!firebaseUser ? (
            /* Step 1: Connect Google Account for Verified Firebase Cloud Sync */
            <div className="space-y-6">
              <div className="space-y-2">
                <p className="text-xs font-mono text-[#6B7F5B]">STEP 1 · SECURE CLOUD SESSION</p>
                <h2 className="font-editorial text-3xl font-semibold text-[#2E3A2F]">
                  Connect to School Cloud
                </h2>
                <p className="text-sm text-[#5C665B] leading-relaxed">
                  Verify your device with Google Sign-In to establish a live encrypted connection to
                  your school&apos;s private Firestore workspace before entering your Student or
                  Staff credentials.
                </p>
              </div>

              {errorMsg && (
                <div className="p-3.5 rounded-md bg-[#C96F4F]/10 border border-[#C96F4F]/40 text-sm text-[#8F4329]">
                  {errorMsg}
                </div>
              )}

              <button
                type="button"
                disabled={submitting}
                onClick={handleGoogleConnect}
                className="w-full py-3 px-5 rounded-md bg-[#2E3A2F] text-[#F8F6EE] text-sm font-medium hover:bg-[#243025] transition-colors flex items-center justify-center gap-2.5 disabled:opacity-60 cursor-pointer"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ShieldCheck className="w-4 h-4" />
                )}
                <span>Continue with Google Sign-In</span>
              </button>

              <p className="text-xs text-[#5C665B] leading-relaxed">
                School rosters, attendance registers, timetables, and homework diaries sync live
                across authorized Principal, Teacher, and Student devices.
              </p>
            </div>
          ) : configLoading ? (
            <div className="py-12 flex flex-col items-center gap-3 text-center">
              <Loader2 className="w-6 h-6 animate-spin text-[#6B7F5B]" />
              <p className="text-sm text-[#5C665B]">Loading school cloud configuration...</p>
            </div>
          ) : !schoolConfig?.initialized ? (
            /* Step 2: First-Run Principal Cloud Setup */
            <div className="space-y-6">
              <div className="space-y-2">
                <p className="text-xs font-mono text-[#C96F4F]">FIRST-RUN SCHOOL SETUP</p>
                <h2 className="font-editorial text-3xl font-semibold text-[#2E3A2F]">
                  Initialize School Workspace
                </h2>
                <p className="text-sm text-[#5C665B] leading-relaxed">
                  Provision your 48 sections (LKG–Class 10), 48 teachers, 1,680 student profiles
                  (35 per section), and conflict-free 8-period timetables into Firebase.
                </p>
              </div>

              {!isBootstrapAdmin ? (
                <div className="p-5 rounded-md bg-[#FDFCF8] border border-[#D9C9B2] space-y-2">
                  <p className="text-sm font-medium text-[#2E3A2F]">
                    Waiting for Principal Initialization
                  </p>
                  <p className="text-xs text-[#5C665B] leading-relaxed">
                    Only the authorized School Principal account can initialize the cloud database
                    for the first time. Please sign in with the Principal&apos;s Google account.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleInitializeSchool} className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-[#2E3A2F] mb-1.5">
                      School Name
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={100}
                      value={setupSchoolName}
                      onChange={(e) => setSetupSchoolName(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FDFCF8] border border-[#D9C9B2] rounded-md text-[#2E3A2F]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#2E3A2F] mb-1.5">
                        Principal Name
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={100}
                        value={setupPrincipalName}
                        onChange={(e) => setSetupPrincipalName(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-[#FDFCF8] border border-[#D9C9B2] rounded-md text-[#2E3A2F]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#2E3A2F] mb-1.5">
                        Principal Staff ID
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={32}
                        value={setupPrincipalId}
                        onChange={(e) => setSetupPrincipalId(e.target.value.toUpperCase())}
                        className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#FDFCF8] border border-[#D9C9B2] rounded-md text-[#2E3A2F]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#2E3A2F] mb-1.5">
                      Create Principal Portal Password
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        placeholder="Choose a private password (min 6 chars)"
                        value={setupPrincipalPassword}
                        onChange={(e) => setSetupPrincipalPassword(e.target.value)}
                        className="w-full px-3.5 py-2.5 pr-10 text-sm bg-[#FDFCF8] border border-[#D9C9B2] rounded-md text-[#2E3A2F]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label="Toggle password visibility"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5C665B] hover:text-[#2E3A2F] cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    <p className="text-xs text-[#5C665B] mt-1.5">
                      This password unlocks the Principal domain under Staff Login. It is stored
                      strictly as a salted cryptographic hash.
                    </p>
                  </div>

                  {errorMsg && (
                    <div className="p-3 rounded-md bg-[#C96F4F]/10 border border-[#C96F4F]/40 text-xs text-[#8F4329]">
                      {errorMsg}
                    </div>
                  )}

                  {setupProgress && (
                    <div className="p-3 rounded-md bg-[#6B7F5B]/10 border border-[#6B7F5B]/30 text-xs text-[#2E3A2F] flex items-center gap-2">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#6B7F5B] shrink-0" />
                      <span>{setupProgress}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 px-5 rounded-md bg-[#2E3A2F] text-[#F8F6EE] text-sm font-medium hover:bg-[#243025] transition-colors flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                  >
                    {submitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <ArrowRight className="w-4 h-4" />
                    )}
                    <span>Initialize 48 Sections &amp; Cloud Database</span>
                  </button>
                </form>
              )}
            </div>
          ) : (
            /* Step 3: Private EduSync Portal Login (Student | Staff — No Role Picker under Staff) */
            <div className="space-y-6">
              <div className="space-y-2">
                <p className="text-xs font-mono text-[#6B7F5B]">
                  {schoolConfig.schoolName.toUpperCase()} · {schoolConfig.academicYear}
                </p>
                <h2 className="font-editorial text-3xl font-semibold text-[#2E3A2F]">
                  School Portal Sign In
                </h2>
                <p className="text-sm text-[#5C665B]">
                  {loginTab === 'staff'
                    ? 'Enter your assigned Staff ID and private password to open your authorized domain.'
                    : 'Enter the Student ID and password issued by your Class Teacher.'}
                </p>
              </div>

              {/* Strictly 2 sections: Staff | Student (No Principal/Teacher sub-options!) */}
              <div
                role="tablist"
                aria-label="Portal login category"
                className="grid grid-cols-2 p-1 rounded-md bg-[#EFECE2] border border-[#D9C9B2]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={loginTab === 'staff'}
                  onClick={() => {
                    setLoginTab('staff');
                    setErrorMsg('');
                    setPortalId('');
                    setPassword('');
                  }}
                  className={`py-2 px-3 rounded text-sm font-medium transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer ${
                    loginTab === 'staff'
                      ? 'bg-[#2E3A2F] text-[#F8F6EE]'
                      : 'text-[#5C665B] hover:text-[#2E3A2F]'
                  }`}
                >
                  <KeyRound className="w-4 h-4" />
                  <span>Staff Login</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={loginTab === 'student'}
                  onClick={() => {
                    setLoginTab('student');
                    setErrorMsg('');
                    setPortalId('');
                    setPassword('');
                  }}
                  className={`py-2 px-3 rounded text-sm font-medium transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer ${
                    loginTab === 'student'
                      ? 'bg-[#2E3A2F] text-[#F8F6EE]'
                      : 'text-[#5C665B] hover:text-[#2E3A2F]'
                  }`}
                >
                  <Users className="w-4 h-4" />
                  <span>Student Login</span>
                </button>
              </div>

              <form onSubmit={handlePortalSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="portal-id-input"
                    className="block text-xs font-medium text-[#2E3A2F] mb-1.5"
                  >
                    {loginTab === 'staff' ? 'Staff ID' : 'Student ID'}
                  </label>
                  <input
                    id="portal-id-input"
                    type="text"
                    required
                    autoComplete="username"
                    placeholder={
                      loginTab === 'staff' ? 'Enter your Staff ID' : 'e.g., STU-2025-0001'
                    }
                    value={portalId}
                    onChange={(e) => setPortalId(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#FDFCF8] border border-[#D9C9B2] rounded-md text-[#2E3A2F] placeholder:font-sans placeholder:text-[#5C665B]/60"
                  />
                </div>

                <div>
                  <label
                    htmlFor="portal-password-input"
                    className="block text-xs font-medium text-[#2E3A2F] mb-1.5"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="portal-password-input"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      placeholder="Enter your school password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 pr-10 text-sm bg-[#FDFCF8] border border-[#D9C9B2] rounded-md text-[#2E3A2F] placeholder:text-[#5C665B]/60"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label="Toggle password visibility"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5C665B] hover:text-[#2E3A2F] cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {errorMsg && (
                  <div className="p-3 rounded-md bg-[#C96F4F]/10 border border-[#C96F4F]/40 text-xs text-[#8F4329]">
                    {errorMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 px-5 rounded-md bg-[#2E3A2F] text-[#F8F6EE] text-sm font-medium hover:bg-[#243025] transition-colors flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ArrowRight className="w-4 h-4" />
                  )}
                  <span>{loginTab === 'staff' ? 'Open Staff Domain' : 'Open Student Portal'}</span>
                </button>
              </form>

              {isBootstrapAdmin && (
                <div className="pt-4 border-t border-[#D9C9B2]">
                  <button
                    type="button"
                    onClick={() => setShowReferenceGuide((v) => !v)}
                    className="text-xs font-medium text-[#6B7F5B] hover:text-[#2E3A2F] transition-colors cursor-pointer"
                  >
                    {showReferenceGuide
                      ? 'Hide school ID format reference'
                      : 'View school ID format reference'}
                  </button>
                  {showReferenceGuide && (
                    <div className="mt-3 p-3.5 rounded-md bg-[#FDFCF8] border border-[#D9C9B2] text-xs text-[#5C665B] space-y-1.5">
                      <p>
                        <strong className="text-[#2E3A2F]">Principal ID:</strong>{' '}
                        <span className="font-mono">{schoolConfig.principalId}</span> · Use the
                        password you created during workspace initialization.
                      </p>
                      <p>
                        <strong className="text-[#2E3A2F]">Teacher IDs:</strong>{' '}
                        <span className="font-mono">TCH001</span> to{' '}
                        <span className="font-mono">TCH048</span> · View or reset issued teacher
                        access codes inside the Principal Staff Directory.
                      </p>
                      <p>
                        <strong className="text-[#2E3A2F]">Student IDs:</strong>{' '}
                        <span className="font-mono">STU-2025-0001</span> to{' '}
                        <span className="font-mono">STU-2025-1680</span> · Issued &amp; managed by
                        Class Teachers and Principal inside Roster &amp; Credentials.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <footer className="text-xs text-[#5C665B] flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-[#D9C9B2]/70">
          <span>EduSync Private School Operations</span>
          <span className="font-mono">8:00 AM – 2:00 PM · Mon–Sat (2nd &amp; 4th Sat Off)</span>
        </footer>
      </div>
    </div>
  );
};

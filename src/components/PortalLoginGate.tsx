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
import { SchoolGateScene } from './SchoolGateScene';
import { SoftwareInstallControl } from './SoftwareInstallControl';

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
      setPortalId(cfg.principalId);
      setPassword('');
      setSetupProgress('');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to set up school workspace.'
      );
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
      {/* Animated School Gates & Courtyard Playground Showcase */}
      <div className="relative lg:col-span-7 xl:col-span-7 overflow-hidden border-b lg:border-b-0 lg:border-r border-[#D9C9B2]/70">
        <SchoolGateScene schoolName={schoolConfig?.schoolName || 'EduSync Academy'} />
      </div>

      {/* Right Sign-In Workspace */}
      <div className="lg:col-span-5 xl:col-span-5 flex flex-col justify-between p-6 sm:p-10 lg:p-12 bg-[#F8F6EE]">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-md overflow-hidden border border-[#D9C9B2] bg-[#FDFCF8] flex items-center justify-center shrink-0">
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
            <span className="font-editorial text-lg font-semibold text-[#2E3A2F] whitespace-nowrap">
              EduSync
            </span>
          </div>

          <div className="flex items-center gap-3 text-xs text-[#5C665B]">
            <SoftwareInstallControl variant="header" />
            {firebaseUser ? (
              <button
                type="button"
                onClick={() => signOut(auth)}
                className="inline-flex items-center gap-1.5 text-[#2E3A2F] hover:text-[#C96F4F] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Switch Account
              </button>
            ) : null}
          </div>
        </div>

        <div className="my-auto py-8 max-w-sm w-full mx-auto">
          {!firebaseUser ? (
            <div className="space-y-6">
              <div className="space-y-2.5">
                <h1 className="font-editorial text-3xl sm:text-4xl font-semibold leading-tight text-[#2E3A2F]">
                  {schoolConfig?.schoolName || 'Welcome to School'}
                </h1>
                <p className="text-sm text-[#5C665B]">
                  Sign in with your Google account to enter the campus portal.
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
                  <ArrowRight className="w-4 h-4" />
                )}
                <span>Continue with Google</span>
              </button>
            </div>
          ) : configLoading ? (
            <div className="py-12 flex flex-col items-center gap-3 text-center">
              <Loader2 className="w-6 h-6 animate-spin text-[#6B7F5B]" />
              <p className="text-sm text-[#5C665B]">Opening campus…</p>
            </div>
          ) : !schoolConfig?.initialized ? (
            <div className="space-y-6">
              <div className="space-y-2">
                <h2 className="font-editorial text-3xl font-semibold text-[#2E3A2F]">
                  Set Up Your School
                </h2>
                <p className="text-sm text-[#5C665B]">
                  Create your school workspace and Principal password to get started.
                </p>
              </div>

              {!isBootstrapAdmin ? (
                <div className="p-5 rounded-md bg-[#FDFCF8] border border-[#D9C9B2] space-y-1.5">
                  <p className="text-sm font-medium text-[#2E3A2F]">
                    Campus setup pending
                  </p>
                  <p className="text-xs text-[#5C665B] leading-relaxed">
                    Your Principal needs to finish setting up the school workspace first.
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
                      Principal Portal Password
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        placeholder="At least 6 characters"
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
                    <span>Launch School Workspace</span>
                  </button>
                </form>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              <div className="space-y-2">
                <h1 className="font-editorial text-3xl font-semibold text-[#2E3A2F]">
                  {schoolConfig.schoolName}
                </h1>
                <p className="text-sm text-[#5C665B]">
                  {loginTab === 'staff'
                    ? 'Enter your Staff ID and password.'
                    : 'Enter your Student ID and password.'}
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
                      placeholder="Enter your password"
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
                  <span>Sign In</span>
                </button>
              </form>

              {isBootstrapAdmin && (
                <div className="pt-4 border-t border-[#D9C9B2]">
                  <button
                    type="button"
                    onClick={() => setShowReferenceGuide((v) => !v)}
                    className="text-xs font-medium text-[#6B7F5B] hover:text-[#2E3A2F] transition-colors cursor-pointer"
                  >
                    {showReferenceGuide ? 'Hide ID reference' : 'View ID reference'}
                  </button>
                  {showReferenceGuide && (
                    <div className="mt-3 p-3.5 rounded-md bg-[#FDFCF8] border border-[#D9C9B2] text-xs text-[#5C665B] space-y-1.5">
                      <p>
                        <strong className="text-[#2E3A2F]">Principal ID:</strong>{' '}
                        <span className="font-mono">{schoolConfig.principalId}</span>
                      </p>
                      <p>
                        <strong className="text-[#2E3A2F]">Teacher IDs:</strong>{' '}
                        <span className="font-mono">TCH001</span> –{' '}
                        <span className="font-mono">TCH048</span>
                      </p>
                      <p>
                        <strong className="text-[#2E3A2F]">Student IDs:</strong>{' '}
                        <span className="font-mono">STU-2025-0001</span> –{' '}
                        <span className="font-mono">STU-2025-1680</span>
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <footer className="text-xs text-[#5C665B] flex items-center justify-between gap-2 pt-4 border-t border-[#D9C9B2]/70">
          <span>{schoolConfig?.schoolName || 'EduSync'}</span>
          {firebaseUser?.email ? (
            <span className="truncate max-w-[200px]">{firebaseUser.email}</span>
          ) : null}
        </footer>
      </div>
    </div>
  );
};


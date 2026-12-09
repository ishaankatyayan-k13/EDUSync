import { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Loader2 } from 'lucide-react';
import { auth } from './lib/firebase';
import { toDateStr } from './lib/bellAndCalendar';
import { fetchSchoolConfig } from './services/schoolFirestore';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PortalLoginGate } from './components/PortalLoginGate';
import { PrincipalDashboard } from './components/PrincipalDashboard';
import { TeacherDashboard } from './components/TeacherDashboard';
import { StudentDashboard } from './components/StudentDashboard';
import { OfflineIndicator } from './components/SoftwareInstallControl';
import type { PortalSession, SchoolConfig } from './types/school';

function EduSyncApp() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [schoolConfig, setSchoolConfig] = useState<SchoolConfig | null>(null);
  const [configLoading, setConfigLoading] = useState(false);
  const [configError, setConfigError] = useState<string | null>(null);
  const [retryCounter, setRetryCounter] = useState(0);
  const [portalSession, setPortalSession] = useState<PortalSession | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>(() => toDateStr(new Date()));

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (!user) {
        setSchoolConfig(null);
        setConfigError(null);
        setPortalSession(null);
      }
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    let active = true;
    setConfigLoading(true);
    setConfigError(null);
    fetchSchoolConfig()
      .then((cfg) => {
        if (active) setSchoolConfig(cfg);
      })
      .catch((err) => {
        if (active) {
          setConfigError(
            err instanceof Error
              ? err.message
              : 'Unable to reach Cloud Firestore. Please check your connection and try again.'
          );
        }
      })
      .finally(() => {
        if (active) setConfigLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authReady, firebaseUser, retryCounter]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F8F6EE] text-[#2E3A2F] flex items-center justify-center">
        <div className="flex items-center gap-2.5 text-sm text-[#5C665B]">
          <Loader2 className="w-5 h-5 animate-spin text-[#6B7F5B]" />
          <span>Starting EduSync...</span>
        </div>
      </div>
    );
  }

  if (configError) {
    return (
      <div className="min-h-screen bg-[#F8F6EE] text-[#2E3A2F] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#FDFCF8] border border-[#D9C9B2] rounded-lg p-7 space-y-4">
          <h1 className="font-editorial text-2xl font-semibold text-[#2E3A2F]">
            Reconnecting to School Cloud
          </h1>
          <p className="text-sm text-[#5C665B] leading-relaxed">
            EduSync could not reach the Cloud Firestore backend on the first attempt. Check your
            internet connection and click Retry.
          </p>
          <button
            type="button"
            onClick={() => setRetryCounter((c) => c + 1)}
            className="px-4 py-2 text-sm font-medium bg-[#2E3A2F] text-[#F8F6EE] rounded-md hover:bg-[#243025] transition-colors cursor-pointer"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  if (!firebaseUser || !schoolConfig?.initialized || !portalSession) {
    return (
      <PortalLoginGate
        firebaseUser={firebaseUser}
        schoolConfig={schoolConfig}
        configLoading={configLoading}
        onSchoolInitialized={(cfg) => setSchoolConfig(cfg)}
        onAuthenticated={(session) => setPortalSession(session)}
      />
    );
  }

  if (portalSession.role === 'principal') {
    return (
      <PrincipalDashboard
        schoolConfig={schoolConfig}
        session={portalSession}
        selectedDate={selectedDate}
        onChangeDate={setSelectedDate}
        onUpdateSchoolConfig={setSchoolConfig}
        onLogoutPortal={() => setPortalSession(null)}
      />
    );
  }

  if (portalSession.role === 'teacher') {
    return (
      <TeacherDashboard
        schoolConfig={schoolConfig}
        session={portalSession}
        selectedDate={selectedDate}
        onChangeDate={setSelectedDate}
        onLogoutPortal={() => setPortalSession(null)}
      />
    );
  }

  return (
    <StudentDashboard
      schoolConfig={schoolConfig}
      session={portalSession}
      selectedDate={selectedDate}
      onChangeDate={setSelectedDate}
      onLogoutPortal={() => setPortalSession(null)}
    />
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <EduSyncApp />
      <OfflineIndicator />
    </ErrorBoundary>
  );
}

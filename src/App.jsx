import { lazy, Suspense, useEffect, useState } from 'react';
import { Activity } from 'lucide-react';
import {
  checkGoogleRedirectResult,
  completeMagicRecoverySignIn,
  formatAuthError,
  isMagicRecoveryUrl,
  subscribeToAuth,
} from './lib/firebase';
import { useAppStore } from './store/useAppStore';
import AppShell from './components/layout/AppShell';
import AttendanceView from './components/views/AttendanceView';

const AuthScreen = lazy(() => import('./components/auth/AuthScreen'));
const TimetableView = lazy(() => import('./components/views/TimetableView'));
const AccountView = lazy(() => import('./components/views/AccountView'));

function FullScreenLoader({ label = 'Loading AttendPulse...' }) {
  return (
    <div className="min-h-dvh surface-app flex flex-col items-center justify-center gap-3">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-cyan-500 p-[1px] animate-pulse">
        <div className="flex h-full w-full items-center justify-center rounded-[15px] bg-[#090b12]">
          <Activity className="h-7 w-7 text-emerald-400" />
        </div>
      </div>
      <div className="text-xs font-bold tracking-wider uppercase text-muted-theme">{label}</div>
    </div>
  );
}

export default function App() {
  const { authReady, authUser, hydrating, setAuthUser, theme } = useAppStore();
  const [activeTab, setActiveTab] = useState('attendance');
  const [showAccount, setShowAccount] = useState(false);
  const [recoveryPromptEmail, setRecoveryPromptEmail] = useState('');
  const [needsRecoveryEmail, setNeedsRecoveryEmail] = useState(false);
  const [recoveryError, setRecoveryError] = useState('');

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    checkGoogleRedirectResult().catch(() => {});

    if (isMagicRecoveryUrl()) {
      completeMagicRecoverySignIn()
        .then((res) => {
          if (res?.needsEmail) setNeedsRecoveryEmail(true);
        })
        .catch((err) => {
          setRecoveryError(formatAuthError(err));
        });
    }

    const unsubscribe = subscribeToAuth((user) => {
      setAuthUser(user);
    });
    return () => unsubscribe();
  }, [setAuthUser]);

  if (recoveryError) {
    return (
      <div className="min-h-dvh surface-app flex items-center justify-center p-4">
        <div className="surface-card w-full max-w-sm rounded-3xl p-6 space-y-4 text-center">
          <h2 className="text-base font-extrabold text-rose-300">Recovery Link Expired or Invalid</h2>
          <p className="text-xs text-muted-theme leading-relaxed">{recoveryError}</p>
          <button
            type="button"
            onClick={() => {
              setRecoveryError('');
              window.history.replaceState({}, document.title, window.location.pathname);
            }}
            className="w-full rounded-2xl bg-indigo-600 py-2.5 text-sm font-bold text-white"
          >
            Back to Sign In
          </button>
        </div>
      </div>
    );
  }

  if (needsRecoveryEmail) {
    return (
      <div className="min-h-dvh surface-app flex items-center justify-center p-4">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await completeMagicRecoverySignIn(recoveryPromptEmail);
              setNeedsRecoveryEmail(false);
            } catch (err) {
              setNeedsRecoveryEmail(false);
              setRecoveryError(formatAuthError(err));
            }
          }}
          className="surface-card w-full max-w-sm rounded-3xl p-6 space-y-4"
        >
          <h2 className="text-base font-extrabold">Confirm Your Email to Complete Sign-In</h2>
          <p className="text-xs text-muted-theme">
            You opened your magic recovery link on a new browser. Enter your email to verify.
          </p>
          <input
            type="email"
            required
            value={recoveryPromptEmail}
            onChange={(e) => setRecoveryPromptEmail(e.target.value)}
            placeholder="you@gmail.com"
            className="surface-input w-full rounded-xl px-3.5 py-2.5 text-sm"
          />
          <button
            type="submit"
            className="w-full rounded-2xl bg-indigo-600 py-2.5 text-sm font-bold text-white"
          >
            Complete Recovery Sign-In
          </button>
        </form>
      </div>
    );
  }

  if (!authReady || hydrating) {
    return <FullScreenLoader />;
  }

  if (!authUser) {
    return (
      <Suspense fallback={<FullScreenLoader label="Preparing Sign-In..." />}>
        <AuthScreen />
      </Suspense>
    );
  }

  return (
    <AppShell
      activeTab={activeTab}
      onChangeTab={setActiveTab}
      showAccount={showAccount}
      onToggleAccount={setShowAccount}
    >
      <Suspense fallback={<div className="py-12 text-center text-xs text-muted-theme">Loading view...</div>}>
        {showAccount ? (
          <AccountView />
        ) : activeTab === 'timetable' ? (
          <TimetableView />
        ) : (
          <AttendanceView />
        )}
      </Suspense>
    </AppShell>
  );
}

import { useEffect, useState } from 'react';
import { Activity } from 'lucide-react';
import {
  checkGoogleRedirectResult,
  completeMagicRecoverySignIn,
  isMagicRecoveryUrl,
  subscribeToAuth,
} from './lib/firebase';
import { useAppStore } from './store/useAppStore';
import AuthScreen from './components/auth/AuthScreen';
import AppShell from './components/layout/AppShell';
import AttendanceView from './components/views/AttendanceView';
import TimetableView from './components/views/TimetableView';
import AccountView from './components/views/AccountView';

export default function App() {
  const { authReady, authUser, hydrating, setAuthUser, theme } = useAppStore();
  const [activeTab, setActiveTab] = useState('attendance');
  const [showAccount, setShowAccount] = useState(false);
  const [recoveryPromptEmail, setRecoveryPromptEmail] = useState('');
  const [needsRecoveryEmail, setNeedsRecoveryEmail] = useState(false);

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
        .catch(() => {});
    }

    const unsubscribe = subscribeToAuth((user) => {
      setAuthUser(user);
    });
    return () => unsubscribe();
  }, [setAuthUser]);

  if (needsRecoveryEmail) {
    return (
      <div className="min-h-dvh surface-app flex items-center justify-center p-4">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await completeMagicRecoverySignIn(recoveryPromptEmail);
            setNeedsRecoveryEmail(false);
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
    return (
      <div className="min-h-dvh surface-app flex flex-col items-center justify-center gap-3">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-cyan-500 p-[1px] animate-pulse">
          <div className="flex h-full w-full items-center justify-center rounded-[15px] bg-[#090b12]">
            <Activity className="h-7 w-7 text-emerald-400" />
          </div>
        </div>
        <div className="text-xs font-bold tracking-wider uppercase text-muted-theme">
          Loading AttendPulse...
        </div>
      </div>
    );
  }

  if (!authUser) {
    return <AuthScreen />;
  }

  return (
    <AppShell
      activeTab={activeTab}
      onChangeTab={setActiveTab}
      showAccount={showAccount}
      onToggleAccount={setShowAccount}
    >
      {showAccount ? (
        <AccountView />
      ) : activeTab === 'timetable' ? (
        <TimetableView />
      ) : (
        <AttendanceView />
      )}
    </AppShell>
  );
}

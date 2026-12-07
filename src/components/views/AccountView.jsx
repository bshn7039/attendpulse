import { useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  KeyRound,
  Link2,
  LogOut,
  Mail,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  User,
} from 'lucide-react';
import {
  changeUserPassword,
  formatAuthError,
  isFirebaseConfigured,
  linkEmailPasswordProvider,
  linkGoogleProvider,
  reauthWithGoogle,
  resendVerificationEmail,
  sendMagicRecoveryLink,
  sendPasswordReset,
  signOutUser,
  updateUserProfileName,
} from '../../lib/firebase';
import { useAppStore } from '../../store/useAppStore';

export default function AccountView() {
  const { authUser, exitGuestMode, forceCloudSync, syncStatus, lastSyncedAt } = useAppStore();

  const [displayName, setDisplayName] = useState(authUser?.displayName || '');
  const [backupEmail, setBackupEmail] = useState(authUser?.email || '');
  const [backupPassword, setBackupPassword] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const providers = (authUser?.providerData || []).map((p) => p.providerId);
  const hasGoogle = providers.includes('google.com');
  const hasPassword = providers.includes('password');

  const runAction = async (fn, successMsg) => {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await fn();
      if (successMsg) setNotice(successMsg);
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  if (authUser?.isGuest) {
    return (
      <div className="space-y-4 max-w-xl mx-auto">
        <div className="surface-card rounded-3xl p-6 space-y-4 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h2 className="text-lg font-extrabold">Currently in Offline Local Mode</h2>
          <p className="text-xs text-muted-theme leading-relaxed">
            Your data is saved only on this browser/phone. Sign in with Gmail OAuth or Email &amp; Password to sync everything across devices and protect your records if you lose your phone.
          </p>
          <button
            type="button"
            onClick={exitGuestMode}
            className="w-full rounded-2xl bg-gradient-to-r from-indigo-600 to-cyan-600 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-600/25"
          >
            Sign In / Create Synced Account
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 max-w-2xl mx-auto">
      {/* Profile & Sync Card */}
      <div className="surface-card rounded-3xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {authUser?.photoURL ? (
              <img
                src={authUser.photoURL}
                alt=""
                className="h-12 w-12 rounded-2xl object-cover border border-theme"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/20 text-indigo-300">
                <User className="h-6 w-6" />
              </div>
            )}
            <div>
              <div className="text-base font-extrabold">{authUser?.displayName || 'Student Account'}</div>
              <div className="text-xs text-muted-theme flex items-center gap-2">
                <span>{authUser?.email}</span>
                {authUser?.emailVerified ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                    <CheckCircle2 className="h-3 w-3" />
                    Verified
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      runAction(resendVerificationEmail, 'Verification email sent! Check your inbox.')
                    }
                    className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-300 hover:underline"
                  >
                    Verify Email
                  </button>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() => runAction(signOutUser, '')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 px-3 py-2 text-xs font-bold text-rose-300 hover:bg-rose-500/10"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>

        <div className="rounded-2xl surface-input p-3 flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <Cloud className="h-4 w-4 text-cyan-400" />
            <span>
              Status: <strong className="capitalize">{syncStatus}</strong>
              {lastSyncedAt && (
                <span className="text-faint-theme ml-1.5">
                  ({new Date(lastSyncedAt).toLocaleTimeString()})
                </span>
              )}
            </span>
          </div>
          <button
            type="button"
            onClick={forceCloudSync}
            className="inline-flex items-center gap-1 rounded-xl bg-indigo-600/20 px-2.5 py-1 text-[11px] font-bold text-indigo-300"
          >
            <RefreshCw className="h-3 w-3" />
            Sync Now
          </button>
        </div>

        {/* Update Display Name */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runAction(() => updateUserProfileName(displayName), 'Profile name updated!');
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Your display name"
            className="surface-input flex-1 rounded-xl px-3 py-2 text-xs"
          />
          <button
            type="submit"
            disabled={busy}
            className="rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white"
          >
            Save Name
          </button>
        </form>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-300">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-300">
          {notice}
        </div>
      )}

      {/* Dual-Login Account Recovery Protection */}
      <div className="surface-card rounded-3xl p-5 space-y-4">
        <div>
          <h3 className="text-sm font-extrabold flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            Account Access &amp; Lost-Device Recovery
          </h3>
          <p className="text-xs text-muted-theme mt-1">
            Connect both <strong>Gmail OAuth</strong> and <strong>Email + Password</strong> to the same account so you never get locked out.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Google Link Card */}
          <div className="rounded-2xl surface-input p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold">Gmail / Google OAuth</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  hasGoogle ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/15 text-amber-300'
                }`}
              >
                {hasGoogle ? 'Connected' : 'Not Linked'}
              </span>
            </div>
            {hasGoogle ? (
              <button
                type="button"
                disabled={busy || !isFirebaseConfigured}
                onClick={() => runAction(reauthWithGoogle, 'Google session verified!')}
                className="w-full rounded-xl border border-theme py-2 text-xs font-bold text-muted-theme hover:text-indigo-300"
              >
                Re-verify Google Session
              </button>
            ) : (
              <button
                type="button"
                disabled={busy || !isFirebaseConfigured}
                onClick={() => runAction(linkGoogleProvider, 'Google account linked as backup sign-in!')}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-white py-2 text-xs font-bold text-slate-900"
              >
                <Link2 className="h-3.5 w-3.5" />
                Link Google Account
              </button>
            )}
          </div>

          {/* Magic Link / Password Reset Card */}
          <div className="rounded-2xl surface-input p-3.5 space-y-2">
            <div className="text-xs font-bold flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5 text-cyan-400" />
              Email Recovery Tools
            </div>
            <button
              type="button"
              disabled={busy || !authUser?.email}
              onClick={() =>
                runAction(
                  () => sendMagicRecoveryLink(authUser.email),
                  `1-tap magic login link sent to ${authUser.email}`
                )
              }
              className="w-full rounded-xl border border-theme py-2 text-xs font-bold text-cyan-300 hover:bg-cyan-500/10"
            >
              Send 1-Tap Magic Link
            </button>
            <button
              type="button"
              disabled={busy || !authUser?.email}
              onClick={() =>
                runAction(
                  () => sendPasswordReset(authUser.email),
                  `Password reset email sent to ${authUser.email}`
                )
              }
              className="w-full rounded-xl border border-theme py-2 text-xs font-bold text-muted-theme hover:text-indigo-300"
            >
              Send Password Reset Email
            </button>
          </div>
        </div>

        {/* Add Email/Password if Google-only, or Change Password */}
        {!hasPassword ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runAction(
                () => linkEmailPasswordProvider(backupEmail || authUser.email, backupPassword),
                'Backup Email & Password attached! You can now sign in with either Google or Password.'
              );
            }}
            className="rounded-2xl surface-input p-4 space-y-2.5"
          >
            <div className="text-xs font-bold flex items-center gap-1.5">
              <KeyRound className="h-3.5 w-3.5 text-indigo-400" />
              Set Backup Password (Recommended for Google Users)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="email"
                required
                value={backupEmail}
                onChange={(e) => setBackupEmail(e.target.value)}
                placeholder="Email"
                className="surface-card rounded-xl px-3 py-2 text-xs"
              />
              <input
                type="password"
                required
                minLength={6}
                value={backupPassword}
                onChange={(e) => setBackupPassword(e.target.value)}
                placeholder="New password (6+ chars)"
                className="surface-card rounded-xl px-3 py-2 text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white"
            >
              Attach Backup Password
            </button>
          </form>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runAction(async () => {
                await changeUserPassword(newPassword, currentPassword);
                setCurrentPassword('');
                setNewPassword('');
              }, 'Password updated successfully!');
            }}
            className="rounded-2xl surface-input p-4 space-y-2.5"
          >
            <div className="text-xs font-bold flex items-center gap-1.5">
              <KeyRound className="h-3.5 w-3.5 text-indigo-400" />
              Change Account Password
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Current password"
                className="surface-card rounded-xl px-3 py-2 text-xs"
              />
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password (6+ chars)"
                className="surface-card rounded-xl px-3 py-2 text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white"
            >
              Update Password
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

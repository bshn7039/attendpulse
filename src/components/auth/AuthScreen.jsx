import { useState } from 'react';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  Smartphone,
  Sparkles,
  User,
  WifiOff,
} from 'lucide-react';
import {
  formatAuthError,
  isFirebaseConfigured,
  sendMagicRecoveryLink,
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
} from '../../lib/firebase';
import { useAppStore } from '../../store/useAppStore';

export default function AuthScreen() {
  const enterGuestMode = useAppStore((s) => s.enterGuestMode);

  const [mode, setMode] = useState('signin'); // 'signin' | 'signup' | 'forgot' | 'magic'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const handleGoogle = async () => {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');

    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'signin') {
        if (!password) {
          setError('Please enter your password.');
          setBusy(false);
          return;
        }
        await signInWithEmail(email, password);
      } else if (mode === 'signup') {
        if (password.length < 6) {
          setError('Password must be at least 6 characters.');
          setBusy(false);
          return;
        }
        if (password !== confirmPassword) {
          setError('Passwords do not match.');
          setBusy(false);
          return;
        }
        await signUpWithEmail(email, password, name);
        setNotice('Account created! Verification email sent — check your inbox.');
      } else if (mode === 'forgot') {
        await sendPasswordReset(email);
        setNotice('Password reset link sent! Check your inbox (and spam folder).');
      } else if (mode === 'magic') {
        await sendMagicRecoveryLink(email);
        setNotice('One-tap magic sign-in link sent! Open it on this device to recover instant access.');
      }
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-dvh surface-app relative flex flex-col justify-center px-4 py-8 overflow-hidden">
      {/* Ambient gradient glows */}
      <div className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-indigo-600/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-cyan-500/15 blur-3xl" />

      <div className="relative z-10 mx-auto w-full max-w-md space-y-5">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center h-14 w-14 rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-500 to-cyan-400 p-[1px] shadow-lg shadow-indigo-500/25">
            <div className="flex h-full w-full items-center justify-center rounded-[15px] bg-[#090b12]">
              <Activity className="h-7 w-7 text-emerald-400" />
            </div>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight">
            Attend<span className="bg-gradient-to-r from-indigo-400 to-cyan-400 bg-clip-text text-transparent">Pulse</span>
          </h1>
          <p className="text-sm text-muted-theme">
            Your mobile-first semester attendance tracker
          </p>
        </div>

        {/* Main Card */}
        <div className="surface-card rounded-3xl p-5 sm:p-6 space-y-5">
          {!isFirebaseConfigured && (
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-200 space-y-1.5">
              <div className="flex items-center gap-2 font-semibold text-amber-300">
                <Sparkles className="h-4 w-4 shrink-0" />
                Firebase Cloud Keys Not Connected Yet
              </div>
              <p className="leading-relaxed opacity-90">
                Add your <code className="font-mono-num">VITE_FIREBASE_*</code> keys in <code className="font-mono-num">.env</code> or Netlify to activate Gmail OAuth & cloud sync. You can launch Local Offline Mode right now to explore everything!
              </p>
              <button
                type="button"
                onClick={enterGuestMode}
                className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-3.5 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-amber-300 active:scale-[0.99]"
              >
                <Smartphone className="h-4 w-4" />
                Open App in Local Offline Mode
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Google OAuth Button */}
          <button
            type="button"
            disabled={busy || !isFirebaseConfigured}
            onClick={handleGoogle}
            className="flex w-full items-center justify-center gap-3 rounded-2xl border border-theme bg-white px-4 py-3 text-sm font-bold text-slate-900 shadow-sm transition hover:bg-slate-100 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            Continue with Gmail / Google
          </button>

          <div className="flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-700/40" />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-faint-theme">
              or email & password
            </span>
            <div className="h-px flex-1 bg-slate-700/40" />
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-3 rounded-2xl surface-input p-1 text-xs font-semibold">
            {[
              { id: 'signin', label: 'Sign In' },
              { id: 'signup', label: 'Sign Up' },
              { id: 'magic', label: 'Recovery' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setMode(tab.id);
                  setError('');
                  setNotice('');
                }}
                className={`rounded-xl py-2 transition ${
                  mode === tab.id || (mode === 'forgot' && tab.id === 'magic')
                    ? 'bg-indigo-600 text-white shadow'
                    : 'text-muted-theme hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-300">
              {error}
            </div>
          )}

          {notice && (
            <div className="flex items-start gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-medium text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{notice}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'signup' && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-muted-theme">Full Name</label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint-theme" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Aarav Patel"
                    className="surface-input w-full rounded-xl py-2.5 pl-10 pr-3.5 text-sm"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-muted-theme">Email Address</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint-theme" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@gmail.com"
                  className="surface-input w-full rounded-xl py-2.5 pl-10 pr-3.5 text-sm"
                />
              </div>
            </div>

            {(mode === 'signin' || mode === 'signup') && (
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-semibold text-muted-theme">Password</label>
                  {mode === 'signin' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode('forgot');
                        setError('');
                        setNotice('');
                      }}
                      className="text-xs font-semibold text-indigo-400 hover:text-indigo-300"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint-theme" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="surface-input w-full rounded-xl py-2.5 pl-10 pr-10 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-faint-theme hover:text-slate-200"
                    aria-label="Toggle password visibility"
                  >
                    {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            )}

            {mode === 'signup' && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-muted-theme">Confirm Password</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint-theme" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="surface-input w-full rounded-xl py-2.5 pl-10 pr-3.5 text-sm"
                  />
                </div>
              </div>
            )}

            {(mode === 'forgot' || mode === 'magic') && (
              <div className="rounded-xl border border-indigo-500/25 bg-indigo-500/10 p-3 text-xs text-indigo-200 space-y-2">
                <div className="flex items-center gap-2 font-semibold">
                  <KeyRound className="h-4 w-4 text-indigo-400" />
                  {mode === 'forgot' ? 'Reset Password via Email' : 'Passwordless Recovery Link'}
                </div>
                <p className="opacity-85 leading-relaxed">
                  {mode === 'forgot'
                    ? 'We will send a password reset email so you can set a new password right away.'
                    : 'Lost your password or switching phones? Get a 1-tap email link that logs you straight back into your synced account.'}
                </p>
                <div className="flex gap-3 pt-0.5 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setMode('forgot')}
                    className={mode === 'forgot' ? 'text-cyan-300 underline' : 'text-muted-theme'}
                  >
                    Reset Password
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('magic')}
                    className={mode === 'magic' ? 'text-cyan-300 underline' : 'text-muted-theme'}
                  >
                    1-Tap Email Link
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={busy || !isFirebaseConfigured}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-cyan-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-600/25 transition hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {busy
                ? 'Please wait...'
                : mode === 'signin'
                  ? 'Sign In to My Account'
                  : mode === 'signup'
                    ? 'Create Synced Account'
                    : mode === 'forgot'
                      ? 'Send Password Reset Email'
                      : 'Send Magic Recovery Link'}
            </button>
          </form>

          {/* Recovery guarantee + Local fallback */}
          <div className="flex items-center justify-between gap-2 border-t border-theme pt-3 text-[11px] text-faint-theme">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              Link Google + Email inside for dual recovery
            </span>
            {isFirebaseConfigured && (
              <button
                type="button"
                onClick={enterGuestMode}
                className="inline-flex items-center gap-1 font-semibold text-muted-theme hover:text-indigo-400"
              >
                <WifiOff className="h-3 w-3" />
                Offline mode
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

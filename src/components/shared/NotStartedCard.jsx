import { CheckCircle2, Lock, Unlock } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';

export default function NotStartedCard({ semester }) {
  const { unlockSemester, setActiveSemester } = useAppStore();

  if (semester.status === 'ended') {
    return (
      <div className="surface-card rounded-3xl p-6 sm:p-8 text-center max-w-xl mx-auto mt-4 space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
          <CheckCircle2 className="h-7 w-7" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-lg font-extrabold">{semester.label} is Over</h2>
          <p className="text-sm text-muted-theme leading-relaxed">
            {semester.name} has already been completed. Switch to Sem 4 to manage your current subjects and daily attendance.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setActiveSemester('sem-4')}
          className="inline-flex items-center justify-center rounded-2xl bg-gradient-to-r from-indigo-600 to-cyan-600 px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-indigo-600/25"
        >
          Go to Sem 4
        </button>
      </div>
    );
  }

  return (
    <div className="surface-card rounded-3xl p-6 sm:p-8 text-center max-w-xl mx-auto mt-4 space-y-5 relative overflow-hidden">
      <div className="pointer-events-none absolute -top-16 left-1/2 -translate-x-1/2 h-40 w-40 rounded-full bg-indigo-500/15 blur-2xl" />
      <div className="relative mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-theme surface-input text-muted-theme">
        <Lock className="h-7 w-7" />
      </div>
      <div className="space-y-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-theme px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-faint-theme">
          Locked for Now
        </span>
        <h2 className="text-xl font-extrabold">{semester.label}</h2>
        <p className="text-sm text-muted-theme leading-relaxed">
          {semester.name} is kept locked until your current semester finishes. Unlock it whenever you&apos;re ready to start {semester.name}.
        </p>
      </div>
      <button
        type="button"
        onClick={() => unlockSemester(semester.id)}
        className="inline-flex items-center justify-center gap-2 rounded-2xl border border-indigo-500/40 bg-indigo-500/15 px-5 py-3 text-xs font-bold text-indigo-300 transition hover:bg-indigo-500/25"
      >
        <Unlock className="h-4 w-4" />
        Unlock {semester.name}
      </button>
    </div>
  );
}

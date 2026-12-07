import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  CalendarCheck2,
  CalendarDays,
  Check,
  CheckCircle2,
  Cloud,
  CloudOff,
  Download,
  Lock,
  Moon,
  RefreshCw,
  RotateCcw,
  Settings,
  Sparkles,
  Sun,
  Undo2,
  Upload,
  UserCircle2,
  X,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';

const THEME_CYCLE = ['midnight', 'amoled', 'daylight'];

export default function AppShell({ activeTab, onChangeTab, showAccount, onToggleAccount, children }) {
  const {
    authUser,
    syncStatus,
    forceCloudSync,
    theme,
    setTheme,
    semesters,
    activeSemesterId,
    setActiveSemester,
    subjects,
    logs,
    settings,
    updateSettings,
    endSemester,
    importBackupData,
    resetAppData,
    lastUndoAction,
    undoLastAttendance,
  } = useAppStore();

  const [showSettings, setShowSettings] = useState(false);
  const [backupNotice, setBackupNotice] = useState('');
  const fileInputRef = useRef(null);

  const currentSem = semesters.find((s) => s.id === activeSemesterId) || semesters[0];

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const nextTheme = () => {
    const idx = THEME_CYCLE.indexOf(theme);
    setTheme(THEME_CYCLE[(idx + 1) % THEME_CYCLE.length]);
  };

  const handleExportJson = () => {
    const data = {
      exportedAt: new Date().toISOString(),
      activeSemesterId,
      semesters,
      subjects,
      logs,
      settings,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendpulse-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupNotice('Backup JSON downloaded!');
  };

  const handleImportJson = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      importBackupData(JSON.parse(text));
      setBackupNotice('Backup restored successfully!');
    } catch (err) {
      setBackupNotice(err?.message || 'Could not import JSON file.');
    }
    e.target.value = '';
  };

  return (
    <div className="min-h-dvh surface-app flex flex-col">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-20 surface-glass border-b">
        <div className="mx-auto max-w-5xl px-3.5 sm:px-6 pt-2.5 pb-2.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              {showAccount ? (
                <button
                  type="button"
                  onClick={() => onToggleAccount(false)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-theme surface-card px-3 py-1.5 text-xs font-bold hover:border-indigo-500/40"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back
                </button>
              ) : (
                <>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 p-[1px]">
                    <div className="flex h-full w-full items-center justify-center rounded-[11px] bg-[#090b12]">
                      <Activity className="h-4.5 w-4.5 text-emerald-400" />
                    </div>
                  </div>
                  <div>
                    <div className="text-sm sm:text-base font-extrabold leading-tight tracking-tight">
                      Attend<span className="text-cyan-400">Pulse</span>
                    </div>
                    <div className="text-[10px] font-medium text-faint-theme">
                      {authUser?.isGuest ? 'Local Mode' : authUser?.email || 'Synced'}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Right Quick Actions */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => (authUser?.isGuest ? onToggleAccount(true) : forceCloudSync())}
                title={authUser?.isGuest ? 'Connect Google/Email backup' : 'Tap to sync now'}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                  authUser?.isGuest
                    ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                    : syncStatus === 'synced'
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                      : syncStatus === 'syncing'
                        ? 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300'
                        : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                }`}
              >
                {authUser?.isGuest ? (
                  <>
                    <CloudOff className="h-3 w-3" />
                    <span className="hidden sm:inline">Local</span>
                  </>
                ) : syncStatus === 'syncing' ? (
                  <>
                    <RefreshCw className="h-3 w-3 animate-spin" />
                    <span className="hidden sm:inline">Syncing</span>
                  </>
                ) : syncStatus === 'synced' ? (
                  <>
                    <Cloud className="h-3 w-3" />
                    <span className="hidden sm:inline">Synced</span>
                  </>
                ) : (
                  <>
                    <CloudOff className="h-3 w-3" />
                    <span className="hidden sm:inline">Offline</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={nextTheme}
                title={`Theme: ${theme} (tap to switch)`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-theme surface-card text-muted-theme transition hover:text-indigo-400"
              >
                {theme === 'daylight' ? (
                  <Sun className="h-4 w-4 text-amber-500" />
                ) : theme === 'amoled' ? (
                  <Sparkles className="h-4 w-4 text-cyan-400" />
                ) : (
                  <Moon className="h-4 w-4 text-indigo-400" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setBackupNotice('');
                  setShowSettings(true);
                }}
                title="Settings & Backup"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-theme surface-card text-muted-theme transition hover:text-cyan-400"
              >
                <Settings className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => onToggleAccount(!showAccount)}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition ${
                  showAccount
                    ? 'border-indigo-400 ring-2 ring-indigo-500/30'
                    : 'border-theme'
                }`}
                aria-label="Account & Security"
              >
                {authUser?.photoURL ? (
                  <img
                    src={authUser.photoURL}
                    alt=""
                    className="h-full w-full rounded-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <UserCircle2 className="h-5 w-5 text-indigo-400" />
                )}
              </button>
            </div>
          </div>

          {!showAccount && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-0.5">
              {/* 6 Semester Pills (Sem 3 to Sem 8) */}
              {activeTab === 'attendance' ? (
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  {semesters.map((sem) => {
                    const isSelected = sem.id === activeSemesterId;
                    const isLocked = sem.status === 'locked' || sem.status === 'not_started';
                    return (
                      <button
                        key={sem.id}
                        type="button"
                        onClick={() => setActiveSemester(sem.id)}
                        className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                          isSelected
                            ? 'bg-gradient-to-r from-indigo-600 to-cyan-600 text-white shadow-md shadow-indigo-600/25'
                            : isLocked
                              ? 'border border-dashed border-theme text-faint-theme hover:border-indigo-500/40'
                              : 'border border-theme surface-card text-muted-theme hover:text-indigo-300'
                        }`}
                      >
                        {sem.status === 'ended' && (
                          <CheckCircle2
                            className={`h-3.5 w-3.5 ${isSelected ? 'text-emerald-200' : 'text-emerald-400'}`}
                          />
                        )}
                        {sem.status === 'active' && (
                          <span className="h-2 w-2 rounded-full bg-cyan-300 animate-pulse" />
                        )}
                        {isLocked && <Lock className="h-3 w-3 opacity-65" />}
                        <span>{sem.name}</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="text-xs font-bold text-muted-theme">
                  SY COMP-D · Timetable &amp; Faculty
                </div>
              )}

              {/* 2-Tab Switcher: Attendance | Timetable */}
              <div className="grid grid-cols-2 sm:inline-flex rounded-2xl surface-input p-1 text-xs font-bold shrink-0">
                <button
                  type="button"
                  onClick={() => onChangeTab('attendance')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-1.5 transition ${
                    activeTab === 'attendance'
                      ? 'bg-gradient-to-r from-indigo-600 to-cyan-600 text-white shadow'
                      : 'text-muted-theme hover:text-slate-200'
                  }`}
                >
                  <CalendarCheck2 className="h-3.5 w-3.5" />
                  Attendance
                </button>
                <button
                  type="button"
                  onClick={() => onChangeTab('timetable')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-1.5 transition ${
                    activeTab === 'timetable'
                      ? 'bg-gradient-to-r from-indigo-600 to-cyan-600 text-white shadow'
                      : 'text-muted-theme hover:text-slate-200'
                  }`}
                >
                  <CalendarDays className="h-3.5 w-3.5" />
                  Timetable
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-5xl flex-1 px-3.5 sm:px-6 pt-4 pb-16">
        {children}
      </main>

      {/* 5-Second Undo Snackbar */}
      {lastUndoAction && (
        <div className="fixed bottom-5 left-1/2 z-40 -translate-x-1/2 w-[calc(100%-2rem)] max-w-sm">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-indigo-500/40 bg-[#141a2e]/95 px-4 py-3 text-xs text-slate-100 shadow-2xl backdrop-blur-xl">
            <div className="flex items-center gap-2 min-w-0">
              <Check className="h-4 w-4 shrink-0 text-emerald-400" />
              <span className="truncate font-semibold">{lastUndoAction.label}</span>
            </div>
            <button
              type="button"
              onClick={undoLastAttendance}
              className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-indigo-500 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-indigo-400"
            >
              <Undo2 className="h-3.5 w-3.5" />
              Undo
            </button>
          </div>
        </div>
      )}

      {/* Compact Settings & Backup Modal */}
      {showSettings && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4 backdrop-blur-sm">
          <div className="surface-card w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">Settings &amp; Backup</h3>
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                className="rounded-full p-1.5 text-muted-theme hover:bg-slate-500/15"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-muted-theme">
                  Compulsory Target (%)
                </label>
                <input
                  type="number"
                  min="50"
                  max="95"
                  value={settings.defaultTargetPct}
                  onChange={(e) => {
                    const raw = e.target.value;
                    if (raw === '') return;
                    updateSettings({ defaultTargetPct: Number(raw) });
                  }}
                  onBlur={(e) =>
                    updateSettings({
                      defaultTargetPct: Math.min(95, Math.max(50, Number(e.target.value) || 75)),
                    })
                  }
                  className="surface-input w-full rounded-xl px-3 py-2 text-sm font-mono-num"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-muted-theme">Color Vibe</label>
                <select
                  value={theme}
                  onChange={(e) => setTheme(e.target.value)}
                  className="surface-input w-full rounded-xl px-2.5 py-2 text-xs font-bold"
                >
                  <option value="midnight">Midnight Neon</option>
                  <option value="amoled">AMOLED Black</option>
                  <option value="daylight">Daylight</option>
                </select>
              </div>
            </div>

            {currentSem?.status === 'active' && (
              <button
                type="button"
                onClick={() => {
                  if (window.confirm(`Mark ${currentSem.name} as completed?`)) {
                    endSemester(currentSem.id);
                    setShowSettings(false);
                  }
                }}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 py-2.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/20"
              >
                <CheckCircle2 className="h-4 w-4" />
                End {currentSem.name}
              </button>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-theme py-2.5 text-xs font-bold hover:border-indigo-500/40"
              >
                <Download className="h-3.5 w-3.5 text-cyan-400" />
                Export JSON
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-theme py-2.5 text-xs font-bold hover:border-indigo-500/40"
              >
                <Upload className="h-3.5 w-3.5 text-indigo-400" />
                Import JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={handleImportJson}
                className="hidden"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                if (window.confirm('Reset all attendance logs? Your hardcoded Sem 4 subjects stay.')) {
                  resetAppData();
                  setShowSettings(false);
                }
              }}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 py-2.5 text-xs font-bold text-rose-300 hover:bg-rose-500/10"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Attendance Data
            </button>

            {backupNotice && <p className="text-xs font-semibold text-emerald-400">{backupNotice}</p>}
          </div>
        </div>
      )}
    </div>
  );
}

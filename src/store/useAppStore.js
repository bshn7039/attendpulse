import { create } from 'zustand';
import { createInitialAppState, mergeHardcodedSem4Subjects } from '../data/seedData';
import { readLocalState, writeLocalState } from '../lib/localDb';
import {
  isFirebaseConfigured,
  loadCloudUserData,
  logCloudAttendanceEvent,
  saveCloudUserData,
} from '../lib/firebase';
import { getTodayIso } from '../utils/academicMath';

const THEME_STORAGE_KEY = 'attendpulse_theme';
const GUEST_MODE_KEY = 'attendpulse_guest_mode';

let syncTimer = null;
let undoTimer = null;

function makeId(prefix = 'id') {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function sanitizePayload(state) {
  return {
    activeSemesterId: state.activeSemesterId,
    semesters: state.semesters,
    subjects: state.subjects,
    logs: state.logs,
    activityLog: state.activityLog || [],
    timetable: state.timetable,
    settings: state.settings,
    updatedAtMs: state.updatedAtMs || Date.now(),
  };
}

export const useAppStore = create((set, get) => ({
  authReady: false,
  authUser: null,
  isGuestMode: window.localStorage.getItem(GUEST_MODE_KEY) === '1',
  hydrating: false,
  syncStatus: 'idle',
  syncError: null,
  lastSyncedAt: null,

  theme: window.localStorage.getItem(THEME_STORAGE_KEY) || 'midnight',

  ...createInitialAppState(),
  activityLog: [],
  lastUndoAction: null,

  setTheme: (theme) => {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    document.documentElement.dataset.theme = theme;
    set({ theme });
  },

  enterGuestMode: async () => {
    window.localStorage.setItem(GUEST_MODE_KEY, '1');
    const guestUser = {
      uid: 'guest',
      isGuest: true,
      displayName: 'Local Mode',
      email: null,
      providerData: [],
    };
    set({ isGuestMode: true, authUser: guestUser, authReady: true });
    await get().hydrateForUser(guestUser);
  },

  exitGuestMode: () => {
    window.localStorage.removeItem(GUEST_MODE_KEY);
    set({ isGuestMode: false, authUser: null });
  },

  setAuthUser: async (firebaseUser) => {
    if (!firebaseUser) {
      if (get().isGuestMode) {
        const guestUser = {
          uid: 'guest',
          isGuest: true,
          displayName: 'Local Mode',
          email: null,
          providerData: [],
        };
        set({ authUser: guestUser, authReady: true });
        await get().hydrateForUser(guestUser);
      } else {
        set({ authUser: null, authReady: true, syncStatus: 'idle' });
      }
      return;
    }

    window.localStorage.removeItem(GUEST_MODE_KEY);
    set({
      authUser: firebaseUser,
      isGuestMode: false,
      authReady: true,
    });
    await get().hydrateForUser(firebaseUser);
  },

  hydrateForUser: async (user) => {
    if (!user?.uid) {
      set({ hydrating: false });
      return;
    }

    const uid = user.uid;
    let localData = null;

    try {
      localData = await readLocalState(uid);
      if (!localData && !user.isGuest) {
        localData = await readLocalState('guest');
      }
    } catch {
      localData = null;
    }

    const initial = localData || createInitialAppState();
    const initialSubjects = mergeHardcodedSem4Subjects(initial.subjects || []);

    // Immediately unblock UI with local/default state; never stall on network
    set({
      activeSemesterId: initial.activeSemesterId || 'sem-4',
      semesters: initial.semesters || createInitialAppState().semesters,
      subjects: initialSubjects,
      logs: initial.logs || [],
      activityLog: initial.activityLog || [],
      timetable: initial.timetable || [],
      settings: {
        ...createInitialAppState().settings,
        ...(initial.settings || {}),
      },
      updatedAtMs: initial.updatedAtMs || Date.now(),
      hydrating: false,
    });

    if (!localData) {
      writeLocalState(uid, sanitizePayload(get()));
    }

    if (user.isGuest || !isFirebaseConfigured) {
      set({ syncStatus: 'offline' });
      return;
    }

    // Background cloud reconciliation
    try {
      set({ syncStatus: 'syncing', syncError: null });
      const cloudData = await loadCloudUserData(uid);
      const localMs = localData?.updatedAtMs || 0;
      const cloudMs = cloudData?.updatedAtMs || 0;

      if (cloudData && (!localData || cloudMs >= localMs)) {
        const mergedSubjects = mergeHardcodedSem4Subjects(cloudData.subjects || []);
        const reconciled = {
          activeSemesterId: cloudData.activeSemesterId || 'sem-4',
          semesters: cloudData.semesters || createInitialAppState().semesters,
          subjects: mergedSubjects,
          logs: cloudData.logs || [],
          activityLog: cloudData.activityLog || [],
          timetable: cloudData.timetable || [],
          settings: {
            ...createInitialAppState().settings,
            ...(cloudData.settings || {}),
          },
          updatedAtMs: cloudMs || Date.now(),
        };
        await writeLocalState(uid, reconciled);
        set({ ...reconciled, syncStatus: 'synced', lastSyncedAt: Date.now() });
      } else {
        await saveCloudUserData(uid, sanitizePayload(get()));
        set({ syncStatus: 'synced', lastSyncedAt: Date.now() });
      }
    } catch (err) {
      set({
        syncStatus: navigator.onLine ? 'error' : 'offline',
        syncError: err?.message || 'Cloud sync paused (using local data)',
      });
    }
  },

  persistState: () => {
    const state = get();
    const uid = state.authUser?.uid || 'guest';
    const payload = sanitizePayload({ ...state, updatedAtMs: Date.now() });
    set({ updatedAtMs: payload.updatedAtMs });

    writeLocalState(uid, payload);

    if (state.authUser && !state.authUser.isGuest && isFirebaseConfigured) {
      if (syncTimer) clearTimeout(syncTimer);
      set({ syncStatus: 'syncing', syncError: null });
      syncTimer = setTimeout(async () => {
        try {
          await saveCloudUserData(uid, payload);
          set({ syncStatus: 'synced', lastSyncedAt: Date.now(), syncError: null });
        } catch (err) {
          set({
            syncStatus: navigator.onLine ? 'error' : 'offline',
            syncError: err?.message || 'Sync delayed (saved locally)',
          });
        }
      }, 150);
    }
  },

  recordEvent: (action, details) => {
    const state = get();
    const user = state.authUser;
    const event = {
      id: makeId('evt'),
      userId: user?.uid || 'guest',
      userEmail: user?.email || null,
      action,
      ...details,
      createdAt: Date.now(),
    };

    set((s) => ({
      activityLog: [event, ...(s.activityLog || [])].slice(0, 200),
    }));

    if (user && !user.isGuest && isFirebaseConfigured) {
      logCloudAttendanceEvent(user.uid, event).catch(() => {});
    }
  },

  forceCloudSync: async () => {
    const state = get();
    if (!state.authUser || state.authUser.isGuest || !isFirebaseConfigured) return;
    if (syncTimer) {
      clearTimeout(syncTimer);
      syncTimer = null;
    }
    set({ syncStatus: 'syncing', syncError: null });
    try {
      const payload = sanitizePayload(state);
      await saveCloudUserData(state.authUser.uid, payload);
      set({ syncStatus: 'synced', lastSyncedAt: Date.now() });
    } catch (err) {
      set({
        syncStatus: navigator.onLine ? 'error' : 'offline',
        syncError: err?.message || 'Could not sync right now',
      });
    }
  },

  setActiveSemester: (semesterId) => {
    set({ activeSemesterId: semesterId });
    get().persistState();
  },

  unlockSemester: (semesterId) => {
    set((state) => ({
      activeSemesterId: semesterId,
      semesters: state.semesters.map((s) =>
        s.id === semesterId ? { ...s, status: 'active' } : s
      ),
    }));
    get().persistState();
  },

  endSemester: (semesterId) => {
    set((state) => ({
      semesters: state.semesters.map((s) =>
        s.id === semesterId ? { ...s, status: 'ended' } : s
      ),
    }));
    get().persistState();
  },

  markAttendance: ({ subjectId, stream, status, date = getTodayIso() }) => {
    const newLog = {
      id: makeId('log'),
      subjectId,
      stream,
      status,
      date,
      createdAt: Date.now(),
    };
    const sub = get().subjects.find((s) => s.id === subjectId);
    const streamLabel =
      stream === 'theory'
        ? 'Lec'
        : sub?.practicalLabel === 'Tutorials'
          ? 'Tut'
          : 'Lab';

    if (undoTimer) clearTimeout(undoTimer);
    undoTimer = setTimeout(() => {
      set({ lastUndoAction: null });
    }, 5000);

    set((state) => ({
      logs: [newLog, ...state.logs],
      lastUndoAction: {
        logId: newLog.id,
        label: `${sub?.code || 'Subject'} (${streamLabel}) → ${
          status === 'present' ? 'Present' : 'Absent'
        }`,
      },
    }));

    get().recordEvent(status, {
      logId: newLog.id,
      subjectId,
      subjectCode: sub?.code || null,
      stream,
      date,
    });
    get().persistState();
  },

  undoLastAttendance: () => {
    const action = get().lastUndoAction;
    if (!action) return;
    if (undoTimer) clearTimeout(undoTimer);
    set((state) => ({
      logs: state.logs.filter((l) => l.id !== action.logId),
      lastUndoAction: null,
    }));
    get().recordEvent('undo', { logId: action.logId, label: action.label });
    get().persistState();
  },

  toggleLogStatus: (logId) => {
    const target = get().logs.find((l) => l.id === logId);
    if (!target) return;
    const nextStatus = target.status === 'present' ? 'absent' : 'present';
    set((state) => ({
      logs: state.logs.map((l) => (l.id === logId ? { ...l, status: nextStatus } : l)),
    }));
    get().recordEvent('toggle', {
      logId,
      subjectId: target.subjectId,
      stream: target.stream,
      date: target.date,
      from: target.status,
      to: nextStatus,
    });
    get().persistState();
  },

  deleteLog: (logId) => {
    const target = get().logs.find((l) => l.id === logId);
    set((state) => ({
      logs: state.logs.filter((l) => l.id !== logId),
    }));
    get().recordEvent('delete', {
      logId,
      subjectId: target?.subjectId || null,
      stream: target?.stream || null,
      date: target?.date || null,
    });
    get().persistState();
  },

  setBaselineCounts: (subjectId, stream, desiredAttended, desiredTotal) => {
    const sub = get().subjects.find((s) => s.id === subjectId);
    set((state) => {
      const subLogs = state.logs.filter(
        (l) => l.subjectId === subjectId && l.stream === stream && l.status !== 'cancelled'
      );
      const logAttended = subLogs.filter((l) => l.status === 'present').length;
      const logTotal = subLogs.length;

      const baseAttended = Math.max(0, Number(desiredAttended) - logAttended);
      const baseTotal = Math.max(baseAttended, Number(desiredTotal) - logTotal);

      if (Number(desiredTotal) < logTotal || Number(desiredAttended) < logAttended) {
        const nextLogs = state.logs.filter((l) => !(l.subjectId === subjectId && l.stream === stream));
        return {
          logs: nextLogs,
          subjects: state.subjects.map((s) => {
            if (s.id !== subjectId) return s;
            const key = stream === 'theory' ? 'initialTheory' : 'initialPractical';
            return {
              ...s,
              [key]: {
                attended: Math.max(0, Number(desiredAttended)),
                total: Math.max(Number(desiredAttended), Number(desiredTotal)),
              },
            };
          }),
        };
      }

      return {
        subjects: state.subjects.map((s) => {
          if (s.id !== subjectId) return s;
          const key = stream === 'theory' ? 'initialTheory' : 'initialPractical';
          return {
            ...s,
            [key]: { attended: baseAttended, total: baseTotal },
          };
        }),
      };
    });

    get().recordEvent('edit', {
      subjectId,
      subjectCode: sub?.code || null,
      stream,
      desiredAttended: Number(desiredAttended),
      desiredTotal: Number(desiredTotal),
    });
    get().persistState();
  },

  updateSettings: (patch) => {
    set((state) => ({
      settings: { ...state.settings, ...patch },
    }));
    get().persistState();
  },

  importBackupData: (rawData) => {
    if (!rawData || !Array.isArray(rawData.semesters) || !Array.isArray(rawData.subjects)) {
      throw new Error('Invalid backup JSON file.');
    }
    set({
      activeSemesterId: rawData.activeSemesterId || 'sem-4',
      semesters: rawData.semesters,
      subjects: mergeHardcodedSem4Subjects(rawData.subjects),
      logs: Array.isArray(rawData.logs) ? rawData.logs : [],
      activityLog: Array.isArray(rawData.activityLog) ? rawData.activityLog : [],
      timetable: Array.isArray(rawData.timetable) ? rawData.timetable : [],
      settings: {
        ...createInitialAppState().settings,
        ...(rawData.settings || {}),
      },
    });
    get().persistState();
  },

  resetAppData: () => {
    const fresh = createInitialAppState();
    set({ ...fresh, activityLog: [], lastUndoAction: null });
    get().recordEvent('reset', {});
    get().persistState();
  },
}));

if (typeof window !== 'undefined') {
  const flushIfPending = () => {
    if (syncTimer) {
      useAppStore.getState().forceCloudSync();
    }
  };
  window.addEventListener('pagehide', flushIfPending);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushIfPending();
  });
}

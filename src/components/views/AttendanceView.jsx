import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Check,
  Edit3,
  History,
  Trash2,
  X,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { getSubjectAttendance, getTodayIso } from '../../utils/academicMath';
import NotStartedCard from '../shared/NotStartedCard';

function tierStyles(tier) {
  switch (tier) {
    case 'safe':
      return {
        text: 'text-emerald-400',
        bar: 'bg-emerald-400',
        badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
        label: 'Safe (85%+)',
      };
    case 'warning':
      return {
        text: 'text-amber-400',
        bar: 'bg-amber-400',
        badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
        label: '75%+ Met',
      };
    case 'critical':
      return {
        text: 'text-rose-400',
        bar: 'bg-rose-500',
        badge: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
        label: 'Below 75%',
      };
    default:
      return {
        text: 'text-muted-theme',
        bar: 'bg-slate-600',
        badge: 'bg-slate-500/15 text-muted-theme border-theme',
        label: 'No Classes',
      };
  }
}

export default function AttendanceView() {
  const {
    semesters,
    activeSemesterId,
    subjects,
    logs,
    settings,
    markAttendance,
    setBaselineCounts,
    toggleLogStatus,
    deleteLog,
  } = useAppStore();

  const currentSem = semesters.find((s) => s.id === activeSemesterId) || semesters[0];
  const semSubjects = useMemo(
    () => subjects.filter((s) => s.semesterId === currentSem.id),
    [subjects, currentSem.id]
  );
  const targetPct = currentSem.targetAttendancePct ?? settings.defaultTargetPct ?? 75;

  const [editing, setEditing] = useState(null);
  const [historySubId, setHistorySubId] = useState(null);
  const [customDate, setCustomDate] = useState(getTodayIso());
  const [customStream, setCustomStream] = useState('theory');

  const { computed, theoryAtt, theoryTot, practAtt, practTot } = useMemo(() => {
    let tAtt = 0;
    let tTot = 0;
    let pAtt = 0;
    let pTot = 0;

    const list = semSubjects.map((sub) => {
      const att = getSubjectAttendance(sub, logs, targetPct);
      if (sub.hasLectures) {
        tAtt += att.theory.attended;
        tTot += att.theory.total;
      }
      if (sub.hasPracticals) {
        pAtt += att.practical.attended;
        pTot += att.practical.total;
      }
      return { sub, att };
    });

    return { computed: list, theoryAtt: tAtt, theoryTot: tTot, practAtt: pAtt, practTot: pTot };
  }, [semSubjects, logs, targetPct]);

  if (currentSem.status !== 'active') {
    return <NotStartedCard semester={currentSem} />;
  }

  const combinedAtt = theoryAtt + practAtt;
  const combinedTot = theoryTot + practTot;

  const theoryPct = theoryTot > 0 ? (theoryAtt / theoryTot) * 100 : null;
  const practPct = practTot > 0 ? (practAtt / practTot) * 100 : null;
  const combinedPct = combinedTot > 0 ? (combinedAtt / combinedTot) * 100 : null;

  const historySub = semSubjects.find((s) => s.id === historySubId);
  const historyLogs = historySub
    ? logs.filter((l) => l.subjectId === historySub.id).sort((a, b) => b.date.localeCompare(a.date))
    : [];

  const handleSaveEdit = (e) => {
    e.preventDefault();
    if (!editing) return;
    setBaselineCounts(editing.subjectId, editing.stream, editing.attended, editing.total);
    setEditing(null);
  };

  return (
    <div className="space-y-4">
      {/* 3 Summary Cards: Theory, Practical/Tut, Overall */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        {[
          { label: 'Theory', att: theoryAtt, tot: theoryTot, pct: theoryPct },
          { label: 'Prac / Tut', att: practAtt, tot: practTot, pct: practPct },
          { label: 'Overall', att: combinedAtt, tot: combinedTot, pct: combinedPct },
        ].map((card) => {
          const tier =
            card.pct === null
              ? 'neutral'
              : card.pct >= 85
                ? 'safe'
                : card.pct >= targetPct
                  ? 'warning'
                  : 'critical';
          const st = tierStyles(tier);
          return (
            <div key={card.label} className="surface-card rounded-2xl sm:rounded-3xl p-3 sm:p-4 space-y-1.5">
              <div className="text-[11px] font-bold text-muted-theme">{card.label}</div>
              <div className={`text-lg sm:text-2xl font-extrabold font-mono-num ${st.text}`}>
                {card.pct !== null ? `${card.pct.toFixed(1)}%` : '—'}
              </div>
              <div className="relative h-1.5 w-full rounded-full bg-slate-700/40 overflow-hidden">
                <div
                  className={`h-full rounded-full ${st.bar}`}
                  style={{ width: `${Math.min(100, card.pct || 0)}%` }}
                />
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-white/70"
                  style={{ left: `${targetPct}%` }}
                />
              </div>
              <div className="text-[10px] sm:text-[11px] font-mono-num text-faint-theme">
                {card.att}/{card.tot}
              </div>
            </div>
          );
        })}
      </div>

      {/* Subject Attendance Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {computed.map(({ sub, att }) => {
          const theoryCritical = sub.hasLectures && att.theory.tier === 'critical';
          const practCritical = sub.hasPracticals && att.practical.tier === 'critical';
          const anyCritical = theoryCritical || practCritical || att.combined.tier === 'critical';

          const displayTier = anyCritical ? 'critical' : att.combined.tier;
          const overallSt = tierStyles(displayTier);

          const warningParts = [];
          if (theoryCritical) warningParts.push(`${sub.theoryLabel || 'Theory'} (${att.theory.pct.toFixed(1)}%)`);
          if (practCritical) warningParts.push(`${sub.practicalLabel || 'Practical'} (${att.practical.pct.toFixed(1)}%)`);

          return (
            <div
              key={sub.id}
              className={`surface-card rounded-3xl p-4 space-y-3.5 transition ${
                anyCritical ? 'border-rose-500/45 ring-1 ring-rose-500/20' : ''
              }`}
            >
              {anyCritical && (
                <div className="flex items-center gap-2 rounded-xl bg-rose-500/15 px-3 py-1.5 text-[11px] font-bold text-rose-300 animate-pulse-soft">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    Below {targetPct}% compulsory:{' '}
                    {warningParts.length > 0 ? warningParts.join(' & ') : `${att.combined.pct?.toFixed(1)}%`}
                  </span>
                </div>
              )}

              {/* Card Header */}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="rounded-lg bg-indigo-500/15 px-2 py-0.5 text-[11px] font-extrabold text-indigo-300 font-mono-num">
                      {sub.code}
                    </span>
                    <span className="rounded-md bg-slate-500/15 px-1.5 py-0.5 text-[10px] font-bold text-muted-theme">
                      {sub.scheme || sub.category}
                    </span>
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${overallSt.badge}`}>
                      {overallSt.label}
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-sm font-extrabold leading-snug truncate">{sub.name}</h3>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setHistorySubId(sub.id);
                    setCustomStream(sub.hasLectures ? 'theory' : 'practical');
                  }}
                  className="inline-flex h-8 shrink-0 items-center gap-1 rounded-xl border border-theme px-2.5 text-[11px] font-bold text-muted-theme hover:text-cyan-300"
                  title="Date-wise Attendance Log"
                >
                  <History className="h-3.5 w-3.5" />
                  Log
                </button>
              </div>

              {/* Separate Streams: Theory Lectures & Practicals / Tutorials */}
              <div className="space-y-2.5">
                {[
                  {
                    enabled: sub.hasLectures,
                    stream: 'theory',
                    label: sub.theoryLabel || 'Theory Lectures',
                    data: att.theory,
                  },
                  {
                    enabled: sub.hasPracticals,
                    stream: 'practical',
                    label: sub.practicalLabel || 'Practicals',
                    data: att.practical,
                  },
                ]
                  .filter((r) => r.enabled)
                  .map((row) => {
                    const st = tierStyles(row.data.tier);
                    const isEditingThis =
                      editing?.subjectId === sub.id && editing?.stream === row.stream;

                    return (
                      <div key={row.stream} className="rounded-2xl surface-input p-3 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-xs font-bold">{row.label}</div>
                          <div className="flex items-baseline gap-2">
                            <span className="text-[11px] font-mono-num text-faint-theme">
                              {row.data.attended}/{row.data.total}
                            </span>
                            <span className={`text-base font-extrabold font-mono-num ${st.text}`}>
                              {row.data.pct !== null ? `${row.data.pct.toFixed(1)}%` : '—'}
                            </span>
                          </div>
                        </div>

                        <div className="relative h-1.5 w-full rounded-full bg-slate-700/40 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${st.bar}`}
                            style={{ width: `${Math.min(100, row.data.pct || 0)}%` }}
                          />
                          <div
                            className="absolute top-0 bottom-0 w-0.5 bg-white/70"
                            style={{ left: `${targetPct}%` }}
                          />
                        </div>

                        {isEditingThis ? (
                          <form onSubmit={handleSaveEdit} className="flex items-center gap-2 pt-1">
                            <input
                              type="number"
                              min="0"
                              value={editing.attended}
                              onChange={(e) =>
                                setEditing({ ...editing, attended: e.target.value })
                              }
                              className="surface-card w-20 rounded-xl px-2.5 py-1.5 text-xs font-mono-num"
                              aria-label="Attended classes"
                            />
                            <span className="text-xs text-faint-theme">/</span>
                            <input
                              type="number"
                              min="0"
                              value={editing.total}
                              onChange={(e) =>
                                setEditing({ ...editing, total: e.target.value })
                              }
                              className="surface-card w-20 rounded-xl px-2.5 py-1.5 text-xs font-mono-num"
                              aria-label="Total classes"
                            />
                            <button
                              type="submit"
                              className="ml-auto rounded-xl bg-indigo-600 px-3 py-1.5 text-[11px] font-bold text-white"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditing(null)}
                              className="rounded-xl border border-theme px-2 py-1.5 text-[11px] font-bold text-muted-theme"
                            >
                              Cancel
                            </button>
                          </form>
                        ) : (
                          <div className="flex items-center justify-between gap-2 pt-0.5">
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  markAttendance({
                                    subjectId: sub.id,
                                    stream: row.stream,
                                    status: 'present',
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded-xl bg-emerald-500/15 px-3 py-1.5 text-xs font-extrabold text-emerald-400 transition hover:bg-emerald-500/25 active:scale-95"
                              >
                                <Check className="h-3.5 w-3.5" />
                                +1 P
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  markAttendance({
                                    subjectId: sub.id,
                                    stream: row.stream,
                                    status: 'absent',
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded-xl bg-rose-500/15 px-3 py-1.5 text-xs font-extrabold text-rose-400 transition hover:bg-rose-500/25 active:scale-95"
                              >
                                <X className="h-3.5 w-3.5" />
                                +1 A
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setEditing({
                                  subjectId: sub.id,
                                  stream: row.stream,
                                  attended: row.data.attended,
                                  total: row.data.total,
                                })
                              }
                              className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-faint-theme hover:bg-slate-500/15 hover:text-indigo-300"
                              title="Edit total counts manually"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Breakdown Table */}
      <div className="surface-card rounded-3xl overflow-hidden">
        <div className="px-4 py-3.5 border-b border-theme flex items-center justify-between">
          <h3 className="text-sm font-extrabold">Subject Breakdown (Theory vs Practical)</h3>
          <span className="text-[11px] font-bold text-amber-300">{targetPct}% Compulsory</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-theme text-[11px] uppercase tracking-wider text-faint-theme">
              <tr>
                <th className="px-4 py-2.5">Subject</th>
                <th className="px-3 py-2.5 text-right">Theory</th>
                <th className="px-3 py-2.5 text-right">Prac / Tut</th>
                <th className="px-3 py-2.5 text-right">Overall</th>
                <th className="px-4 py-2.5 text-right">75% Rule</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/40">
              {computed.map(({ sub, att }) => {
                const anyCritical =
                  (sub.hasLectures && att.theory.tier === 'critical') ||
                  (sub.hasPracticals && att.practical.tier === 'critical') ||
                  att.combined.tier === 'critical';
                const st = tierStyles(anyCritical ? 'critical' : att.combined.tier);
                return (
                  <tr key={sub.id} className="hover:bg-slate-500/5">
                    <td className="px-4 py-2.5">
                      <div className="font-bold">{sub.code}</div>
                      <div className="text-[11px] text-muted-theme truncate max-w-[160px]">{sub.name}</div>
                    </td>
                    <td className={`px-3 py-2.5 text-right font-mono-num ${tierStyles(att.theory.tier).text}`}>
                      {sub.hasLectures && att.theory.pct !== null
                        ? `${att.theory.pct.toFixed(0)}% (${att.theory.attended}/${att.theory.total})`
                        : '—'}
                    </td>
                    <td className={`px-3 py-2.5 text-right font-mono-num ${tierStyles(att.practical.tier).text}`}>
                      {sub.hasPracticals && att.practical.pct !== null
                        ? `${att.practical.pct.toFixed(0)}% (${att.practical.attended}/${att.practical.total})`
                        : '—'}
                    </td>
                    <td className={`px-3 py-2.5 text-right font-extrabold font-mono-num ${st.text}`}>
                      {att.combined.pct !== null ? `${att.combined.pct.toFixed(1)}%` : '—'}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold ${st.badge}`}>
                        {st.label}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="border-t border-theme bg-slate-500/5 font-bold">
              <tr>
                <td className="px-4 py-2.5">SEMESTER TOTAL</td>
                <td className="px-3 py-2.5 text-right font-mono-num">
                  {theoryPct !== null ? `${theoryPct.toFixed(1)}%` : '—'}
                </td>
                <td className="px-3 py-2.5 text-right font-mono-num">
                  {practPct !== null ? `${practPct.toFixed(1)}%` : '—'}
                </td>
                <td className="px-3 py-2.5 text-right font-mono-num text-cyan-300">
                  {combinedPct !== null ? `${combinedPct.toFixed(1)}%` : '—'}
                </td>
                <td className="px-4 py-2.5 text-right font-mono-num text-faint-theme">
                  {combinedAtt}/{combinedTot}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Date-wise Attendance Log Modal */}
      {historySub && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4 backdrop-blur-sm">
          <div className="surface-card w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl p-5 max-h-[85dvh] flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-indigo-400">{historySub.code}</div>
                <h3 className="text-base font-extrabold">{historySub.name} — History</h3>
              </div>
              <button
                type="button"
                onClick={() => setHistorySubId(null)}
                className="rounded-full p-2 text-muted-theme hover:bg-slate-500/15"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-2xl surface-input p-3 space-y-2.5">
              <div className="text-xs font-bold flex items-center gap-1.5 text-muted-theme">
                <Calendar className="h-3.5 w-3.5 text-cyan-400" />
                Log Entry for Any Date
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="date"
                  value={customDate}
                  onChange={(e) => setCustomDate(e.target.value)}
                  className="surface-card rounded-xl px-2.5 py-1.5 text-xs font-mono-num"
                />
                {historySub.hasLectures && historySub.hasPracticals && (
                  <select
                    value={customStream}
                    onChange={(e) => setCustomStream(e.target.value)}
                    className="surface-card rounded-xl px-2.5 py-1.5 text-xs font-bold"
                  >
                    <option value="theory">{historySub.theoryLabel || 'Theory'}</option>
                    <option value="practical">{historySub.practicalLabel || 'Practical'}</option>
                  </select>
                )}
                <div className="flex items-center gap-1.5 ml-auto">
                  <button
                    type="button"
                    onClick={() =>
                      markAttendance({
                        subjectId: historySub.id,
                        stream: customStream,
                        status: 'present',
                        date: customDate,
                      })
                    }
                    className="rounded-xl bg-emerald-500/20 px-3 py-1.5 text-xs font-bold text-emerald-300"
                  >
                    + Present
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      markAttendance({
                        subjectId: historySub.id,
                        stream: customStream,
                        status: 'absent',
                        date: customDate,
                      })
                    }
                    className="rounded-xl bg-rose-500/20 px-3 py-1.5 text-xs font-bold text-rose-300"
                  >
                    + Absent
                  </button>
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {historyLogs.length === 0 ? (
                <div className="rounded-2xl surface-input p-6 text-center text-xs text-faint-theme">
                  No date-wise logs recorded yet. Tap + Present / + Absent above to add dated logs.
                </div>
              ) : (
                historyLogs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-2xl surface-input px-3.5 py-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono-num text-xs font-bold">{log.date}</span>
                      <span className="rounded-md bg-slate-500/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-muted-theme">
                        {log.stream === 'theory'
                          ? 'Lec'
                          : historySub.practicalLabel === 'Tutorials'
                            ? 'Tut'
                            : 'Lab'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleLogStatus(log.id)}
                        className={`rounded-xl px-2.5 py-1 text-[11px] font-bold capitalize ${
                          log.status === 'present'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : log.status === 'absent'
                              ? 'bg-rose-500/20 text-rose-300'
                              : 'bg-slate-500/20 text-muted-theme'
                        }`}
                        title="Tap to cycle status"
                      >
                        {log.status}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteLog(log.id)}
                        className="rounded-lg p-1.5 text-faint-theme hover:text-rose-400"
                        aria-label="Delete log"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

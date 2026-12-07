import { useState } from 'react';
import { CalendarDays, Clock, Coffee, GraduationCap, MapPin, Users } from 'lucide-react';
import {
  DAYS_ORDER,
  SY_FACULTY_LIST,
  SY_TIMETABLE,
  TIMETABLE_META,
} from '../../data/timetableData';
import { useAppStore } from '../../store/useAppStore';
import { getTodayDayName } from '../../utils/academicMath';

function typeBadge(type) {
  switch (type) {
    case 'TH':
      return 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30';
    case 'LAB':
      return 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30';
    case 'TUT':
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
    default:
      return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
  }
}

export default function TimetableView() {
  const { settings, updateSettings } = useAppStore();
  const batch = settings.batch || 'ALL';

  const todayName = getTodayDayName();
  const defaultDay = DAYS_ORDER.includes(todayName) ? todayName : 'Mon';

  const [selectedDay, setSelectedDay] = useState(defaultDay);
  const [viewMode, setViewMode] = useState('day'); // 'day' | 'week'
  const [satWeek, setSatWeek] = useState('odd'); // 'odd' (1st & 3rd) | 'even' (2nd & 4th)

  const renderSlotCard = (slot) => {
    if (slot.type === 'BREAK') {
      return (
        <div
          key={slot.id}
          className="rounded-2xl border border-dashed border-theme px-3.5 py-2.5 flex items-center justify-between text-xs text-faint-theme"
        >
          <span className="inline-flex items-center gap-2 font-bold">
            <Coffee className="h-3.5 w-3.5 text-amber-400" />
            Lunch / Recess Break
          </span>
          <span className="font-mono-num text-[11px]">{slot.time}</span>
        </div>
      );
    }

    if (slot.type === 'BATCH') {
      const visibleBatches =
        batch === 'ALL' ? slot.batches : slot.batches.filter((b) => b.batch === batch);
      return (
        <div key={slot.id} className="rounded-2xl surface-input p-3.5 space-y-2.5">
          <div className="flex items-center justify-between text-[11px] font-mono-num text-faint-theme">
            <span className="inline-flex items-center gap-1.5 font-sans font-bold text-muted-theme">
              <Clock className="h-3.5 w-3.5 text-cyan-400" />
              {slot.time}
            </span>
            <span>{batch === 'ALL' ? 'Batch-wise Lab / Tut' : `Batch ${batch}`}</span>
          </div>
          <div className={`grid gap-2 ${visibleBatches.length > 1 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-1'}`}>
            {visibleBatches.map((b) => (
              <div
                key={b.batch}
                className="rounded-xl surface-card p-2.5 space-y-1"
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="rounded-md bg-slate-500/20 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-200">
                    {b.batch}
                  </span>
                  <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${typeBadge(b.type)}`}>
                    {b.type}
                  </span>
                </div>
                <div className="text-xs font-extrabold">{b.subject}</div>
                <div className="flex items-center justify-between text-[11px] text-muted-theme">
                  <span className="font-semibold text-indigo-300">{b.faculty}</span>
                  <span className="inline-flex items-center gap-1 font-mono-num">
                    <MapPin className="h-3 w-3 text-faint-theme" />
                    {b.room}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (slot.type === 'SAT_SPLIT') {
      const item = satWeek === 'odd' ? slot.odd : slot.even;
      return (
        <div
          key={slot.id}
          className="rounded-2xl surface-input p-3.5 flex items-center justify-between gap-3"
        >
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2">
              <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${typeBadge(item.type)}`}>
                {item.type}
              </span>
              <span className="text-[11px] font-mono-num text-faint-theme">{slot.time}</span>
            </div>
            <div className="text-sm font-extrabold">{item.subject}</div>
          </div>
          <div className="text-right shrink-0 space-y-0.5">
            <div className="text-xs font-bold text-indigo-300">{item.faculty}</div>
            <div className="text-[11px] font-mono-num text-muted-theme inline-flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              {item.room}
            </div>
          </div>
        </div>
      );
    }

    return (
      <div
        key={slot.id}
        className="rounded-2xl surface-input p-3.5 flex items-center justify-between gap-3"
      >
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${typeBadge(slot.type)}`}>
              {slot.type}
            </span>
            <span className="text-[11px] font-mono-num text-faint-theme">{slot.time}</span>
          </div>
          <div className="text-sm font-extrabold">{slot.subject}</div>
        </div>
        <div className="text-right shrink-0 space-y-0.5">
          <div className="text-xs font-bold text-indigo-300">{slot.faculty}</div>
          <div className="text-[11px] font-mono-num text-muted-theme inline-flex items-center gap-1">
            <MapPin className="h-3 w-3" />
            {slot.room}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Division Banner + Controls */}
      <div className="surface-card rounded-3xl p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-cyan-400">
              {TIMETABLE_META.college}
            </div>
            <h2 className="text-base sm:text-lg font-extrabold mt-0.5">
              {TIMETABLE_META.division} Timetable
            </h2>
            <p className="text-xs text-muted-theme">{TIMETABLE_META.term}</p>
          </div>

          {/* View Mode Toggle */}
          <div className="inline-flex rounded-xl surface-input p-1 text-xs font-bold">
            {[
              { id: 'day', label: 'Day' },
              { id: 'week', label: 'Week' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setViewMode(m.id)}
                className={`rounded-lg px-3 py-1 transition ${
                  viewMode === m.id ? 'bg-indigo-600 text-white' : 'text-muted-theme'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* Batch Filter */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] font-bold text-faint-theme mr-1">Your Batch:</span>
            {['ALL', 'D1', 'D2', 'D3'].map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => updateSettings({ batch: b })}
                className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                  batch === b
                    ? 'bg-cyan-500 text-slate-950'
                    : 'surface-input text-muted-theme hover:text-slate-200'
                }`}
              >
                {b === 'ALL' ? 'All' : b}
              </button>
            ))}
          </div>

          {(selectedDay === 'Sat' || viewMode === 'week') && (
            <div className="inline-flex rounded-xl surface-input p-1 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setSatWeek('odd')}
                className={`rounded-lg px-2.5 py-1 transition ${
                  satWeek === 'odd' ? 'bg-indigo-600 text-white' : 'text-muted-theme'
                }`}
              >
                1st &amp; 3rd Sat
              </button>
              <button
                type="button"
                onClick={() => setSatWeek('even')}
                className={`rounded-lg px-2.5 py-1 transition ${
                  satWeek === 'even' ? 'bg-indigo-600 text-white' : 'text-muted-theme'
                }`}
              >
                2nd &amp; 4th Sat
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Day or Week Schedule */}
      {viewMode === 'day' ? (
        <div className="surface-card rounded-3xl p-4 sm:p-5 space-y-3.5">
          {/* Day Tabs */}
          <div className="grid grid-cols-6 gap-1.5">
            {DAYS_ORDER.map((day) => {
              const isToday = day === todayName;
              const active = selectedDay === day;
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelectedDay(day)}
                  className={`relative rounded-2xl py-2 text-xs font-extrabold transition ${
                    active
                      ? 'bg-gradient-to-r from-indigo-600 to-cyan-600 text-white shadow'
                      : 'surface-input text-muted-theme hover:text-indigo-300'
                  }`}
                >
                  {day}
                  {isToday && (
                    <span
                      className={`block text-[9px] font-bold ${
                        active ? 'text-cyan-100' : 'text-emerald-400'
                      }`}
                    >
                      Today
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="space-y-2.5">
            {(SY_TIMETABLE[selectedDay] || []).map(renderSlotCard)}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {DAYS_ORDER.map((day) => (
            <div key={day} className="surface-card rounded-3xl p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold flex items-center gap-2">
                  <CalendarDays className="h-4 w-4 text-cyan-400" />
                  {day}
                </h3>
                {day === todayName && (
                  <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                    Today
                  </span>
                )}
              </div>
              <div className="space-y-2">
                {(SY_TIMETABLE[day] || []).map(renderSlotCard)}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Faculty List */}
      <div className="surface-card rounded-3xl overflow-hidden">
        <div className="px-4 py-3.5 border-b border-theme flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold flex items-center gap-2">
              <GraduationCap className="h-4 w-4 text-indigo-400" />
              SY Faculty List (COMP - D)
            </h3>
            <p className="text-[11px] text-faint-theme">{TIMETABLE_META.facultyHeading}</p>
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-muted-theme">
            <Users className="h-3.5 w-3.5 text-cyan-400" />
            7 Courses
          </span>
        </div>

        {/* Mobile Card View */}
        <div className="md:hidden divide-y divide-slate-800/40">
          {SY_FACULTY_LIST.map((f) => (
            <div key={f.sn} className="p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-lg bg-indigo-500/15 px-2 py-0.5 text-[11px] font-extrabold text-indigo-300 font-mono-num">
                  {f.code} · {f.short}
                </span>
                <span className="text-[11px] font-mono-num text-faint-theme">#{f.sn}</span>
              </div>
              <div className="text-xs font-extrabold">{f.courseName}</div>
              <div className="grid grid-cols-1 gap-1 text-[11px] text-muted-theme pt-0.5">
                <div>
                  <span className="font-bold text-slate-300">Theory: </span>
                  {f.th}
                </div>
                {(f.d1 || f.d2 || f.d3) && (
                  <div className="grid grid-cols-1 gap-1 pt-0.5">
                    {(batch === 'ALL' || batch === 'D1') && f.d1 && (
                      <div>
                        <span className="font-bold text-cyan-300">PR D1: </span>
                        {f.d1}
                      </div>
                    )}
                    {(batch === 'ALL' || batch === 'D2') && f.d2 && (
                      <div>
                        <span className="font-bold text-cyan-300">PR D2: </span>
                        {f.d2}
                      </div>
                    )}
                    {(batch === 'ALL' || batch === 'D3') && f.d3 && (
                      <div>
                        <span className="font-bold text-cyan-300">PR D3: </span>
                        {f.d3}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-theme text-[11px] uppercase tracking-wider text-faint-theme">
              <tr>
                <th className="px-4 py-2.5">SN</th>
                <th className="px-3 py-2.5">Course</th>
                <th className="px-3 py-2.5">Theory (TH)</th>
                <th className={`px-3 py-2.5 ${batch === 'D1' ? 'text-cyan-300' : ''}`}>PR D1</th>
                <th className={`px-3 py-2.5 ${batch === 'D2' ? 'text-cyan-300' : ''}`}>PR D2</th>
                <th className={`px-4 py-2.5 ${batch === 'D3' ? 'text-cyan-300' : ''}`}>PR D3</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/40">
              {SY_FACULTY_LIST.map((f) => (
                <tr key={f.sn} className="hover:bg-slate-500/5 align-top">
                  <td className="px-4 py-3 font-mono-num text-faint-theme">{f.sn}</td>
                  <td className="px-3 py-3">
                    <div className="font-extrabold">{f.courseName}</div>
                    <div className="text-[11px] font-mono-num text-indigo-300">
                      {f.code} ({f.short})
                    </div>
                  </td>
                  <td className="px-3 py-3 text-muted-theme">{f.th}</td>
                  <td className={`px-3 py-3 ${batch === 'D1' ? 'text-cyan-300 font-semibold' : 'text-muted-theme'}`}>
                    {f.d1 || '—'}
                  </td>
                  <td className={`px-3 py-3 ${batch === 'D2' ? 'text-cyan-300 font-semibold' : 'text-muted-theme'}`}>
                    {f.d2 || '—'}
                  </td>
                  <td className={`px-4 py-3 ${batch === 'D3' ? 'text-cyan-300 font-semibold' : 'text-muted-theme'}`}>
                    {f.d3 || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

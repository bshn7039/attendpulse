export function getTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayDayName() {
  return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date().getDay()];
}

export function calcAttendanceTier(attended, total, targetPct = 75) {
  if (total <= 0) {
    return {
      pct: null,
      tier: 'neutral',
    };
  }

  const pct = (attended / total) * 100;
  const safeThreshold = Math.min(95, targetPct + 10);

  if (pct >= safeThreshold) {
    return { pct, tier: 'safe' };
  }
  if (pct >= targetPct) {
    return { pct, tier: 'warning' };
  }
  return { pct, tier: 'critical' };
}

export function getSubjectAttendance(subject, logs = [], defaultTargetPct = 75) {
  const targetPct = Number(subject.targetPct ?? defaultTargetPct) || 75;
  const subLogs = logs.filter((l) => l.subjectId === subject.id);

  let theoryAttended = Number(subject.initialTheory?.attended || 0);
  let theoryTotal = Number(subject.initialTheory?.total || 0);
  let practicalAttended = Number(subject.initialPractical?.attended || 0);
  let practicalTotal = Number(subject.initialPractical?.total || 0);

  for (const log of subLogs) {
    if (log.status === 'cancelled') continue;
    if (log.stream === 'theory') {
      theoryTotal += 1;
      if (log.status === 'present') theoryAttended += 1;
    } else if (log.stream === 'practical') {
      practicalTotal += 1;
      if (log.status === 'present') practicalAttended += 1;
    }
  }

  const combinedAttended =
    (subject.hasLectures ? theoryAttended : 0) + (subject.hasPracticals ? practicalAttended : 0);
  const combinedTotal =
    (subject.hasLectures ? theoryTotal : 0) + (subject.hasPracticals ? practicalTotal : 0);

  return {
    targetPct,
    theory: {
      attended: theoryAttended,
      total: theoryTotal,
      ...calcAttendanceTier(theoryAttended, theoryTotal, targetPct),
    },
    practical: {
      attended: practicalAttended,
      total: practicalTotal,
      ...calcAttendanceTier(practicalAttended, practicalTotal, targetPct),
    },
    combined: {
      attended: combinedAttended,
      total: combinedTotal,
      ...calcAttendanceTier(combinedAttended, combinedTotal, targetPct),
    },
    logsCount: subLogs.length,
  };
}

export function computePresentStreak(logs = []) {
  if (!logs.length) return 0;
  const byDate = new Map();
  for (const l of logs) {
    if (l.status === 'cancelled') continue;
    const prev = byDate.get(l.date) || { present: 0, total: 0 };
    prev.total += 1;
    if (l.status === 'present') prev.present += 1;
    byDate.set(l.date, prev);
  }
  const dates = Array.from(byDate.keys()).sort((a, b) => b.localeCompare(a));
  let streak = 0;
  for (const d of dates) {
    const stat = byDate.get(d);
    if (stat.present > 0 && stat.present === stat.total) {
      streak += 1;
    } else if (stat.total > 0) {
      break;
    }
  }
  return streak;
}

export function createInitialSemesters() {
  return [
    {
      id: 'sem-3',
      number: 3,
      name: 'Sem 3',
      label: 'Semester 3',
      status: 'ended',
      targetAttendancePct: 75,
    },
    {
      id: 'sem-4',
      number: 4,
      name: 'Sem 4',
      label: 'Semester 4',
      status: 'active',
      targetAttendancePct: 75,
    },
    {
      id: 'sem-5',
      number: 5,
      name: 'Sem 5',
      label: 'Semester 5',
      status: 'locked',
      targetAttendancePct: 75,
    },
    {
      id: 'sem-6',
      number: 6,
      name: 'Sem 6',
      label: 'Semester 6',
      status: 'locked',
      targetAttendancePct: 75,
    },
    {
      id: 'sem-7',
      number: 7,
      name: 'Sem 7',
      label: 'Semester 7',
      status: 'locked',
      targetAttendancePct: 75,
    },
    {
      id: 'sem-8',
      number: 8,
      name: 'Sem 8',
      label: 'Semester 8',
      status: 'locked',
      targetAttendancePct: 75,
    },
  ];
}

export const HARDCODED_SEM4_SUBJECTS = [
  {
    id: 'sem4-math202c',
    semesterId: 'sem-4',
    code: 'MATH 202C',
    name: 'Mathematics for Computer Engineering II',
    category: 'ESC',
    scheme: '3L · 1T',
    hasLectures: true,
    hasPracticals: true,
    theoryLabel: 'Theory Lectures',
    practicalLabel: 'Tutorials',
    targetPct: 75,
    initialTheory: { attended: 0, total: 0 },
    initialPractical: { attended: 0, total: 0 },
  },
  {
    id: 'sem4-ce206',
    semesterId: 'sem-4',
    code: 'CE 206',
    name: 'Design and Analysis of Algorithms',
    category: 'PCC',
    scheme: '3L · 2P',
    hasLectures: true,
    hasPracticals: true,
    theoryLabel: 'Theory Lectures',
    practicalLabel: 'Practicals',
    targetPct: 75,
    initialTheory: { attended: 0, total: 0 },
    initialPractical: { attended: 0, total: 0 },
  },
  {
    id: 'sem4-ce207',
    semesterId: 'sem-4',
    code: 'CE 207',
    name: 'Operating Systems',
    category: 'PCC',
    scheme: '3L · 2P',
    hasLectures: true,
    hasPracticals: true,
    theoryLabel: 'Theory Lectures',
    practicalLabel: 'Practicals',
    targetPct: 75,
    initialTheory: { attended: 0, total: 0 },
    initialPractical: { attended: 0, total: 0 },
  },
  {
    id: 'sem4-ce208',
    semesterId: 'sem-4',
    code: 'CE 208',
    name: 'Computer Graphics and Virtual Reality',
    category: 'PCC',
    scheme: '3L',
    hasLectures: true,
    hasPracticals: false,
    theoryLabel: 'Theory Lectures',
    practicalLabel: 'Practicals',
    targetPct: 75,
    initialTheory: { attended: 0, total: 0 },
    initialPractical: { attended: 0, total: 0 },
  },
  {
    id: 'sem4-engg201',
    semesterId: 'sem-4',
    code: 'ENGG 201',
    name: 'Entrepreneurship',
    category: 'HSSM',
    scheme: '2L',
    hasLectures: true,
    hasPracticals: false,
    theoryLabel: 'Theory Lectures',
    practicalLabel: 'Practicals',
    targetPct: 75,
    initialTheory: { attended: 0, total: 0 },
    initialPractical: { attended: 0, total: 0 },
  },
  {
    id: 'sem4-ce209',
    semesterId: 'sem-4',
    code: 'CE 209',
    name: 'Web Programming',
    category: 'VSEC',
    scheme: '2+2 Lab/Lec',
    hasLectures: true,
    hasPracticals: true,
    theoryLabel: 'Theory Lectures',
    practicalLabel: 'Practicals',
    targetPct: 75,
    initialTheory: { attended: 0, total: 0 },
    initialPractical: { attended: 0, total: 0 },
  },
  {
    id: 'sem4-mgmt290',
    semesterId: 'sem-4',
    code: 'MGMT 290',
    name: 'Personal Finance Management',
    category: 'HSSM',
    scheme: '2L',
    hasLectures: true,
    hasPracticals: false,
    theoryLabel: 'Theory Lectures',
    practicalLabel: 'Practicals',
    targetPct: 75,
    initialTheory: { attended: 0, total: 0 },
    initialPractical: { attended: 0, total: 0 },
  },
];

export function mergeHardcodedSem4Subjects(existingSubjects = []) {
  const byId = new Map(existingSubjects.map((s) => [s.id, s]));
  const nonSem4 = existingSubjects.filter((s) => s.semesterId !== 'sem-4');
  const sem4 = HARDCODED_SEM4_SUBJECTS.map((hc) => {
    const prev = byId.get(hc.id);
    if (!prev) return { ...hc };
    return {
      ...hc,
      initialTheory: prev.initialTheory || hc.initialTheory,
      initialPractical: prev.initialPractical || hc.initialPractical,
      targetPct: prev.targetPct ?? hc.targetPct,
    };
  });
  return [...sem4, ...nonSem4];
}

export function createInitialAppState() {
  return {
    activeSemesterId: 'sem-4',
    semesters: createInitialSemesters(),
    subjects: mergeHardcodedSem4Subjects([]),
    logs: [],
    timetable: [],
    settings: {
      defaultTargetPct: 75,
      batch: 'ALL',
    },
    updatedAtMs: Date.now(),
  };
}

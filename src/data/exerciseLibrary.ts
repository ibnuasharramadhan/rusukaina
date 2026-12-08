// Daftar gerakan yang bisa dipilih saat mencatat gym. Nama sama dengan yang sudah dipakai di catatan
// supaya riwayat beban tersambung. Gerakan yang punya animasi dicocokkan lewat matchMove().

export type MuscleGroup = 'Kaki' | 'Dada' | 'Punggung' | 'Bahu' | 'Lengan' | 'Core' | 'Kardio'

export interface LibraryExercise {
  name: string
  group: MuscleGroup
  /** Gerakan tahan (plank, wall sit): dicatat dalam detik, bukan repetisi. */
  timed?: boolean
}

const L = (group: MuscleGroup, names: string[], timed?: string[]): LibraryExercise[] =>
  names.map((name) => ({ name, group, ...(timed?.includes(name) ? { timed: true } : {}) }))

export const EXERCISE_LIBRARY: LibraryExercise[] = [
  ...L('Kaki', ['Leg press', 'Leg extension', 'Lying leg curl', 'Seated leg curl', 'Goblet squat', 'Back squat (barbel)', 'Romanian deadlift', 'Split squat / reverse lunge', 'Walking lunge', 'Step-up', 'Hip thrust / glute bridge', 'Hip abduction', 'Hip adduction', 'Calf raise', 'Seated calf raise', 'Wall sit'], ['Wall sit']),
  ...L('Dada', ['Chest press', 'Bench press (barbel)', 'Incline dumbbell press', 'Dumbbell press', 'Pectoral fly', 'Cable crossover', 'Push-up', 'Dips']),
  ...L('Punggung', ['Lat pulldown', 'Seated row', 'Bent-over row (barbel)', 'Dumbbell row', 'T-bar row', 'Pull-up / assisted pull-up', 'Face pull', 'Back extension', 'Deadlift (barbel)', 'Shoulder shrug']),
  ...L('Bahu', ['Shoulder press', 'Dumbbell shoulder press', 'Arnold press', 'Lateral raise', 'Front raise', 'Rear delt fly', 'Upright row']),
  ...L('Lengan', ['Bicep curl (dumbel)', 'Barbell curl', 'Hammer curl', 'Preacher curl', 'Cable curl', 'Triceps kickback', 'Cable pushdown', 'Overhead triceps extension', 'Skull crusher']),
  ...L('Core', ['Plank', 'Side plank', 'Dead bug', 'Crunch', 'Leg raise', 'Russian twist', 'Bird dog', 'Pallof press', 'Ab wheel'], ['Plank', 'Side plank']),
  ...L('Kardio', ['Jalan treadmill', 'Sepeda statis', 'Rowing machine', 'Elliptical'], ['Jalan treadmill', 'Sepeda statis', 'Rowing machine', 'Elliptical']),
]

export const GROUPS: MuscleGroup[] = ['Kaki', 'Dada', 'Punggung', 'Bahu', 'Lengan', 'Core', 'Kardio']

/** Gerakan tahan/durasi: dari daftar, atau dari namanya. */
export function isTimed(name: string): boolean {
  const hit = EXERCISE_LIBRARY.find((e) => e.name.toLowerCase() === name.toLowerCase())
  return hit ? !!hit.timed : /plank|wall sit|hold|tahan/i.test(name)
}

/** Cari gerakan dari daftar + nama yang pernah dicatat; yang pernah dicatat di atas. */
export function searchExercises(query: string, used: string[] = []): LibraryExercise[] {
  const q = query.trim().toLowerCase()
  const lib = new Map(EXERCISE_LIBRARY.map((e) => [e.name.toLowerCase(), e]))
  const extra = used.filter((n) => !lib.has(n.toLowerCase())).map((name): LibraryExercise => ({ name, group: 'Lengan' }))
  const all = [...EXERCISE_LIBRARY, ...extra]
  const usedSet = new Set(used.map((n) => n.toLowerCase()))
  return all
    .filter((e) => !q || e.name.toLowerCase().includes(q) || e.group.toLowerCase().includes(q))
    .sort((a, b) => Number(usedSet.has(b.name.toLowerCase())) - Number(usedSet.has(a.name.toLowerCase())))
}

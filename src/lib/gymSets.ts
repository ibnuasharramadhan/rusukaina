import type { GymLog, GymSet, SetEntry } from './types'

/** Set dari catatan (baru: `sets`; lama: weightKg × setsDone tanpa repetisi). */
export function setsOf(e: GymSet): SetEntry[] {
  if (e.sets?.length) return e.sets
  return Array.from({ length: e.setsDone }, () => ({ kg: e.weightKg, done: true }))
}

/** Ringkasan untuk disimpan: jumlah set selesai dan beban terberat dari set yang selesai. */
export function summarize(exercise: string, sets: SetEntry[], easy?: boolean): GymSet {
  const done = sets.filter((s) => s.done)
  const kgs = done.map((s) => s.kg).filter((k): k is number => k != null)
  return { exercise, sets, setsDone: done.length, weightKg: kgs.length ? Math.max(...kgs) : undefined, ...(easy ? { easy } : {}) }
}

/** Catatan terakhir sebuah gerakan sebelum tanggal tertentu (dari sesi gym mana pun). */
export function lastFor(gym: GymLog[], exercise: string, before: string): { date: string; sets: SetEntry[]; easy?: boolean }[] {
  const key = exercise.toLowerCase()
  return gym
    .filter((g) => g.date < before)
    .sort((a, b) => b.date.localeCompare(a.date))
    .flatMap((g) => {
      const e = g.exercises.find((x) => x.exercise.toLowerCase() === key && x.setsDone > 0)
      return e ? [{ date: g.date, sets: setsOf(e).filter((s) => s.done), easy: e.easy }] : []
    })
}

const kg = (n?: number) => (n == null ? '' : String(n).replace('.', ','))

/** "30 kg × 10, 10, 8" atau "20 kg × 10 · 25 kg × 8"; detik untuk gerakan tahan. */
export function formatSets(sets: SetEntry[]): string {
  if (!sets.length) return ''
  const groups: { kg?: number; vals: string[] }[] = []
  for (const s of sets) {
    const v = s.sec != null ? `${s.sec}"` : s.reps != null ? String(s.reps) : '?'
    const last = groups.at(-1)
    if (last && last.kg === s.kg) last.vals.push(v)
    else groups.push({ kg: s.kg, vals: [v] })
  }
  if (groups.every((g) => g.vals.every((v) => v === '?'))) {
    const n = sets.length
    return groups.map((g) => `${g.kg != null ? `${kg(g.kg)} kg` : 'tanpa beban'}`).join(' · ') + ` · ${n} set`
  }
  return groups.map((g) => `${g.kg != null ? `${kg(g.kg)} kg × ` : ''}${g.vals.join(', ')}`).join(' · ')
}

/** Set awal untuk sesi baru: salin beban & repetisi sesi terakhir (belum dicentang). */
export function startingSets(prev: SetEntry[] | undefined, count: number, timed: boolean): SetEntry[] {
  // Catatan lama tanpa repetisi: isi 10 (atau 30 detik) sebagai titik awal yang bisa diubah.
  if (prev?.length) return prev.map((s) => (timed ? { kg: s.kg, sec: s.sec ?? 30, done: false } : { kg: s.kg, reps: s.reps ?? 10, done: false }))
  return Array.from({ length: count }, () => (timed ? { sec: 30, done: false } : { reps: 10, done: false }))
}

/** Volume satu sesi gym (kg × repetisi dari set yang selesai; set lama tanpa repetisi dihitung 10). */
export function gymVolume(g: GymLog): number {
  return Math.round(g.exercises.reduce((a, e) => a + setsOf(e).filter((x) => x.done && x.kg != null && x.sec == null).reduce((b, x) => b + x.kg! * (x.reps ?? 10), 0), 0))
}

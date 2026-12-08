// Generator rencana untuk pengguna baru, dengan aturan yang sama seperti
// rencana coach untuk Ibnu: semua lari easy (HR ≤ batas easy), maks 3 lari
// per minggu, tidak lari 2 hari berturut-turut, long run naik ±10%/minggu,
// deload tiap minggu ke-4, taper sebelum race.

import { addDays, fromISO, mondayOf, type ISODate } from '../lib/date'
import type { PlannedSession, PlanInput, SessionKind, TrainingFocus } from '../lib/types'
import type { Plan, WeekSpec } from './plan'

/** Long run terpanjang yang dituju per jarak race (menit, pace easy). */
export function peakLongMin(raceKm: number): number {
  if (raceKm <= 5) return 45
  if (raceKm <= 7) return 65
  if (raceKm <= 10) return 75
  if (raceKm <= 21.1) return 120
  return 150
}

const round5 = (n: number) => Math.round(n / 5) * 5
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

/** Long run terpanjang untuk goal 'base': cukup untuk lari tanpa henti sejauh target (pace easy). */
export function baseLongMin(km: number): number {
  return km <= 5 ? 40 : km <= 10 ? 70 : 90
}

const adjacent = (a: number, b: number) => (a - b + 7) % 7 === 1 || (b - a + 7) % 7 === 1

/**
 * Hari lari dan gym per hari-dalam-minggu (0 = Minggu ... 6 = Sabtu). Long run selalu terakhir di `runs`.
 * Hari yang diblok (mis. lembur) dilewati; lari tidak pernah di 2 hari berurutan.
 */
export function weekLayout(input: Pick<PlanInput, 'runsPerWeek' | 'longDay' | 'gymPerWeek' | 'blockedDays'>): { runs: number[]; gym: number[] } {
  const blocked = new Set(input.blockedDays ?? [])
  const long = input.longDay
  const prefs = input.runsPerWeek === 3 ? [2, 4, 3, 1, 5, 0, 6] : [3, 2, 4, 1, 5, 0, 6]
  const others: number[] = []
  for (const d of prefs) {
    if (others.length >= input.runsPerWeek - 1) break
    if (d === long || blocked.has(d) || adjacent(d, long) || others.some((o) => adjacent(o, d))) continue
    others.push(d)
  }
  const runs = [...others.sort((a, b) => a - b), long]
  // Gym di hari kosong, urutan pilihan Senin, Kamis, Rabu, Jumat, Selasa, lalu akhir pekan.
  const gym = [1, 4, 3, 5, 2, 0, 6].filter((d) => !runs.includes(d) && !blocked.has(d)).slice(0, input.gymPerWeek)
  return { runs, gym }
}

export function focusOfInput(input: Pick<PlanInput, 'focus' | 'gymPerWeek'>): TrainingFocus {
  return input.focus ?? (input.gymPerWeek ? 'both' : 'run')
}

/** Hari gym untuk rencana khusus gym: sebisa mungkin tidak berurutan, hari sibuk dilewati. */
export function gymDays(perWeek: number, blockedDays: number[] = []): number[] {
  const blocked = new Set(blockedDays)
  const ideal: Record<number, number[]> = { 1: [3], 2: [1, 4], 3: [1, 3, 5], 4: [1, 2, 4, 5] }
  const want = ideal[perWeek] ?? ideal[3]
  const free = [1, 2, 3, 4, 5, 6, 0].filter((d) => !blocked.has(d))
  const n = Math.min(perWeek, free.length)
  let best: number[] = []
  let bestScore = Infinity
  const pick = (from: number, cur: number[]) => {
    if (cur.length === n) {
      const adj = cur.filter((x) => cur.some((y) => adjacent(x, y))).length
      // Berurutan paling dihindari; lalu sedekat mungkin dengan pola ideal; lalu hari kerja dulu.
      const score = adj * 100 + cur.filter((d) => !want.includes(d)).length * 10 + cur.filter((d) => d === 0 || d === 6).length
      if (score < bestScore) { bestScore = score; best = [...cur] }
      return
    }
    for (let i = from; i < free.length; i++) pick(i + 1, [...cur, free[i]])
  }
  pick(0, [])
  return best
}

export function generatePlan(input: PlanInput): Plan {
  if (focusOfInput(input) === 'gym') return generateGym(input)
  return input.goal === 'base' || !input.raceDate ? generateBase(input) : generateRace(input as PlanInput & { raceDate: ISODate })
}

/** Bangun stamina tanpa race: naik bertahap sampai bisa lari tanpa henti sejauh target, minggu terakhir = tes. */
function generateBase(input: PlanInput): Plan {
  const { start } = input
  const layout = weekLayout(input)
  const firstMonday = mondayOf(start)
  const n = Math.min(16, Math.max(6, input.weeks ?? 12))
  const peak = baseLongMin(input.raceKm)
  const target = `${String(input.raceKm).replace('.', ',')}K`
  const longs: number[] = []
  let base = clamp(round5(input.currentMin), 15, peak)
  for (let no = 1; no <= n; no++) {
    const deload = no % 4 === 0 && no < n
    if (deload) longs.push(round5(base * 0.8))
    else {
      if (no > 1) base = Math.min(peak, base + Math.max(5, round5(base * 0.1)))
      longs.push(base)
    }
  }
  const weeks: WeekSpec[] = []
  const schedule: PlannedSession[] = []
  for (let no = 1; no <= n; no++) {
    const monday = addDays(firstMonday, (no - 1) * 7)
    const wStart = no === 1 ? start : monday
    const wEnd = addDays(monday, 6)
    const deload = no % 4 === 0 && no < n
    const longMin = longs[no - 1]
    const midMin = clamp(round5(longMin * 0.6), 15, 40)
    const strides = !deload && no > n / 2 && no < n ? 4 : undefined
    const last = no === n
    const runWalk = input.currentMin < 15 && longMin <= 25
    weeks.push({
      no, start: wStart, end: wEnd, deload, strides,
      note: last ? `Minggu tes: coba ${target} tanpa henti di pace easy.` : deload ? 'Deload: lebih ringan supaya tubuh menyerap latihan.' : no === 1 ? 'Minggu adaptasi: biasakan lari pelan dengan HR terjaga.' : runWalk ? "Lari-jalan: lari 2' jalan 1', ulangi sampai waktunya habis." : undefined,
      longRun: last ? `Tes ${target} tanpa henti` : `Easy ${longMin}'`, midweek: `${midMin}'${strides ? ` + ${strides}x strides` : ''}`,
      longMin, midMin,
    })
    for (let d = wStart; d <= wEnd; d = addDays(d, 1)) {
      const s = day(d, { longMin, midMin, strides, deload, taper: false, runWalk }, layout, no, input.blockedDays)
      schedule.push(last && s.kind === 'long'
        ? { date: d, kind: 'long', title: `Tes ${target} tanpa henti`, km: input.raceKm, detail: 'Pace easy, HR di batas easy. Boleh jalan sebentar kalau HR melonjak; catat waktunya sebagai patokan.' }
        : s)
    }
  }
  return {
    id: 'generated', name: `Bangun stamina ${target}`, start, end: schedule[schedule.length - 1].date, weeks, schedule,
    priorityNote: 'Kalau minggu sibuk: prioritas 1 = long run, 2 = gym, 3 = sisanya. Minggu dengan cuma 2–3 sesi tetap minggu yang bagus.',
    raceTips: [],
  }
}

/** Rencana khusus gym: A/B bergantian, belajar teknik dulu, beban naik bertahap, deload tiap minggu ke-4. */
function generateGym(input: PlanInput): Plan {
  const { start } = input
  const per = Math.min(4, Math.max(2, input.gymPerWeek || 3))
  const days = gymDays(per, input.blockedDays)
  const blocked = new Set(input.blockedDays ?? [])
  const walkDay = [6, 0, 3].find((d) => !days.includes(d) && !blocked.has(d))
  const firstMonday = mondayOf(start)
  const n = Math.min(16, Math.max(6, input.weeks ?? 12))
  const weeks: WeekSpec[] = []
  const schedule: PlannedSession[] = []
  let ab = 0
  for (let no = 1; no <= n; no++) {
    const monday = addDays(firstMonday, (no - 1) * 7)
    const wStart = no === 1 ? start : monday
    const wEnd = addDays(monday, 6)
    const deload = no % 4 === 0 && no < n
    const learn = no <= 2
    const sets = learn || deload ? 2 : 3
    const detail = learn
      ? `Belajar teknik: ${sets} set x 12, beban ringan (masih bisa 3–4 repetisi lagi). Lihat "Cara gerak" tiap gerakan.`
      : deload
        ? 'Deload: 2 set, beban −20%. Tubuh menyerap latihan, minggu depan naik lagi.'
        : `${sets} set x 8–12. Kalau semua set dapat 12 repetisi bersih, naikkan beban sedikit (2,5–5%) sesi berikutnya.`
    const labels: string[] = []
    for (let d = wStart; d <= wEnd; d = addDays(d, 1)) {
      const dow = fromISO(d).getDay()
      if (days.includes(dow)) {
        const kind: SessionKind = ab++ % 2 === 0 ? 'gymA' : 'gymB'
        labels.push(kind === 'gymA' ? 'A' : 'B')
        schedule.push({ date: d, kind, title: `Gym ${kind === 'gymA' ? 'A' : 'B'} (full body)${deload ? ' ringan' : ''}`, minutes: learn ? 35 : 45, detail })
      } else if (blocked.has(dow)) {
        schedule.push({ date: d, kind: 'rest', title: 'Libur (hari sibuk)', detail: 'Hari yang kamu tandai tidak bisa latihan.' })
      } else if (dow === walkDay) {
        schedule.push({ date: d, kind: 'walk', title: "Jalan santai 30' (opsional)", minutes: 30, detail: 'Bagus untuk jantung dan pemulihan otot.' })
      } else {
        schedule.push({ date: d, kind: 'rest', title: 'Istirahat', detail: 'Otot tumbuh saat istirahat. Tidur cukup dan makan protein.' })
      }
    }
    weeks.push({
      no, start: wStart, end: wEnd, deload,
      longRun: `Gym ${labels.length}x: ${labels.join(', ')}`, midweek: `${sets} set`,
      note: no === 1 ? 'Minggu pertama: fokus teknik dan kebiasaan, bukan beban berat.' : deload ? 'Deload: lebih ringan supaya tubuh menyerap latihan.' : no === n ? 'Minggu terakhir: bandingkan beban dengan minggu 3, lalu susun rencana berikutnya.' : undefined,
    })
  }
  return {
    id: 'generated', name: `Kuat & bugar (gym ${per}x/minggu)`, start, end: schedule[schedule.length - 1].date, weeks, schedule,
    priorityNote: 'Kalau minggu sibuk: 2 sesi gym (A dan B) sudah cukup untuk menjaga kemajuan.',
    raceTips: [],
  }
}

function generateRace(input: PlanInput & { raceDate: ISODate }): Plan {
  const { start, raceDate, raceKm } = input
  const raceName = input.raceName || `Lari ${String(raceKm).replace('.', ',')}K`
  const layout = weekLayout(input)
  const firstMonday = mondayOf(start)
  const raceMonday = mondayOf(raceDate)
  const n = Math.round((fromISO(raceMonday).getTime() - fromISO(firstMonday).getTime()) / (7 * 86_400_000)) + 1
  const peak = peakLongMin(raceKm)
  const taperWeek = n >= 6 ? n - 1 : 0 // nomor minggu taper (1-based), 0 = tidak ada

  // Long run per minggu: naik maks ±10% (min 5'), tiap minggu ke-4 deload.
  const longs: number[] = []
  let base = clamp(round5(input.currentMin), 15, peak)
  for (let no = 1; no <= n; no++) {
    const deload = no % 4 === 0 && no < taperWeek
    if (no === n) longs.push(0)
    else if (no === taperWeek) longs.push(Math.max(15, round5(base * 0.75)))
    else if (deload) longs.push(round5(base * 0.8))
    else {
      if (no > 1) base = Math.min(peak, base + Math.max(5, round5(base * 0.1)))
      longs.push(base)
    }
  }

  const weeks: WeekSpec[] = []
  const schedule: PlannedSession[] = []
  for (let no = 1; no <= n; no++) {
    const monday = addDays(firstMonday, (no - 1) * 7)
    const wStart = no === 1 ? start : monday
    const wEnd = no === n ? raceDate : addDays(monday, 6)
    const isRace = no === n
    const deload = no % 4 === 0 && no < taperWeek
    const taper = no === taperWeek
    const longMin = longs[no - 1]
    const midMin = clamp(round5(longMin * 0.6), 20, 40)
    const strides = !deload && !taper && !isRace && raceKm <= 10 && no > n / 2 ? 4 : undefined
    const note = isRace ? 'Minggu race: simpan tenaga.'
      : taper ? 'Taper: volume turun, jaga rasa segar.'
      : deload ? 'Deload: lebih ringan supaya tubuh menyerap latihan.'
      : no === 1 ? 'Minggu adaptasi: biasakan lari pelan dengan HR terjaga.'
      : undefined
    weeks.push({
      no, start: wStart, end: wEnd, deload, note, strides,
      longRun: isRace ? `RACE ${raceName}` : `Easy ${longMin}'`,
      midweek: isRace ? "Easy 20' + 3 strides" : `${midMin}'${strides ? ` + ${strides}x strides` : ''}`,
      longMin: isRace ? undefined : longMin, midMin: isRace ? undefined : midMin,
    })
    for (let d = wStart; d <= wEnd; d = addDays(d, 1)) {
      schedule.push(isRace ? raceDay(d, { ...input, raceName }, layout) : day(d, { longMin, midMin, strides, deload, taper, runWalk: input.currentMin < 15 && longMin <= 25 }, layout, no, input.blockedDays))
    }
  }

  return {
    id: 'generated',
    name: `Menuju ${raceName}`,
    race: { name: raceName, date: raceDate, km: raceKm },
    start,
    end: raceDate,
    weeks,
    schedule,
    priorityNote: 'Kalau minggu sibuk: prioritas 1 = long run, 2 = gym, 3 = sisanya. Minggu dengan cuma 2–3 sesi tetap minggu yang bagus.',
    raceTips: [
      'Km awal: lebih lambat dari yang terasa perlu, HR masih di batas easy.',
      'Tengah: stabil sedikit di atas batas easy, jalan di tanjakan kalau HR melonjak.',
      'Akhir: kalau masih enak boleh sedikit menaikkan tempo. Jauhi zona 5.',
      'Sukses = finish dengan HR terkontrol dan merasa "masih bisa tambah 1 km".',
    ],
  }
}

function day(
  date: ISODate,
  w: { longMin: number; midMin: number; strides?: number; deload: boolean; taper: boolean; runWalk?: boolean },
  layout: { runs: number[]; gym: number[] },
  weekNo: number,
  blockedDays: number[] = [],
): PlannedSession {
  const dow = fromISO(date).getDay()
  const rw = w.runWalk ? " (lari 2' / jalan 1')" : ''
  const light = w.deload ? ' Minggu deload: lebih ringan dari biasanya.' : w.taper ? ' Taper: ringan, jangan menambah beban.' : ''
  const longDay = layout.runs[layout.runs.length - 1]
  if (dow === longDay) {
    return { date, kind: 'long', title: w.runWalk ? `Lari-jalan ${w.longMin}'${rw}` : `Long run easy ${w.longMin}'`, minutes: w.longMin, detail: 'Lari utama minggu ini. HR di batas easy; kalau lewat, jalan dulu.' }
  }
  if (layout.runs.includes(dow)) {
    return {
      date, kind: 'easy', title: w.runWalk ? `Lari-jalan ${w.midMin}'${rw}` : `Lari easy ${w.midMin}'${w.strides ? ` + ${w.strides}x strides` : ''}`, minutes: w.midMin, strides: w.runWalk ? undefined : w.strides,
      detail: 'HR di batas easy. Kalau capek, ganti jalan kaki.',
    }
  }
  const gi = layout.gym.indexOf(dow)
  if (gi >= 0) {
    // Gym A/B bergantian; kalau cuma 1x seminggu, ganti tiap minggu.
    const kind: SessionKind = (layout.gym.length === 1 ? weekNo % 2 === 1 : gi === 0) ? 'gymA' : 'gymB'
    return { date, kind, title: `Gym ${kind === 'gymA' ? 'A' : 'B'} (full body)`, minutes: 40, detail: `35–40'.${light}` }
  }
  if (blockedDays.includes(dow)) return { date, kind: 'rest', title: 'Libur (hari sibuk)', detail: 'Hari yang kamu tandai tidak bisa latihan.' }
  // Hari sebelum long run libur total; hari kosong lain boleh jalan kaki.
  if (dow === (longDay + 6) % 7) return { date, kind: 'rest', title: 'Libur' }
  return { date, kind: 'walk', title: "Libur / jalan kaki 20–30'", minutes: 25 }
}

function raceDay(date: ISODate, input: PlanInput & { raceDate: ISODate; raceName: string }, layout: { runs: number[]; gym: number[] }): PlannedSession {
  const before = Math.round((fromISO(input.raceDate).getTime() - fromISO(date).getTime()) / 86_400_000)
  if (before === 0) return { date, kind: 'race', title: `RACE: ${input.raceName}`, km: input.raceKm, detail: 'Mulai pelan, HR di batas easy di km awal.' }
  if (before <= 2) return { date, kind: 'walk', title: 'Libur / jalan santai', detail: 'Simpan tenaga untuk hari race.' }
  if (before === 3) return { date, kind: 'easy', title: "Lari easy 20' + 3 strides", minutes: 20, strides: 3 }
  const dow = fromISO(date).getDay()
  if (layout.gym[0] === dow) return { date, kind: 'gymA', title: 'Gym A ringan (opsional)', detail: 'Minggu race: ringan saja, jangan menambah beban.' }
  return { date, kind: 'rest', title: 'Libur' }
}

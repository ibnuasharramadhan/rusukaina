// Preset: rencana Ibnu 7 Des 2026 – 7 Mar 2027 (pasca UI Ultra → base 5K), disalin dari
// latihan/rencana-des-2026-mar-2027.md. Pola: Sen/Rab/Jum lari (Jum = lari utama), Sel Gym A, Kam Gym B,
// Sab jalan santai, Min istirahat.

import { addDays, fromISO, type ISODate } from '../../lib/date'
import type { PlannedSession } from '../../lib/types'
import type { Exercise } from '../gym'
import type { Plan, WeekSpec } from '../plan'

type Run = Omit<PlannedSession, 'date'>
type Week = WeekSpec & { mon: Run; wed: Run; fri: Run; gymNote?: string; light?: boolean }

const km = (n: number) => String(n).replace('.', ',')
const HR = 'HR ≤145. Treadmill incline 1%. Pelankan atau jalan sebentar kalau HR naik.'
const OUT = 'Outdoor 🌳: pagi sebelum 07.00 atau malam setelah 19.30, rute datar. HR ≤145 walau pace 8:00–9:00 atau perlu jalan sebentar.'
const STRIDES = 'Strides hanya kalau sudah izin dokter Prolanis dan tensi rumah rata-rata < 140/90. Tanpa izin: lari easy saja.'
const TEST = 'Tes aerobik 3 km: treadmill incline 1%, setelah jalan/jog 10\'. Jaga HR 140–145 (atur kecepatan tiap 30"), catat pace rata-rata. Bukan time trial.'
const PUASA = 'Setelah berbuka (±1–1,5 jam setelah makan atau setelah tarawih). Sebelum berbuka cukup jalan, jangan lari.'

const easy = (k: number, detail = HR): Run => ({ kind: 'easy', title: `Lari easy ${km(k)} km`, km: k, detail })
const long = (k: number, outdoor = false, extra = ''): Run => ({
  kind: 'long', title: `${outdoor ? '🌳 ' : ''}Lari utama ${km(k)} km${outdoor ? ' outdoor' : ''}`, km: k,
  detail: `${outdoor ? OUT : HR}${extra ? ` ${extra}` : ''}`,
})
const mins = (m: number, kind: 'easy' | 'long' = 'easy'): Run => ({ kind, title: `Lari easy ${m}'`, minutes: m, detail: `HR ≤145. ${PUASA}` })

const WEEKS: Week[] = [
  // Fase 1: Pemulihan
  {
    no: 1, start: '2026-12-07', end: '2026-12-13', longRun: "Jumat lari easy 30'", midweek: "Rabu jalan 10' + lari 20'", light: true,
    note: 'Pemulihan 1: hanya 2 lari. Pegal paha/betis sisa race harus hilang dulu. Tes pagi jinjit 1 kaki 15x di hari lari.',
    mon: { kind: 'walk', title: "Istirahat / jalan santai 20'", minutes: 20, detail: 'Tidak lari.' },
    wed: { kind: 'easy', title: "Jalan 10' + lari easy 20'", minutes: 30, detail: 'HR ≤140. Nyeri betis > 3/10: lari-jalan 2\'/1\' atau jalan saja.' },
    fri: { kind: 'long', title: "Lari easy 30' (±4 km)", minutes: 30, km: 4, detail: 'HR ≤145. Tanpa tes kecepatan.' },
    gymNote: 'Ringan: beban −30%, 2 set, calf raise tanpa beban.',
  },
  {
    no: 2, start: '2026-12-14', end: '2026-12-20', longRun: 'Jumat 5 km easy', midweek: "Senin & Rabu 30' easy",
    note: 'Pemulihan 2 (±14 km): kembali ke rutinitas. Catat tensi 7 hari untuk kontrol dokter.',
    mon: { kind: 'easy', title: "Lari easy 30' (±4,5 km)", minutes: 30, km: 4.5, detail: HR },
    wed: { kind: 'easy', title: "Lari easy 30'", minutes: 30, detail: HR },
    fri: long(5),
    gymNote: 'Normal, 2–3 set.',
  },
  // Fase 2: Base 1
  {
    no: 3, start: '2026-12-21', end: '2026-12-27', longRun: '🌳 Jumat 5,5 km outdoor', midweek: 'Senin & Rabu 5 km',
    note: 'Base 1 (±15,5 km). Jumat 25 Des libur Natal dan ultah ke-28: lari pagi outdoor. Gym kantor mungkin tutup 24–26 Des: Gym B diganti latihan rumah.',
    mon: easy(5), wed: easy(5), fri: long(5.5, true, 'Libur Natal: lari pagi.'),
  },
  {
    no: 4, start: '2026-12-28', end: '2027-01-03', longRun: 'Jumat 6 km', midweek: 'Senin & Rabu 5 km',
    note: 'Base 1 (±16 km). 1 Jan libur: treadmill tutup, jadi outdoor pagi atau geser ke Sabtu 2 Jan. Kurang tidur → lari Jumat 30\' saja.',
    mon: easy(5), wed: easy(5), fri: long(6, false, '1 Jan libur: outdoor pagi atau geser ke Sabtu.'),
  },
  {
    no: 5, start: '2027-01-04', end: '2027-01-10', longRun: '🌳 Jumat 6,5 km outdoor', midweek: 'Rabu tes aerobik 3 km',
    note: 'Base 1 (±16,5 km). Tes aerobik pertama Rabu: patokan pace di HR 140–145.',
    mon: easy(5), wed: { kind: 'easy', title: 'Tes aerobik 3 km + 1 km pendinginan', km: 4, detail: TEST }, fri: long(6.5, true),
  },
  {
    no: 6, start: '2027-01-11', end: '2027-01-17', longRun: 'Jumat 5 km', midweek: 'Senin & Rabu 4 km', deload: true, light: true,
    note: 'Deload (±13 km): gym 2 set, beban tidak naik.',
    mon: easy(4), wed: easy(4), fri: long(5),
  },
  // Fase 3: Base 2
  {
    no: 7, start: '2027-01-18', end: '2027-01-24', longRun: '🌳 Jumat 7 km outdoor', midweek: 'Rabu 5,5 km', strides: 4,
    note: 'Base 2 (±17,5 km). Strides = akselerasi santai 15", jalan 45", bukan sprint; hanya dengan izin dokter.',
    mon: { kind: 'easy', title: 'Lari easy 5 km (+ 4x strides bila izin dokter)', km: 5, strides: 4, detail: STRIDES }, wed: easy(5.5), fri: long(7, true),
  },
  {
    no: 8, start: '2027-01-25', end: '2027-01-31', longRun: 'Jumat 7,5 km', midweek: 'Rabu 6 km', strides: 6,
    note: 'Base 2 (±18,5 km).',
    mon: { kind: 'easy', title: 'Lari easy 5 km (+ 6x strides bila izin dokter)', km: 5, strides: 6, detail: STRIDES }, wed: easy(6), fri: long(7.5),
  },
  {
    no: 9, start: '2027-02-01', end: '2027-02-07', longRun: '🌳 Jumat 8 km outdoor', midweek: 'Rabu tes aerobik 3 km', strides: 6,
    note: 'Base 2 (±18 km). Tes aerobik kedua: bandingkan dengan minggu 5 (target 10–20 detik/km lebih cepat). Minggu terakhir sebelum Ramadan.',
    mon: { kind: 'easy', title: 'Lari easy 5 km (+ 6x strides bila izin dokter)', km: 5, strides: 6, detail: STRIDES },
    wed: { kind: 'easy', title: 'Tes aerobik 3 km + 2 km easy', km: 5, detail: TEST }, fri: long(8, true),
  },
  // Fase 4: Ramadan, menjaga base
  {
    no: 10, start: '2027-02-08', end: '2027-02-14', longRun: "Jumat 30'", midweek: "Senin & Rabu 30'", light: true,
    note: 'Ramadan 1: adaptasi puasa, tanpa strides. Minum 2–2,5 liter antara berbuka dan sahur. Jadwal obat saat puasa dari dokter.',
    mon: mins(30), wed: mins(30), fri: mins(30, 'long'), gymNote: 'Setelah berbuka, 2 set.',
  },
  { no: 11, start: '2027-02-15', end: '2027-02-21', longRun: "Jumat 40'", midweek: "Senin & Rabu 30'", note: 'Ramadan 2: menjaga base.', mon: mins(30), wed: mins(30), fri: mins(40, 'long'), gymNote: 'Setelah berbuka, 2–3 set.' },
  { no: 12, start: '2027-02-22', end: '2027-02-28', longRun: "Jumat 45'", midweek: "Senin & Rabu 30'", note: 'Ramadan 3: menjaga base.', mon: mins(30), wed: mins(30), fri: mins(45, 'long'), gymNote: 'Setelah berbuka.' },
  {
    no: 13, start: '2027-03-01', end: '2027-03-07', longRun: "Jumat 40'", midweek: "Senin & Rabu 30'", deload: true, light: true,
    note: 'Ramadan 4: mudik/sibuk jelang Lebaran, cukup 2 lari. Setelah Lebaran: 1 minggu kembali bertahap, lalu rencana berikutnya.',
    mon: mins(30), wed: mins(30), fri: mins(40, 'long'), gymNote: 'Setelah berbuka, 2 set.',
  },
]

const HOME = 'Latihan rumah: push-up 3x8–12, glute bridge 3x15, split squat 2x10/kaki, calf raise 1 kaki 3x12, plank 3x20".'

const OVERRIDES: Record<ISODate, Run> = {
  '2026-12-24': { kind: 'gymB', title: 'Gym B atau latihan rumah', minutes: 35, detail: `Gym kantor mungkin tutup 24–26 Des. ${HOME}` },
}

function sessionFor(date: ISODate, w: Week): PlannedSession {
  const dow = fromISO(date).getDay() // 0 Min ... 6 Sab
  const gym = `Jam istirahat siang, 35–40'. RPE 6–7, hembuskan napas saat mendorong.${w.gymNote ? ` ${w.gymNote}` : w.light ? ' 2 set, beban tidak naik.' : ''}`
  switch (dow) {
    case 1: return { date, ...w.mon }
    case 2: return { date, kind: 'gymA', title: `Gym A kaki + dorong${w.light ? ' (ringan)' : ''}`, minutes: 40, detail: gym }
    case 3: return { date, ...w.wed }
    case 4: return { date, kind: 'gymB', title: `Gym B tubuh atas + punggung${w.light ? ' (ringan)' : ''}`, minutes: 40, detail: gym }
    case 5: return { date, ...w.fri }
    case 6: return { date, kind: 'walk', title: "Jalan santai 30–45'", minutes: 35, detail: 'Atau lari utama kalau Jumat batal (deployment). Tidak lari tambahan.' }
    default: return { date, kind: 'rest', title: 'Istirahat total' }
  }
}

function buildSchedule(): PlannedSession[] {
  const out: PlannedSession[] = []
  for (const w of WEEKS) {
    for (let d = w.start; d <= w.end; d = addDays(d, 1)) {
      const o = OVERRIDES[d]
      out.push(o ? { date: d, ...o } : sessionFor(d, w))
    }
  }
  return out
}

// Program gym fase base. Nama gerakan sama dengan sebelumnya supaya riwayat beban tersambung.
export const IBNU_BASE_GYM: Record<'A' | 'B', Exercise[]> = {
  A: [
    { name: 'Leg press', prescription: '3x10–12', sets: 3, move: 'legPress' },
    { name: 'Romanian deadlift', prescription: '3x10', sets: 3, move: 'rdl', cue: 'Dumbel, punggung lurus' },
    { name: 'Leg extension', prescription: '3x10', sets: 3, move: 'legExtension' },
    { name: 'Lying leg curl', prescription: '3x10', sets: 3, move: 'legCurl' },
    { name: 'Calf raise', prescription: '3x15 + tekuk lutut 2x15', sets: 3, move: 'calfRaise' },
    { name: 'Chest press', prescription: '3x10', sets: 3, move: 'chestPress' },
    { name: 'Dead bug', prescription: '2x10/sisi', sets: 2, move: 'deadBug' },
  ],
  B: [
    { name: 'Lat pulldown', prescription: '3x10', sets: 3, move: 'latPulldown' },
    { name: 'Seated row', prescription: '3x10', sets: 3, move: 'seatedRow' },
    { name: 'Shoulder press', prescription: '3x10', sets: 3, move: 'shoulderPress', cue: '30 kg, tetap sampai 3x12 bersih' },
    { name: 'Pectoral fly', prescription: '3x10', sets: 3, move: 'pecFly' },
    { name: 'Glute bridge / hip thrust', prescription: '3x12', sets: 3, move: 'hipThrust' },
    { name: 'Side plank', prescription: '2x20–30"/sisi', sets: 2, move: 'sidePlank', cue: 'Tetap bernapas' },
  ],
}

export const IBNU_BASE_PLAN: Plan = {
  id: 'ibnu-base5k',
  name: 'Pasca UI Ultra → base 5K',
  start: '2026-12-07',
  end: '2027-03-07',
  weeks: WEEKS.map(({ mon: _m, wed: _w, fri: _f, gymNote: _g, light: _l, ...w }) => w),
  schedule: buildSchedule(),
  gym: IBNU_BASE_GYM,
  priorityNote: 'Minggu kerja kacau: prioritas 1 = lari Jumat, 2 = Gym A + B, 3 = sisanya. Jumat batal → lari utama pindah ke Sabtu pagi, bukan ditambah di hari lain.',
  raceTips: [],
}

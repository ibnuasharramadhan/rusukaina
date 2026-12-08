// Preset: rencana Ibnu 7 Des 2026 – 14 Mar 2027 (pasca UI Ultra → base 5K), disalin dari
// latihan/rencana-des-2026-mar-2027.md (revisi 8 Des). Selasa & Kamis biasanya deployment sampai larut,
// jadi Rabu & Jumat ringan; lari utama outdoor di Sabtu atau hari libur.
// Pola: Sen lari easy (tes/strides), Sel Gym A, Rab lari ringan, Kam Gym B, Jum istirahat/jalan,
// Sab lari utama outdoor, Min istirahat. Freeze 17 Des – 2 Jan: Rab lari normal, lari utama di libur Jumat.

import { addDays, fromISO, type ISODate } from '../../lib/date'
import type { PlannedSession } from '../../lib/types'
import type { Exercise } from '../gym'
import type { Plan, WeekSpec } from '../plan'

type Run = Omit<PlannedSession, 'date'>
type Week = WeekSpec & { mon: Run; wed: Run; fri?: Run; sat: Run; gymNote?: string; light?: boolean; freeze?: boolean; ramadan?: boolean }

const km = (n: number) => String(n).replace('.', ',')
const HR = 'HR ≤145. Treadmill incline 1%. Pelankan atau jalan sebentar kalau HR naik.'
const LIGHT = 'Hari setelah deployment: ringan. Tidur < 6 jam → jalan 20–30\'. Begadang sampai pagi → istirahat total.'
const OUT = 'Outdoor 🌳 pagi sebelum 07.00, rute datar. HR ≤145 walau pace 8:00–9:00 atau perlu jalan sebentar. Batal → pindah ke Minggu pagi.'
const STRIDES = 'Strides hanya kalau sudah izin dokter Prolanis dan tensi rumah rata-rata < 140/90. Tanpa izin: lari easy saja.'
const TEST = 'Tes aerobik 3 km: treadmill incline 1%, setelah jalan/jog 10\'. Jaga HR 140–145 (atur kecepatan tiap 30"), catat pace rata-rata. Bukan time trial.'
const PUASA = 'Setelah berbuka (±1–1,5 jam setelah makan atau setelah tarawih). Sebelum berbuka cukup jalan, jangan lari.'
const GYM_PUASA = 'Saat puasa, jam istirahat siang tetap boleh tapi ringan: 25–30\', 2 set, RPE 5–6, beban tidak naik, istirahat antar set lebih lama. Pusing, berkunang, atau jantung berdebar → berhenti, duduk. Terlalu lemas siang itu → lewati, ganti latihan rumah 15\' setelah tarawih di malam tanpa deployment.'
const FREEZE = 'Masa freeze (tanpa deployment): lari normal.'

const easy = (k: number, detail = HR): Run => ({ kind: 'easy', title: `Lari easy ${km(k)} km`, km: k, detail })
const light = (m: number, k?: number): Run => ({ kind: 'easy', title: `Lari ringan ${m}'${k ? ` (±${km(k)} km)` : ''}`, minutes: m, km: k, detail: `HR ≤145. ${LIGHT}` })
const long = (k: number, extra = ''): Run => ({ kind: 'long', title: `🌳 Lari utama ${km(k)} km outdoor`, km: k, detail: `${OUT}${extra ? ` ${extra}` : ''}` })
const mins = (m: number, kind: 'easy' | 'long' = 'easy', extra = ''): Run => ({ kind, title: `Lari easy ${m}'`, minutes: m, detail: `HR ≤145. ${PUASA}${extra ? ` ${extra}` : ''}` })
const walk = (title: string, minutes: number, detail?: string): Run => ({ kind: 'walk', title, minutes, detail })

const WEEKS: Week[] = [
  // Fase 1: Pemulihan
  {
    no: 1, start: '2026-12-07', end: '2026-12-13', longRun: "🌳 Sabtu lari easy 30' outdoor", midweek: "Rabu lari easy 20'", light: true,
    note: 'Pemulihan 1: hanya 2 lari. Pegal sisa race harus hilang dulu. Tes pagi jinjit 1 kaki 15x di hari lari.',
    mon: walk("Istirahat / jalan santai 20'", 20, 'Tidak lari.'),
    wed: { kind: 'easy', title: "Lari easy 20'", minutes: 20, detail: `HR ≤140. ${LIGHT} Nyeri betis > 3/10: lari-jalan 2'/1' atau jalan saja.` },
    fri: walk("Istirahat / jalan santai 20'", 20, 'Hari setelah deployment. Tidak lari: besok lari outdoor.'),
    sat: { kind: 'long', title: "🌳 Lari easy 30' outdoor (±4 km)", minutes: 30, km: 4, detail: `${OUT} Tanpa tes kecepatan.` },
    gymNote: 'Ringan: beban −30%, 2 set, calf raise tanpa beban.',
  },
  {
    no: 2, start: '2026-12-14', end: '2026-12-20', longRun: '🌳 Sabtu 5 km outdoor', midweek: "Senin 30', Rabu 25'",
    note: 'Pemulihan 2 (±13 km): kembali ke rutinitas. Freeze akhir tahun mulai Kamis 17 Des. Catat tensi 7 hari untuk kontrol dokter.',
    mon: { kind: 'easy', title: "Lari easy 30' (±4,5 km)", minutes: 30, km: 4.5, detail: HR },
    wed: light(25, 3.5),
    fri: walk("Jalan santai 30'", 30, 'Tidak lari: besok lari utama.'),
    sat: long(5),
    gymNote: 'Normal, 2–3 set.',
  },
  // Fase 2: Base 1
  {
    no: 3, start: '2026-12-21', end: '2026-12-27', longRun: '🌳 Jumat 25 Des 6 km outdoor', midweek: 'Senin & Rabu 5 km', freeze: true,
    note: 'Base 1, freeze (±16 km). Jumat 25 Des libur Natal dan ultah ke-28: lari utama pagi. Gym kantor mungkin tutup sekitar Natal: Gym B diganti latihan rumah.',
    mon: easy(5), wed: easy(5, `${HR} ${FREEZE}`), fri: long(6, 'Libur Natal.'), sat: walk("Jalan santai 30–45'", 35, 'Kemarin lari utama. Tidak lari.'),
  },
  {
    no: 4, start: '2026-12-28', end: '2027-01-03', longRun: '🌳 Jumat 1 Jan 6 km outdoor', midweek: 'Senin & Rabu 5 km', freeze: true,
    note: 'Base 1, freeze (±16 km). Begadang malam tahun baru → lari utama geser ke Sabtu 2 Jan. Kurang tidur → 30\' saja.',
    mon: easy(5), wed: easy(5, `${HR} ${FREEZE}`), fri: long(6, 'Libur tahun baru; begadang → geser ke Sabtu.'), sat: walk("Jalan santai 30–45'", 35, 'Kecuali lari utama digeser ke hari ini.'),
  },
  {
    no: 5, start: '2027-01-04', end: '2027-01-10', longRun: '🌳 Sabtu 6,5 km outdoor', midweek: 'Senin tes aerobik 3 km',
    note: 'Base 1 (±14 km). Deployment mulai lagi, Rabu kembali ringan. Tes aerobik pertama Senin: patokan pace di HR 140–145.',
    mon: { kind: 'easy', title: 'Tes aerobik 3 km + 1 km pendinginan', km: 4, detail: TEST }, wed: light(25, 3.5), sat: long(6.5),
  },
  {
    no: 6, start: '2027-01-11', end: '2027-01-17', longRun: '🌳 Sabtu 5 km', midweek: 'Senin 4 km, Rabu 20\'', deload: true, light: true,
    note: 'Deload (±12 km): gym 2 set, beban tidak naik.',
    mon: easy(4), wed: light(20, 3), sat: long(5),
  },
  // Fase 3: Base 2
  {
    no: 7, start: '2027-01-18', end: '2027-01-24', longRun: '🌳 Sabtu 7 km outdoor', midweek: 'Senin 5 km (+ strides)', strides: 4,
    note: 'Base 2 (±16 km). Strides = akselerasi santai 15", jalan 45", bukan sprint; hanya dengan izin dokter.',
    mon: { kind: 'easy', title: 'Lari easy 5 km (+ 4x strides bila izin dokter)', km: 5, strides: 4, detail: STRIDES }, wed: light(28, 4), sat: long(7),
  },
  {
    no: 8, start: '2027-01-25', end: '2027-01-31', longRun: '🌳 Sabtu 7,5 km outdoor', midweek: 'Senin 5,5 km (+ strides)', strides: 6,
    note: 'Base 2 (±17,5 km).',
    mon: { kind: 'easy', title: 'Lari easy 5,5 km (+ 6x strides bila izin dokter)', km: 5.5, strides: 6, detail: STRIDES }, wed: light(30, 4.5), sat: long(7.5),
  },
  {
    no: 9, start: '2027-02-01', end: '2027-02-07', longRun: '🌳 Sabtu 8 km outdoor', midweek: 'Senin tes aerobik 3 km',
    note: 'Base 2 (±17,5 km). Tes aerobik kedua: bandingkan dengan 4 Jan (target 10–20 detik/km lebih cepat). Minggu terakhir sebelum Ramadan.',
    mon: { kind: 'easy', title: 'Tes aerobik 3 km + 2 km easy', km: 5, detail: TEST }, wed: light(30, 4.5), sat: long(8),
  },
  // Fase 4: Ramadan, menjaga base
  {
    no: 10, start: '2027-02-08', end: '2027-02-14', longRun: "Sabtu 30'", midweek: "Senin 30', Rabu 20–25'", light: true, ramadan: true,
    note: 'Ramadan 1 (1 Ramadan ±8 Feb; kalau pemerintah menetapkan 9 Feb, Senin lari seperti biasa): adaptasi puasa, tanpa strides. Minum 2–2,5 liter antara berbuka dan sahur. Jadwal obat saat puasa dari dokter. Malam deployment → Rabu/Jumat istirahat total.',
    mon: mins(30), wed: mins(22, 'easy', 'Atau jalan.'), sat: mins(30, 'long', 'Boleh outdoor malam setelah tarawih di rute terang.'),
  },
  { no: 11, start: '2027-02-15', end: '2027-02-21', longRun: "Sabtu 40'", midweek: "Senin 30', Rabu 25'", ramadan: true, note: 'Ramadan 2: menjaga base. Lari setelah berbuka; Sabtu boleh outdoor malam setelah tarawih.', mon: mins(30), wed: mins(25), sat: mins(40, 'long') },
  { no: 12, start: '2027-02-22', end: '2027-02-28', longRun: "Sabtu 45'", midweek: "Senin 30', Rabu 25'", ramadan: true, note: 'Ramadan 3: menjaga base, lari Sabtu terpanjang selama puasa. Kurang tidur karena sahur → Rabu ganti jalan.', mon: mins(30), wed: mins(25), sat: mins(45, 'long') },
  {
    no: 13, start: '2027-03-01', end: '2027-03-07', longRun: "Sabtu 40'", midweek: "Senin 30', Rabu jalan 30'", deload: true, light: true, ramadan: true,
    note: 'Ramadan 4: sibuk jelang Lebaran dan 10 malam terakhir, cukup 2 lari. Persiapan mudik → lari Sabtu boleh diganti jalan.',
    mon: mins(30), wed: walk("Jalan santai 30'", 30, PUASA), sat: mins(40, 'long'),
  },
  // Lebaran: kembali bertahap
  {
    no: 14, start: '2027-03-08', end: '2027-03-14', longRun: "🌳 Sabtu 30' outdoor", midweek: "Kamis jalan 30'", light: true, deload: true,
    note: 'Lebaran (1 Syawal ±9–10 Mar, ikuti penetapan pemerintah). Minggu santai: jalan + 1 lari pendek. Opor & kue Lebaran tinggi garam, jaga tensi dan cek tensi pagi. Minggu depan 3x 30\' easy, lalu rencana berikutnya.',
    mon: walk("Jalan santai 20' menjelang berbuka", 20, 'Hari puasa terakhir (perkiraan). Tidak lari.'),
    wed: { kind: 'rest', title: 'Libur Lebaran', detail: 'Silaturahmi. Kalau sempat, jalan kaki 20–30\' sudah cukup.' },
    fri: walk("Jalan santai 30'", 30, 'Besok lari pagi pertama setelah Ramadan.'),
    sat: { kind: 'long', title: "🌳 Lari easy 30' outdoor (pagi)", minutes: 30, detail: `${OUT} Lari pagi pertama setelah sebulan lari malam: pelan, HR ≤140.` },
  },
]

const HOME = 'Latihan rumah: push-up 3x8–12, glute bridge 3x15, split squat 2x10/kaki, calf raise 1 kaki 3x12, plank 3x20".'

const OVERRIDES: Record<ISODate, Run> = {
  // Lebaran: Gym kantor tutup (libur & cuti bersama).
  '2027-03-09': { kind: 'rest', title: 'Libur Lebaran', detail: 'Idulfitri (perkiraan). Istirahat, silaturahmi.' },
  '2027-03-11': walk("Jalan santai 30'", 30, 'Gym kantor kemungkinan tutup (cuti bersama). Jalan pagi santai.'),
  '2026-12-24': { kind: 'gymB', title: 'Gym B atau latihan rumah', minutes: 35, detail: `Gym kantor mungkin tutup sekitar Natal. ${HOME}` },
}

function sessionFor(date: ISODate, w: Week): PlannedSession {
  const dow = fromISO(date).getDay() // 0 Min ... 6 Sab
  const deploy = w.freeze || date >= '2026-12-17' && date <= '2027-01-02' ? 'Masa freeze, tanpa deployment.' : 'Sebelum deployment malam.'
  const gym = w.ramadan ? GYM_PUASA : `Jam istirahat siang, 35–40'. ${deploy} RPE 6–7, hembuskan napas saat mendorong.${w.gymNote ? ` ${w.gymNote}` : w.light ? ' 2 set, beban tidak naik.' : ''}`
  switch (dow) {
    case 1: return { date, ...w.mon }
    case 2: return { date, kind: 'gymA', title: `Gym A kaki + dorong${w.light || w.ramadan ? ' (ringan)' : ''}`, minutes: 40, detail: gym }
    case 3: return { date, ...w.wed }
    case 4: return { date, kind: 'gymB', title: `Gym B tubuh atas + punggung${w.light || w.ramadan ? ' (ringan)' : ''}`, minutes: 40, detail: gym }
    case 5: return { date, ...(w.fri ?? (w.ramadan ? walk("Istirahat / jalan santai 20' menjelang berbuka", 20, 'Hari setelah deployment: ringan. Jalan pelan, jangan lari sebelum berbuka.') : walk("Istirahat / jalan santai 20–30'", 25, 'Hari setelah deployment: ringan. Tidak lari, besok lari utama.'))) }
    case 6: return { date, ...w.sat }
    default: return { date, kind: 'rest', title: 'Istirahat / jalan santai', detail: w.ramadan ? 'Kalau lari Sabtu batal, pindah ke sini (setelah berbuka).' : 'Kalau lari utama Sabtu batal, pindah ke sini (pagi).' }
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
  name: 'Base 5K: stamina & HR stabil',
  start: '2026-12-07',
  end: '2027-03-14',
  weeks: WEEKS.map(({ mon: _m, wed: _w, fri: _f, sat: _s, gymNote: _g, light: _l, freeze: _z, ramadan: _r, ...w }) => w),
  schedule: buildSchedule(),
  gym: IBNU_BASE_GYM,
  priorityNote: 'Minggu kacau: prioritas 1 = lari utama akhir pekan, 2 = Gym A + B, 3 = lari Senin, 4 = lari Rabu. Sabtu batal → lari utama pindah ke Minggu pagi, bukan ditambah di hari lain.',
  raceTips: [],
}

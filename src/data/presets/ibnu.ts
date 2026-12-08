// Preset: rencana Ibnu 1 Okt – 5 Des 2026 (UI Ultra 7K), disalin dari
// latihan/rencana-okt-des-2026.md (revisi 1 Okt) plus revisi coach per tanggal (8 Okt, 19 Okt, 2–12 Nov).

import { addDays, fromISO, type ISODate } from '../../lib/date'
import type { PlannedSession, Profile } from '../../lib/types'
import type { Exercise } from '../gym'
import type { Plan, WeekSpec } from '../plan'

export const IBNU_PROFILE: Profile = {
  name: 'Ibnu',
  birthDate: '1998-12-25',
  restingHrBaseline: 58,
  maxHr: 188,
  easyCap: 145,
  raceDate: '2026-12-05',
  raceName: 'UI Ultra 7K',
  trackBp: false,
  medName: 'Amlodipin',
  plan: { kind: 'preset', id: 'ibnu-ui7k' },
}

const WEEKS: WeekSpec[] = [
  { no: 1, start: '2026-10-01', end: '2026-10-04', longRun: "Easy 35' HR ≤145 (treadmill ±7:45–8:15/km)", midweek: "Minggu: jalan cepat 30'", note: 'Minggu adaptasi gym', longMin: 35 },
  { no: 2, start: '2026-10-05', end: '2026-10-11', longRun: "Easy 40'", midweek: "25–30'", longMin: 40, midMin: 25 },
  { no: 3, start: '2026-10-12', end: '2026-10-18', longRun: "Easy 45' / ±5,5 km", midweek: "30'", longMin: 45, longKm: 5.5, midMin: 30 },
  { no: 4, start: '2026-10-19', end: '2026-10-25', longRun: 'Tidak lari (pemulihan kaki)', midweek: "Jalan santai 20–30' 3–4x", note: 'Pemulihan kaki: tanpa lari. Jalan santai, penguatan kaki 3x, gym tubuh atas. Berhenti kalau jalan memicu nyeri.', deload: true },
  { no: 5, start: '2026-10-26', end: '2026-11-01', longRun: "Tahap 2: (lari 2' / jalan 1') x7", midweek: 'Jalan santai + penguatan kaki', note: "Lari 22 Okt memicu nyeri lagi, lalu istirahat 23–25 Okt. Betis sakit saat tes jalan incline 27 Okt dan saat lari 5 km 29 Okt. Lari lagi Jumat 30 Okt. Sabtu gym tubuh atas + calf raise tanpa lari, Minggu lari easy maks 30' bila pagi bebas nyeri. Nyeri muncul lagi: turun 1 tahap dan istirahat 2 hari." },
  { no: 6, start: '2026-11-02', end: '2026-11-08', longRun: 'Jumat 5,11 km', midweek: "30'", note: 'Sabtu–Minggu 31 Okt–1 Nov istirahat karena dada dan bahu pegal. Senin lari 5,25 km, Gym A geser ke Selasa. Selasa Gym A plus lari 2,21 km, jadi Rabu istirahat. Kamis Gym B, Jumat lari 5,11 km (maju dari Sabtu), jadi Sabtu–Minggu tanpa lari.', longMin: 38, midMin: 30 },
  // Revisi 6 Nov: lari Sen/Rab/Jum 5K easy, Gym A Selasa, Gym B Kamis; lari Jumat dipanjangkan bertahap.
  { no: 7, start: '2026-11-09', end: '2026-11-15', longRun: 'Jumat 5 km easy', midweek: 'Senin & Rabu 5 km easy', note: 'Pola baru: lari Senin, Rabu, Jumat (HR ≤145), Gym A Selasa, Gym B Kamis, akhir pekan jalan santai dan istirahat.', longKm: 5, midKm: 5 },
  { no: 8, start: '2026-11-16', end: '2026-11-22', longRun: 'Jumat 5 km easy', midweek: 'Senin & Rabu 5 km easy', note: 'Deload: gym lebih ringan, lari tetap santai.', deload: true, longKm: 5, midKm: 5 },
  { no: 9, start: '2026-11-23', end: '2026-11-29', longRun: 'Jumat 6–7 km easy', midweek: 'Senin & Rabu 5 km easy', note: 'Lari Jumat terpanjang sebelum race. Simulasi: sepatu, sarapan, minum sama dengan hari H.', longKm: 6.5, midKm: 5 },
  { no: 10, start: '2026-11-30', end: '2026-12-05', longRun: 'RACE Sabtu 5 Des', midweek: "Rabu 20' easy + 3 strides; Kamis/Jumat libur/jalan", note: 'Minggu race' },
]

function sessionFor(date: ISODate, w: WeekSpec): PlannedSession {
  const dow = fromISO(date).getDay() // 0 Min ... 6 Sab
  const deload = w.deload ? '. Minggu deload: lebih ringan dari biasanya.' : ''

  if (w.no === 10) {
    switch (dow) {
      case 1: return { date, kind: 'gymA', title: 'Gym A ringan (opsional)', detail: 'Minggu race: ringan saja, jangan menambah beban.' }
      case 3: return { date, kind: 'easy', title: "Lari easy 20' + 3 strides", minutes: 20, strides: 3 }
      case 4:
      case 5: return { date, kind: 'walk', title: 'Libur / jalan santai', detail: 'Simpan tenaga untuk Sabtu.' }
      case 6: return { date, kind: 'race', title: 'RACE: UI Ultra 7K', km: 7, detail: 'Km 1–2 HR ≤150, km 3–5 di 145–160, km 6–7 maks ~165.' }
      default: return { date, kind: 'rest', title: 'Libur' }
    }
  }

  if (w.no >= 7) {
    const km = (n: number) => String(n).replace('.', ',')
    switch (dow) {
      case 1:
      case 3: return { date, kind: 'easy', title: `Lari easy ${km(w.midKm!)} km`, km: w.midKm, detail: 'HR ≤145, treadmill. Pelankan atau jalan sebentar kalau HR naik.' }
      case 2: return { date, kind: 'gymA', title: 'Gym A kaki + calf raise', minutes: 40, detail: `Jam istirahat siang, 35–40'${deload}` }
      case 4: return { date, kind: 'gymB', title: 'Gym B tubuh atas', minutes: 40, detail: `${GYM_B_UPPER}${deload}` }
      case 5: return {
        date, kind: 'long', title: `Lari easy ${w.longKm === 6.5 ? '6–7' : km(w.longKm!)} km`, km: w.longKm,
        detail: 'Lari utama minggu ini. HR ≤145; jalan sebentar kalau HR naik.',
      }
      case 6: return { date, kind: 'walk', title: "Jalan santai 30'", minutes: 30, detail: 'Calf raise boleh. Tidak lari.' }
      default: return { date, kind: 'rest', title: 'Libur' }
    }
  }

  switch (dow) {
    case 1: return { date, kind: 'gymA', title: 'Gym A (full body)', minutes: 40, detail: `Jam istirahat siang, 35–40'${deload}` }
    case 2: return { date, kind: 'walk', title: "Libur / jalan kaki 20–30'", minutes: 25 }
    case 3: return {
      date, kind: 'easy', title: `Lari easy treadmill${w.midMin ? ` ${w.midMin}'` : ''}${w.strides ? ` + ${w.strides}x strides` : ''}`,
      minutes: w.midMin, strides: w.strides, detail: 'HR ≤145. Kalau capek, ganti Gym B.',
    }
    case 4: return { date, kind: 'gymB', title: 'Gym B (full body)', minutes: 40, detail: `Jam istirahat siang, 35–40'${deload}` }
    case 5: return { date, kind: 'rest', title: 'Libur' }
    case 6: return {
      date, kind: 'long', title: `Long run easy ${w.longMin}'${w.longKm ? ` / ±${String(w.longKm).replace('.', ',')} km` : ''}`,
      minutes: w.longMin, km: w.longKm, detail: 'Lari utama minggu ini. HR ≤145, sebelum 07.00.',
    }
    default: // Minggu
      if (w.no === 1) return { date, kind: 'walk', title: "Jalan cepat 30'", minutes: 30 }
      return {
        date, kind: 'easy', title: `Lari easy pendek ${w.midMin}'${w.strides ? ` + ${w.strides}x strides` : ''} / jalan cepat`,
        minutes: w.midMin, strides: w.strides, detail: 'Opsional: boleh jalan cepat atau libur.',
      }
  }
}

// Revisi 5 Nov: Gym B jadi tubuh atas dengan gerakan tarik; seated dumbbell press diganti.
const GYM_B_UPPER = 'Shoulder press 25–30 kg 3x10, lateral raise 5 kg 3x10, lat pulldown 3x10 dan seated row 3x10 (±20–25 kg), triceps kickback 12,5 kg 3x10, cable pushdown 25 kg 3x10.'

const LEG = 'Penguatan kaki: calf raise 2x12, angkat ujung kaki (tibialis raise) 2x15, glute bridge 2x12.'

// Perubahan per tanggal dari thread coaching (revisi 8 Okt), menimpa template mingguan.
const OVERRIDES: Record<ISODate, Omit<PlannedSession, 'date'>> = {
  '2026-10-09': { kind: 'rest', title: 'Libur', detail: 'Istirahat setelah lari Rabu dan Kamis.' },
  '2026-10-10': { kind: 'rest', title: 'Libur', detail: 'Long run minggu ini sudah dilakukan Kamis.' },
  '2026-10-11': {
    kind: 'easy', title: "Lari easy 30–40'", minutes: 35, extraRunOk: true,
    detail: 'HR ≤145, pakai jam. Jangan lebih panjang dari lari Kamis. Lari ke-4 minggu ini: pengecualian, mulai minggu depan maks 3.',
  },
  '2026-10-12': { kind: 'gymB', title: 'Gym B (full body)', minutes: 40, detail: "Pembuka minggu 3. Jam istirahat siang, 35–40'" },
  // Revisi 19 Okt: nyeri betis/kaki, lari dihentikan. Minggu 4 jalan + penguatan, minggu 5 protokol kembali lari tahap 1.
  '2026-10-19': { kind: 'walk', title: "Jalan santai 20–30'", minutes: 25, detail: 'Tanpa lari. Berhenti kalau memicu nyeri.' },
  '2026-10-20': { kind: 'gymA', title: 'Gym A tubuh atas + penguatan kaki', minutes: 40, detail: `Lewati gerakan kaki yang berat. ${LEG}` },
  '2026-10-21': { kind: 'walk', title: "Jalan santai 20–30'", minutes: 25, detail: 'Tanpa lari. Berhenti kalau memicu nyeri.' },
  '2026-10-22': { kind: 'gymB', title: 'Gym B tubuh atas + penguatan kaki', minutes: 40, detail: `Lewati gerakan kaki yang berat. ${LEG}` },
  '2026-10-23': { kind: 'rest', title: 'Libur' },
  '2026-10-24': { kind: 'walk', title: "Jalan santai 30' + penguatan kaki", minutes: 30, detail: `Tanpa lari. ${LEG}` },
  '2026-10-25': {
    kind: 'walk', title: "Tes jalan cepat 30'", minutes: 30,
    detail: 'Syarat mulai lari lagi: jalan cepat 30\' tanpa nyeri, 10x lompat kecil satu kaki tanpa nyeri, tulang kering tidak nyeri ditekan. Kalau masih nyeri, minggu depan tetap jalan saja.',
  },
  '2026-10-26': { kind: 'gymA', title: "Leg day ringan + jalan treadmill 20–30'", minutes: 50, detail: 'Tidak lari. Gerakan kaki beban ringan, berhenti kalau nyeri. Setelah gym, jalan santai di treadmill.' },
  '2026-10-27': { kind: 'walk', title: "Tes jalan cepat 25–30'", minutes: 30, detail: 'Treadmill, tanpa lari. Syarat lari besok: tidak nyeri selama jalan dan sampai malam. Masih pegal berat dari leg day: jalan santai saja.' },
  '2026-10-28': { kind: 'walk', title: "Tes ulang jalan datar 25'", minutes: 25, detail: 'Treadmill incline 0–1%, 5–5,5 km/j, tanpa lari. Tes 27 Okt di incline 10% membuat betis sakit saat jalan. Bebas nyeri = lari-jalan pertama Sabtu.' },
  '2026-10-29': { kind: 'gymB', title: 'Gym B (full body)', minutes: 40, detail: 'Gerakan kaki hanya kalau tidak nyeri. Tambahkan gerakan tarik (lat pulldown/row) dan core.' },
  '2026-10-30': { kind: 'gymB', title: 'Gym B tubuh atas + calf/tibialis raise', minutes: 40, detail: 'Diganti lari treadmill 5,11 km.' },
  '2026-10-31': { kind: 'rest', title: 'Libur', detail: 'Istirahat, dada dan bahu masih pegal.' },
  '2026-11-01': { kind: 'rest', title: 'Libur', detail: 'Istirahat, dada dan bahu masih pegal.' },
  // Revisi 2 Nov: Senin diganti lari, gym digeser ke Selasa.
  '2026-11-02': { kind: 'easy', title: 'Lari treadmill (pengganti Gym A)', minutes: 34, detail: 'Lari 5,25 km setelah istirahat Sabtu–Minggu. Gym A digeser ke Selasa.' },
  '2026-11-03': { kind: 'gymA', title: 'Gym A kaki + calf raise', minutes: 40, detail: 'Gerakan kaki beban ringan sampai sedang, ditambah calf raise. Berhenti kalau betis nyeri. Ditambah lari 2,21 km sebelum gym.' },
  '2026-11-04': { kind: 'rest', title: 'Libur', detail: 'Istirahat, bukan lari: Senin dan Selasa sudah lari berturut-turut.' },
  '2026-11-05': { kind: 'gymB', title: 'Gym B (shoulder press 25 kg)', minutes: 40, detail: 'Shoulder press turun ke 25 kg supaya semua set penuh. Gerakan lain seperti biasa.' },
  '2026-11-06': { kind: 'long', title: 'Lari treadmill 5,11 km (maju dari Sabtu)', km: 5.11, detail: 'Lari ke-3 minggu ini, jadi Sabtu dan Minggu tanpa lari.' },
  '2026-11-07': { kind: 'walk', title: "Jalan santai 30' atau istirahat", minutes: 30, detail: 'Tidak lari. Calf raise boleh.' },
  '2026-11-08': { kind: 'rest', title: 'Libur atau jalan santai', detail: 'Tidak lari. Minggu depan pola baru: lari Senin, Rabu, Jumat.' },
  '2026-11-11': { kind: 'rest', title: 'Libur', detail: 'Istirahat; lari dipindah ke Kamis.' },
  '2026-11-12': { kind: 'easy', title: 'Lari treadmill 5,11 km (tukar dengan Gym B)', km: 5.11, detail: 'Gym B dipindah ke Jumat.' },
  '2026-11-13': { kind: 'gymB', title: 'Gym B fokus punggung', minutes: 40, detail: `Utamakan lat pulldown 3x10 dan seated row 3x10 (±20–25 kg), lalu sisanya: ${GYM_B_UPPER}` },
  '2026-11-14': { kind: 'long', title: 'Lari easy 6 km', km: 6, detail: 'Lari utama minggu ini. HR ≤145; jalan sebentar kalau HR naik.' },
  '2026-11-15': { kind: 'walk', title: 'Jalan santai atau istirahat', minutes: 30, detail: 'Opsional. Tidak lari.' },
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

// Program gym Ibnu sejak 9 Nov: A = kaki + dada, B = tubuh atas + punggung.
// Nama gerakan sama dengan yang sudah dicatat supaya riwayat beban tersambung.
export const IBNU_GYM: Record<'A' | 'B', Exercise[]> = {
  A: [
    { name: 'Leg press', prescription: '3x10–15', sets: 3, move: 'legPress', cue: 'Naik bertahap 35 → 50 kg' },
    { name: 'Leg extension', prescription: '3x8–10', sets: 3, move: 'legExtension' },
    { name: 'Lying leg curl', prescription: '3x10', sets: 3, move: 'legCurl' },
    { name: 'Wall sit', prescription: '2–3x30"', sets: 3, move: 'wallSit', cue: 'Boleh sambil jinjit' },
    { name: 'Calf raise', prescription: '3x15', sets: 3, move: 'calfRaise', cue: 'Dumbel 2,5–5 kg' },
    { name: 'Chest press', prescription: '3x8–10', sets: 3, move: 'chestPress' },
  ],
  B: [
    { name: 'Lat pulldown', prescription: '3x10', sets: 3, move: 'latPulldown', cue: '±20–25 kg' },
    { name: 'Seated row', prescription: '3x10', sets: 3, move: 'seatedRow', cue: '±20–25 kg' },
    { name: 'Shoulder press', prescription: '3x10', sets: 3, move: 'shoulderPress', cue: '25–30 kg' },
    { name: 'Pectoral fly', prescription: '3x10', sets: 3, move: 'pecFly' },
    { name: 'Lateral raise', prescription: '3x10', sets: 3, move: 'lateralRaise', cue: 'Dumbel 5 kg' },
    { name: 'Triceps kickback', prescription: '3x10', sets: 3, move: 'kickback', cue: 'Dumbel 12,5 kg' },
    { name: 'Cable pushdown', prescription: '3x10', sets: 3, move: 'pushdown', cue: '25 kg' },
  ],
}

export const IBNU_PLAN: Plan = {
  id: 'ibnu-ui7k',
  name: 'Menuju UI Ultra 7K',
  race: { name: 'UI Ultra 7K', date: '2026-12-05', km: 7 },
  start: '2026-10-01',
  end: '2026-12-05',
  weeks: WEEKS,
  schedule: buildSchedule(),
  gym: IBNU_GYM,
  priorityNote: 'Kalau minggu kerja kacau: prioritas 1 = long run, 2 = 2x gym, 3 = sisanya. Minggu dengan cuma 3 sesi tetap minggu yang bagus.',
  raceTips: [
    'Km 1–2: lebih lambat dari yang terasa perlu, HR ≤150.',
    'Km 3–5: stabil di 145–160, jalan di tanjakan kalau HR >160.',
    'Km 6–7: kalau masih enak boleh sedikit naik, tapi tidak lewat ~165. Jauhi 175+.',
    'Sukses = finish dengan HR terkontrol dan merasa "masih bisa tambah 1 km".',
  ],
}

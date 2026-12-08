import type { ISODate } from './date'
import type { BpReading } from './bp'

export type SessionKind = 'gymA' | 'gymB' | 'easy' | 'long' | 'walk' | 'rest' | 'race'

export interface PlannedSession {
  date: ISODate
  kind: SessionKind
  title: string
  detail?: string
  /** Menit target, kalau ada. */
  minutes?: number
  /** Target jarak (km), kalau rencana menyebutkan. */
  km?: number
  /** Ada strides di sesi ini (dilarang saat tensi kuning). */
  strides?: number
  /** Pengecualian yang disetujui coach untuk batas 3 lari/minggu. */
  extraRunOk?: boolean
}

export interface PlanWeek {
  no: number
  start: ISODate
  end: ISODate
  longRun: string
  midweek: string
  note?: string
  deload?: boolean
}

/** 'walk' = jalan kaki: disimpan bersama lari, tapi tidak dihitung sebagai lari. */
export type RunType = 'treadmill' | 'outdoor' | 'race' | 'walk'

export interface RunLog {
  id: string
  date: ISODate
  time?: string // "17:42"
  type: RunType
  distanceKm: number
  durationSec: number
  avgHr?: number
  maxHr?: number
  cadence?: number
  rpe?: number
  splits?: string
  notes?: string
  /** Sepatu yang dipakai (lihat Shoe). */
  shoeId?: string
  /** Kalori aktif dari jam (kkal); kosong = diperkirakan dari jarak dan berat. */
  kcal?: number
  createdAt: number
  updatedAt: number
}

export interface Shoe {
  id: string
  name: string
  /** Jarak yang sudah ditempuh sebelum dicatat di aplikasi. */
  startKm: number
  /** Batas ganti (km), umumnya 500–800. */
  limitKm: number
  retired?: boolean
  createdAt: number
  updatedAt: number
}

export interface DailyLog {
  /** Satu entri per hari; id = tanggal. */
  date: ISODate
  restingHr?: number
  /** Rasa badan pagi ini, untuk yang tidak punya jam/band. */
  feel?: Feel
  sys?: number
  dia?: number
  /** Pengukuran malam (opsional). */
  sysPm?: number
  diaPm?: number
  /** Isian mentah bila diukur lebih dari sekali; sys/dia dan sysPm/diaPm berisi rata-ratanya. */
  bpAm?: BpReading[]
  bpPm?: BpReading[]
  /** Berat badan dan lingkar perut (diukur sesekali, mis. seminggu sekali). */
  weightKg?: number
  waistCm?: number
  sleepHours?: number
  medTaken?: boolean
  /** Jam dosis yang sudah diminum hari ini (cocok dengan Profile.medSchedule[].time). */
  medDoses?: string[]
  /** Keluhan yang perlu dicek bila minum obat tensi. */
  dizzy?: boolean
  dryCough?: boolean
  symptoms?: string
  /** Bagian tubuh yang nyeri hari ini (lihat PAIN_AREAS). */
  painAreas?: string[]
  /** Skala nyeri 1–10 (yang paling sakit). */
  painScore?: number
  notes?: string
  updatedAt: number
}

/** Satu set: beban, repetisi (atau detik untuk gerakan tahan), dan sudah selesai atau belum. */
export interface SetEntry {
  kg?: number
  reps?: number
  sec?: number
  done?: boolean
}

export interface GymSet {
  exercise: string
  /** Beban terberat dari set yang selesai (ringkasan; detail per set di `sets`). */
  weightKg?: number
  setsDone: number
  /** Detail per set. Catatan lama tanpa ini dibaca dari weightKg + setsDone. */
  sets?: SetEntry[]
  /** Semua set terasa ringan (RPE < 6): kandidat naik beban. */
  easy?: boolean
}

export interface GymLog {
  id: string
  date: ISODate
  workout: 'A' | 'B'
  exercises: GymSet[]
  rpe?: number
  notes?: string
  /** Kalori dari jam (kkal); kosong = diperkirakan. */
  kcal?: number
  createdAt: number
  updatedAt: number
}

export type MealSlot = 'pagi' | 'siang' | 'malam' | 'camilan'

/** Satu makanan/minuman yang dimakan. Angka gizi per porsi yang dimakan. */
export interface FoodEntry {
  id: string
  date: ISODate
  meal: MealSlot
  name: string
  /** Porsi, mis. "1 piring", "2 potong". */
  portion?: string
  kcal: number
  proteinG?: number
  carbsG?: number
  fatG?: number
  /** Asal angka: daftar bawaan, foto AI, atau isi sendiri. */
  source: 'daftar' | 'ai' | 'manual'
  createdAt: number
  updatedAt: number
}

export type SessionStatus = 'done' | 'skipped' | 'swapped'

export interface SessionMark {
  date: ISODate
  status: SessionStatus
  note?: string
  updatedAt: number
}

export type Feel = 'segar' | 'biasa' | 'capek' | 'sakit'

export interface Profile {
  name: string
  birthDate: ISODate
  restingHrBaseline: number
  /** Punya jam/band untuk HR istirahat. false = kolom HR disembunyikan, HR istirahat di profil perkiraan. Kosong = true. */
  trackHr?: boolean
  maxHr: number
  easyCap: number
  /** Race yang dituju (lama). Layar membaca race dari rencana aktif: plan().race. */
  raceDate?: ISODate
  raceName?: string
  /** Punya tensimeter: tampilkan input & grafik tensi. Default mati. */
  trackBp: boolean
  /** Nama obat tensi yang diminum rutin (mis. "Amlodipin"); kosong = tidak ada. */
  medName?: string
  /** Tanggal mulai obat saat ini; 7 hari pertama latihan dibuat easy. */
  medStart?: ISODate
  /** Jadwal minum obat, untuk pengingat saat aplikasi dibuka. */
  medSchedule?: MedDose[]
  /** Aturan dari dokter (mis. obat yang harus dihindari), satu per baris. */
  medNotes?: string
  /** Untuk BMI dan batas lingkar perut. */
  sex?: 'm' | 'f'
  heightCm?: number
  /** Sumber rencana. Kosong = profil lama milik Ibnu (preset). */
  plan?: PlanSource
}

export interface MedDose {
  /** "HH:MM" */
  time: string
  label?: string
}

/** Rencana dari preset coach, atau disusun otomatis dari jawaban onboarding. */
export type PlanSource = { kind: 'preset'; id: 'ibnu-ui7k' } | { kind: 'generated'; input: PlanInput }

export interface PlanInput {
  /** Hari pertama rencana. */
  start: ISODate
  /** Jenis latihan: lari saja, gym saja, atau keduanya. Kosong = 'run' bila gymPerWeek 0, selain itu 'both'. */
  focus?: TrainingFocus
  /** 'race' = persiapan race di tanggal tertentu; 'base' = bangun stamina tanpa race. Kosong = race (data lama). */
  goal?: 'race' | 'base'
  raceDate?: ISODate
  raceName?: string
  /** Jarak race, atau jarak tanpa henti yang dituju untuk goal 'base'. */
  raceKm: number
  /** Lama program untuk goal 'base' (minggu). */
  weeks?: number
  /** Hari yang tidak bisa latihan (0 = Minggu ... 6 = Sabtu), mis. hari lembur. */
  blockedDays?: number[]
  /** Lari nonstop terlama saat ini, dalam menit. */
  currentMin: number
  runsPerWeek: 2 | 3
  /** Hari long run: 6 = Sabtu, 0 = Minggu. */
  longDay: 0 | 6
  /** 3–4 hanya untuk focus 'gym'. */
  gymPerWeek: 0 | 1 | 2 | 3 | 4
}

export type TrainingFocus = 'run' | 'gym' | 'both'

export interface ExportFile {
  app: 'pwa-latihan'
  schemaVersion: 1
  exportedAt: string
  profile?: Profile
  runs: RunLog[]
  daily: DailyLog[]
  gym: GymLog[]
  marks: SessionMark[]
  /** Opsional supaya file ekspor lama tetap bisa diimpor. */
  shoes?: Shoe[]
  foods?: FoodEntry[]
}

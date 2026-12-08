// Rencana aktif. Tiap profil punya rencananya sendiri: preset dari coach
// (Ibnu) atau disusun generator dari jawaban onboarding. Semua layar membaca
// lewat plan(), sessionOn() dan weekOf() di sini.

import { today, type ISODate } from '../lib/date'
import type { PlannedSession, PlanWeek, Profile, TrainingFocus } from '../lib/types'
import { GYM, type Exercise } from './gym'
import { focusOfInput, generatePlan } from './generator'
import { IBNU_PLAN, IBNU_PROFILE } from './presets/ibnu'
import { IBNU_BASE_PLAN } from './presets/ibnuBase'

export interface WeekSpec extends PlanWeek {
  longMin?: number
  longKm?: number
  midMin?: number
  midKm?: number
  strides?: number
}

export interface Plan {
  id: string
  /** Nama rencana, mis. "Bangun stamina 5K" atau "Base 5K". */
  name?: string
  /** Race di akhir rencana; kosong = rencana tanpa race. */
  race?: { name: string; date: ISODate; km?: number }
  start: ISODate
  end: ISODate
  weeks: WeekSpec[]
  schedule: PlannedSession[]
  priorityNote: string
  raceTips: string[]
  /** Program gym sendiri; kalau kosong pakai program umum Gym A/B. */
  gym?: Record<'A' | 'B', Exercise[]>
}

/** Profil lama (sebelum ada onboarding) adalah profil Ibnu. */
export const LEGACY_PROFILE = IBNU_PROFILE

let active: Plan = IBNU_PLAN

export function planFor(profile: Profile): Plan {
  const src = profile.plan ?? { kind: 'preset', id: 'ibnu-ui7k' }
  return src.kind === 'generated' ? generatePlan(src.input) : ibnuPlanOn(today())
}

/** Preset Ibnu berganti fase otomatis: sampai race UI Ultra pakai rencana lama, sesudahnya fase base 5K. */
export function ibnuPlanOn(date: ISODate): Plan {
  return date > IBNU_PLAN.end ? IBNU_BASE_PLAN : IBNU_PLAN
}

export function setActivePlan(p: Plan) {
  active = p
}

export function plan(): Plan {
  return active
}

export function sessionOn(date: ISODate): PlannedSession | undefined {
  return active.schedule.find((s) => s.date === date)
}

export function weekOf(date: ISODate): WeekSpec | undefined {
  return active.weeks.find((w) => date >= w.start && date <= w.end)
}

export function gymProgram(w: 'A' | 'B'): Exercise[] {
  return active.gym?.[w] ?? GYM[w]
}

export const MAX_RUNS_PER_WEEK = 3

export const RUN_RULES =
  'Aturan lari: maks 3 lari per minggu, tidak lari 2 hari berturut-turut, dan hari gym/libur tidak diganti lari.'

/** Rencana dari coach (preset Ibnu). Teman yang memakai rencana otomatis tidak punya coach. */
export function hasCoach(profile: Pick<Profile, 'plan'>): boolean {
  return profile.plan?.kind !== 'generated'
}

/** Jenis latihan pengguna: preset coach = lari + gym; rencana otomatis sesuai pilihan onboarding. */
export function focusOf(profile: Pick<Profile, 'plan'>): TrainingFocus {
  return profile.plan?.kind === 'generated' ? focusOfInput(profile.plan.input) : 'both'
}

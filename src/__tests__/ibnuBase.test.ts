import { describe, expect, it } from 'vitest'
import { ibnuPlanOn } from '../data/plan'
import { IBNU_PLAN } from '../data/presets/ibnu'
import { IBNU_BASE_PLAN } from '../data/presets/ibnuBase'
import { addDays, fromISO } from '../lib/date'

const { schedule, weeks } = IBNU_BASE_PLAN
const isRun = (k: string) => k === 'easy' || k === 'long' || k === 'race'

describe('rencana pasca UI Ultra (7 Des 2026 – 14 Mar 2027)', () => {
  it('14 minggu Senin–Minggu tanpa celah', () => {
    expect(weeks).toHaveLength(14)
    expect(schedule).toHaveLength(98)
    weeks.forEach((w, i) => {
      expect(fromISO(w.start).getDay()).toBe(1)
      expect(w.end).toBe(addDays(w.start, 6))
      if (i) expect(w.start).toBe(addDays(weeks[i - 1].end, 1))
    })
  })
  it('maks 3 lari per minggu dan tidak lari 2 hari berturut-turut', () => {
    for (const w of weeks) {
      const runs = schedule.filter((s) => s.date >= w.start && s.date <= w.end && isRun(s.kind))
      expect(runs.length).toBeLessThanOrEqual(3)
    }
    schedule.forEach((s, i) => { if (i && isRun(s.kind)) expect(isRun(schedule[i - 1].kind)).toBe(false) })
  })
  it('minggu 1 hanya 2 lari; tes aerobik Senin 4 Jan dan 1 Feb', () => {
    expect(schedule.filter((s) => s.date <= '2026-12-13' && isRun(s.kind))).toHaveLength(2)
    expect(schedule.find((s) => s.date === '2027-01-04')?.title).toMatch(/Tes aerobik/)
    expect(schedule.find((s) => s.date === '2027-02-01')?.title).toMatch(/Tes aerobik/)
  })
  it('lari utama hanya Sabtu atau hari libur; Rabu ringan di luar freeze; Jumat tidak lari kecuali libur', () => {
    const holidays = ['2026-12-25', '2027-01-01']
    for (const s of schedule.filter((x) => x.kind === 'long')) {
      expect(fromISO(s.date).getDay() === 6 || holidays.includes(s.date), s.date).toBe(true)
    }
    for (const s of schedule.filter((x) => fromISO(x.date).getDay() === 5 && !holidays.includes(x.date))) expect(isRun(s.kind), s.date).toBe(false)
    const wedJan = schedule.find((x) => x.date === '2027-01-06')!
    expect(wedJan.title).toMatch(/ringan/)
    expect(schedule.find((x) => x.date === '2026-12-23')!.km).toBe(5)
  })
  it('preset Ibnu pindah fase otomatis setelah race', () => {
    expect(ibnuPlanOn('2026-12-05')).toBe(IBNU_PLAN)
    expect(ibnuPlanOn('2026-12-07')).toBe(IBNU_BASE_PLAN)
  })
  it('Ramadan: lari setelah berbuka, gym ringan siang, Lebaran tanpa gym', () => {
    const ram = schedule.filter((x) => x.date >= '2027-02-08' && x.date <= '2027-03-07')
    for (const s of ram.filter((x) => x.kind === 'easy' || x.kind === 'long')) expect(s.detail, s.date).toMatch(/berbuka/)
    for (const s of ram.filter((x) => x.kind === 'gymA' || x.kind === 'gymB')) {
      expect(s.title, s.date).toMatch(/ringan/)
      expect(s.detail, s.date).toMatch(/puasa/)
    }
    const lebaran = schedule.filter((x) => x.date >= '2027-03-08' && x.date <= '2027-03-14')
    expect(lebaran.some((x) => x.kind === 'gymA' || x.kind === 'gymB')).toBe(false)
    expect(lebaran.filter((x) => isRun(x.kind))).toHaveLength(1)
    expect(schedule[schedule.length - 1].date).toBe('2027-03-14')
  })
})

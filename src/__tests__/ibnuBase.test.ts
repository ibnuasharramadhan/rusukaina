import { describe, expect, it } from 'vitest'
import { ibnuPlanOn } from '../data/plan'
import { IBNU_PLAN } from '../data/presets/ibnu'
import { IBNU_BASE_PLAN } from '../data/presets/ibnuBase'
import { addDays, fromISO } from '../lib/date'

const { schedule, weeks } = IBNU_BASE_PLAN
const isRun = (k: string) => k === 'easy' || k === 'long' || k === 'race'

describe('rencana pasca UI Ultra (7 Des 2026 – 7 Mar 2027)', () => {
  it('13 minggu Senin–Minggu tanpa celah', () => {
    expect(weeks).toHaveLength(13)
    expect(schedule).toHaveLength(91)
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
  it('minggu 1 hanya 2 lari; tes aerobik Rabu 6 Jan dan 3 Feb', () => {
    expect(schedule.filter((s) => s.date <= '2026-12-13' && isRun(s.kind))).toHaveLength(2)
    expect(schedule.find((s) => s.date === '2027-01-06')?.title).toMatch(/Tes aerobik/)
    expect(schedule.find((s) => s.date === '2027-02-03')?.title).toMatch(/Tes aerobik/)
  })
  it('preset Ibnu pindah fase otomatis setelah race', () => {
    expect(ibnuPlanOn('2026-12-05')).toBe(IBNU_PLAN)
    expect(ibnuPlanOn('2026-12-07')).toBe(IBNU_BASE_PLAN)
  })
})

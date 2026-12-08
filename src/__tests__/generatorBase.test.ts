import { describe, expect, it } from 'vitest'
import { generatePlan, gymDays, weekLayout } from '../data/generator'
import { addDays, fromISO } from '../lib/date'
import type { PlanInput } from '../lib/types'

const base: PlanInput = {
  start: '2026-12-09', goal: 'base', raceKm: 5, weeks: 12,
  currentMin: 20, runsPerWeek: 3, longDay: 6, gymPerWeek: 2,
}
const RUN = new Set(['easy', 'long', 'race'])

describe('generator rencana tanpa race (bangun stamina)', () => {
  const combos: Partial<PlanInput>[] = [
    {}, { weeks: 8 }, { weeks: 16, raceKm: 10 }, { runsPerWeek: 2, longDay: 0 },
    { blockedDays: [2, 4] }, { blockedDays: [1, 2, 3], gymPerWeek: 1 }, { currentMin: 5 },
  ]

  it.each(combos)('aturan terpenuhi: %o', (o) => {
    const input = { ...base, ...o }
    const p = generatePlan(input)
    expect(p.race).toBeUndefined()
    expect(p.name).toBe(`Bangun stamina ${input.raceKm}K`)
    expect(p.weeks.length).toBe(input.weeks)
    expect(p.schedule[0].date).toBe(input.start)
    expect(p.schedule.some((s) => s.kind === 'race')).toBe(false)
    for (let i = 1; i < p.schedule.length; i++) {
      expect(p.schedule[i].date).toBe(addDays(p.schedule[i - 1].date, 1))
      expect(RUN.has(p.schedule[i].kind) && RUN.has(p.schedule[i - 1].kind), p.schedule[i].date).toBe(false)
    }
    const blocked = new Set(input.blockedDays ?? [])
    for (const s of p.schedule) {
      if (blocked.has(fromISO(s.date).getDay())) expect(s.kind, s.date).toBe('rest')
    }
    // Minggu terakhir berisi tes target.
    const last = p.schedule.filter((s) => s.kind === 'long').pop()!
    expect(last.title).toContain('tanpa henti')
    expect(last.km).toBe(input.raceKm)
  })

  it('mulai lari-jalan untuk pemula (<15 menit)', () => {
    const p = generatePlan({ ...base, currentMin: 5 })
    const first = p.schedule.find((s) => RUN.has(s.kind))!
    expect(first.title).toMatch(/Lari-jalan/)
  })

  it('jumlah minggu dibatasi 6–16', () => {
    expect(generatePlan({ ...base, weeks: 2 }).weeks.length).toBe(6)
    expect(generatePlan({ ...base, weeks: 40 }).weeks.length).toBe(16)
  })

  it('hari sibuk tidak dipakai lari atau gym', () => {
    const l = weekLayout({ runsPerWeek: 3, longDay: 6, gymPerWeek: 2, blockedDays: [2, 4] })
    expect([...l.runs, ...l.gym].some((d) => d === 2 || d === 4)).toBe(false)
    expect(l.runs[l.runs.length - 1]).toBe(6)
  })
})

describe('generator rencana khusus gym / khusus lari', () => {
  const gymIn: PlanInput = { ...base, focus: 'gym', gymPerWeek: 3, weeks: 8 }

  it.each([2, 3, 4] as const)('gym %ix seminggu: tanpa lari, A/B bergantian, jumlah sesuai', (per) => {
    const p = generatePlan({ ...gymIn, gymPerWeek: per })
    expect(p.schedule.some((s) => RUN.has(s.kind))).toBe(false)
    expect(p.weeks).toHaveLength(8)
    const gyms = p.schedule.filter((s) => s.kind === 'gymA' || s.kind === 'gymB')
    for (let i = 1; i < gyms.length; i++) expect(gyms[i].kind).not.toBe(gyms[i - 1].kind)
    for (const w of p.weeks.slice(1)) expect(p.schedule.filter((s) => s.date >= w.start && s.date <= w.end && s.kind.startsWith('gym')).length).toBe(per)
    expect(p.name).toContain('gym')
  })

  it('gym: hari sibuk dilewati, minggu ke-4 deload', () => {
    const p = generatePlan({ ...gymIn, blockedDays: [1, 3] })
    for (const s of p.schedule) if ([1, 3].includes(fromISO(s.date).getDay())) expect(s.kind).toBe('rest')
    expect(p.weeks[3].deload).toBe(true)
    expect(p.schedule.find((s) => s.date >= p.weeks[3].start && s.kind.startsWith('gym'))!.detail).toMatch(/Deload/)
  })

  it('khusus lari: tidak ada sesi gym', () => {
    const p = generatePlan({ ...base, focus: 'run', gymPerWeek: 0 })
    expect(p.schedule.some((s) => s.kind === 'gymA' || s.kind === 'gymB')).toBe(false)
    expect(p.schedule.some((s) => RUN.has(s.kind))).toBe(true)
  })

  it('hari gym tidak berurutan bila memungkinkan', () => {
    expect(gymDays(3)).toEqual([1, 3, 5])
    expect(gymDays(3, [3])).toEqual([1, 4, 6])
    expect(gymDays(2, [1, 4])).toEqual([2, 5])
    expect(gymDays(4)).toHaveLength(4)
  })
})

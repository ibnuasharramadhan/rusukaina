import { describe, expect, it } from 'vitest'
import { dayReadiness } from '../lib/body'
import { hasCheckin } from '../lib/meds'
import type { DailyLog, Profile } from '../lib/types'

const friend: Profile = { name: 'Rina', birthDate: '1995-03-10', restingHrBaseline: 70, trackHr: false, maxHr: 186, easyCap: 146, trackBp: false }
const day = (x: Partial<DailyLog>): DailyLog => ({ date: '2026-12-08', updatedAt: 1, ...x })

describe('cek pagi tanpa jam/band dan tanpa tensi', () => {
  it('rasa badan segar saja sudah cukup untuk lampu hijau', () => {
    const r = dayReadiness(friend, [day({ feel: 'segar' })], '2026-12-08')
    expect(r.level).toBe('green')
    expect(r.canTrain).toBe(true)
    expect(r.noStrides).toBe(false)
  })
  it('capek = kuning, tidak enak badan = merah', () => {
    expect(dayReadiness(friend, [day({ feel: 'capek' })], '2026-12-08').level).toBe('yellow')
    const r = dayReadiness(friend, [day({ feel: 'sakit', sleepHours: 8 })], '2026-12-08')
    expect(r.level).toBe('red')
    expect(r.canTrain).toBe(false)
  })
  it('HR istirahat diabaikan bila tidak punya jam', () => {
    expect(dayReadiness(friend, [day({ restingHr: 95, sleepHours: 8 })], '2026-12-08').level).toBe('green')
  })
  it('rasa badan dihitung sebagai cek pagi', () => {
    expect(hasCheckin(day({ feel: 'biasa', medDoses: [] }))).toBe(true)
  })
  it('tensimeter dipakai tapi belum diukur: rasa badan tidak menggantikan tensi', () => {
    const r = dayReadiness({ ...friend, trackBp: true, medName: 'Amlodipin' }, [day({ feel: 'segar' })], '2026-12-08')
    expect(r.level).not.toBe('green')
  })
})

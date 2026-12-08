import { describe, expect, it } from 'vitest'
import { parseNum } from '../components/inputs'
import { isTimed, searchExercises } from '../data/exerciseLibrary'
import { gymSummary } from '../data/gym'
import { formatSets, lastFor, setsOf, startingSets, summarize } from '../lib/gymSets'
import type { GymLog } from '../lib/types'

describe('angka dengan koma atau titik', () => {
  it('parseNum menerima koma, titik, dan teks setengah jadi', () => {
    expect(parseNum('12,5')).toBe(12.5)
    expect(parseNum('12.5')).toBe(12.5)
    expect(parseNum('12,')).toBe(12)
    expect(parseNum(',')).toBeUndefined()
    expect(parseNum('')).toBeUndefined()
  })
})

describe('set gym fleksibel', () => {
  const log = (date: string, sets: GymLog['exercises']): GymLog => ({ id: date, date, workout: 'B', exercises: sets, createdAt: 0, updatedAt: 0 })
  it('ringkasan: jumlah set selesai dan beban terberat', () => {
    const g = summarize('Shoulder press', [{ kg: 25, reps: 10, done: true }, { kg: 30, reps: 8, done: true }, { kg: 35, reps: 5, done: false }])
    expect(g.setsDone).toBe(2)
    expect(g.weightKg).toBe(30)
  })
  it('catatan lama tanpa detail set tetap terbaca', () => {
    expect(setsOf({ exercise: 'Chest press', weightKg: 30, setsDone: 3 })).toEqual([{ kg: 30, done: true }, { kg: 30, done: true }, { kg: 30, done: true }])
  })
  it('format set: beban × repetisi, dikelompokkan per beban', () => {
    expect(formatSets([{ kg: 30, reps: 10 }, { kg: 30, reps: 10 }, { kg: 30, reps: 8 }])).toBe('30 kg × 10, 10, 8')
    expect(formatSets([{ kg: 12.5, reps: 10 }, { kg: 15, reps: 8 }])).toBe('12,5 kg × 10 · 15 kg × 8')
    expect(formatSets([{ sec: 30 }, { sec: 25 }])).toBe('30", 25"')
  })
  it('sesi baru menyalin set terakhir gerakan itu, dari sesi mana pun', () => {
    const gym = [
      log('2026-12-01', [{ exercise: 'Shoulder press', setsDone: 2, weightKg: 30, sets: [{ kg: 30, reps: 10, done: true }, { kg: 30, reps: 9, done: true }] }]),
      log('2026-11-20', [{ exercise: 'shoulder press', setsDone: 3, weightKg: 25 }]),
    ]
    const last = lastFor(gym, 'Shoulder press', '2026-12-08')
    expect(last.map((x) => x.date)).toEqual(['2026-12-01', '2026-11-20'])
    expect(startingSets(last[0].sets, 3, false)).toEqual([{ kg: 30, reps: 10, done: false }, { kg: 30, reps: 9, done: false }])
    expect(startingSets(last[1].sets, 3, false)[0]).toEqual({ kg: 25, reps: 10, done: false })
    expect(startingSets(undefined, 2, true)).toEqual([{ sec: 30, done: false }, { sec: 30, done: false }])
  })
  it('ringkasan riwayat memakai repetisi kalau ada', () => {
    const g = log('2026-12-07', [summarize('Shoulder press', [{ kg: 30, reps: 10, done: true }, { kg: 30, reps: 10, done: true }])])
    expect(gymSummary(g)).toBe('1 latihan: Shoulder press 30 kg × 10, 10')
  })
})

describe('daftar gerakan', () => {
  it('pencarian memuat gerakan yang pernah dicatat di atas', () => {
    const r = searchExercises('row', ['Bent-over row (barbel)', 'Row kabel custom'])
    expect(r.slice(0, 2).map((e) => e.name).sort()).toEqual(['Bent-over row (barbel)', 'Row kabel custom'])
    expect(r.some((e) => e.name === 'Seated row')).toBe(true)
  })
  it('gerakan tahan dicatat dalam detik', () => {
    expect(isTimed('Plank')).toBe(true)
    expect(isTimed('Wall sit')).toBe(true)
    expect(isTimed('Leg press')).toBe(false)
  })
})

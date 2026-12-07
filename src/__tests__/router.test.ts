import { describe, expect, it } from 'vitest'
import { parseHash } from '../lib/router'

describe('router 4 tab', () => {
  it('rute baru dikenali', () => {
    expect(parseHash('#/latihan?v=riwayat').route).toBe('latihan')
    expect(parseHash('#/kesehatan').route).toBe('kesehatan')
    expect(parseHash('').route).toBe('beranda')
  })
  it('alamat lama tetap jalan', () => {
    expect(parseHash('#/hari-ini').route).toBe('beranda')
    const j = parseHash('#/jadwal')
    expect([j.route, j.params.get('v')]).toEqual(['latihan', 'jadwal'])
    const p = parseHash('#/progres')
    expect([p.route, p.params.get('v')]).toEqual(['latihan', 'progres'])
    expect(parseHash('#/info').route).toBe('saya')
  })
  it('tensi & makan pindah ke Kesehatan, parameter lain ikut', () => {
    const h = parseHash('#/catat?tab=harian&date=2026-12-07')
    expect([h.route, h.params.get('tab'), h.params.get('date')]).toEqual(['kesehatan', 'tensi', '2026-12-07'])
    expect(parseHash('#/catat?tab=makan').params.get('tab')).toBe('makan')
    expect(parseHash('#/catat?tab=gym&w=B').route).toBe('catat')
  })
})

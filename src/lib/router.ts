import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { withViewTransition } from './motion'

export type Route = 'beranda' | 'latihan' | 'catat' | 'kesehatan' | 'saya' | 'mulai'
const ROUTES: Route[] = ['beranda', 'latihan', 'catat', 'kesehatan', 'saya', 'mulai']

/** Alamat lama (sebelum revamp 4 tab) tetap jalan: bookmark, notifikasi, dan link Strava. */
const ALIASES: Record<string, [Route, Record<string, string>]> = {
  'hari-ini': ['beranda', {}],
  jadwal: ['latihan', { v: 'jadwal' }],
  progres: ['latihan', { v: 'progres' }],
  info: ['saya', {}],
}

/** Router hash sederhana: "#/catat?tab=gym&date=2026-10-05". Hash dipakai supaya jalan di hosting statis mana pun. */
export function parseHash(hash: string): { route: Route; params: URLSearchParams } {
  const [path, query = ''] = hash.replace(/^#\/?/, '').split('?')
  const params = new URLSearchParams(query)
  const alias = ALIASES[path]
  if (alias) {
    const [route, extra] = alias
    for (const [k, v] of Object.entries(extra)) params.set(k, v)
    return { route, params }
  }
  // Tensi & makan sekarang tinggal di tab Kesehatan.
  const tab = params.get('tab')
  if (path === 'catat' && (tab === 'harian' || tab === 'makan')) {
    params.set('tab', tab === 'harian' ? 'tensi' : 'makan')
    return { route: 'kesehatan', params }
  }
  const route = (ROUTES as string[]).includes(path) ? (path as Route) : 'beranda'
  return { route, params }
}

export function useHashRoute() {
  const [loc, setLoc] = useState(() => parseHash(location.hash))
  const current = useRef(loc.route)
  useEffect(() => {
    const on = () => {
      const next = parseHash(location.hash)
      const apply = () => {
        flushSync(() => setLoc(next))
        window.scrollTo(0, 0)
      }
      // Pindah halaman = transisi geser ke kiri/kanan; perubahan di halaman yang sama (mis. tab Lari/Gym) langsung saja.
      const from = current.current
      current.current = next.route
      if (from === next.route) return apply()
      withViewTransition(apply, ROUTES.indexOf(next.route) > ROUTES.indexOf(from) ? 'forward' : 'back')
    }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return loc
}

export function href(route: Route, params?: Record<string, string>): string {
  const q = params ? `?${new URLSearchParams(params)}` : ''
  return `#/${route}${q}`
}

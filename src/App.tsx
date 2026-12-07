import { useState } from 'react'
import { CatatSheet } from './components/CatatSheet'
import { Icon, type IconName } from './components/icons'
import { UpdatePrompt } from './components/UpdatePrompt'
import { href, useHashRoute, type Route } from './lib/router'
import { useData } from './lib/store'
import { Onboarding } from './pages/Onboarding'
import { Log } from './pages/Log'
import { Kesehatan } from './pages/Kesehatan'
import { Latihan } from './pages/Latihan'
import { Saya } from './pages/Saya'
import { Today } from './pages/Today'

const NAV: { route: Route; label: string; icon: IconName }[] = [
  { route: 'beranda', label: 'Beranda', icon: 'home' },
  { route: 'latihan', label: 'Latihan', icon: 'route' },
  { route: 'kesehatan', label: 'Kesehatan', icon: 'heart' },
  { route: 'saya', label: 'Saya', icon: 'user' },
]

function Skeleton() {
  return (
    <div className="page" aria-busy="true" aria-label="Memuat">
      <div className="skel" style={{ height: 64 }} />
      <div className="skel" style={{ height: 150 }} />
      <div className="skel" style={{ height: 190 }} />
    </div>
  )
}

export function App() {
  const { ready, needsOnboarding } = useData()
  const { route, params } = useHashRoute()
  const [sheet, setSheet] = useState(false)
  const onboarding = ready && (needsOnboarding || route === 'mulai')
  const tab = (n: (typeof NAV)[number]) => (
    <a key={n.route} href={href(n.route)} className={route === n.route ? 'on' : ''} aria-current={route === n.route ? 'page' : undefined}>
      <span className="ti"><Icon name={n.icon} size={22} /></span>
      <span>{n.label}</span>
    </a>
  )
  return (
    <div className="app">
      <main key={route} className="route">
        {!ready ? <Skeleton />
          : onboarding ? <Onboarding />
          : route === 'latihan' ? <Latihan params={params} />
          : route === 'catat' ? <Log params={params} />
          : route === 'kesehatan' ? <Kesehatan params={params} />
          : route === 'saya' ? <Saya />
          : <Today />}
      </main>
      {!onboarding && <nav className="tabbar" aria-label="Navigasi utama">
        {NAV.slice(0, 2).map(tab)}
        <button className={`fab ${sheet || route === 'catat' ? 'on' : ''}`} onClick={() => setSheet(true)} aria-haspopup="dialog">
          <span className="ti"><Icon name="plus" size={24} /></span>
          <span>Catat</span>
        </button>
        {NAV.slice(2).map(tab)}
      </nav>}
      {sheet && <CatatSheet onClose={() => setSheet(false)} />}
      <UpdatePrompt />
    </div>
  )
}

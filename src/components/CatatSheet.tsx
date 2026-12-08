import { useEffect, useState } from 'react'
import { focusOf, hasCoach, sessionOn } from '../data/plan'
import { today } from '../lib/date'
import { href } from '../lib/router'
import { useData } from '../lib/store'
import { Icon, type IconName } from './icons'
import { PasteImport } from './PasteImport'

type Item = { label: string; sub: string; icon: IconName; tone: string; to: string }

/** Tombol + di tab bar: satu tempat untuk semua jenis pencatatan. */
export function CatatSheet({ onClose }: { onClose: () => void }) {
  const { profile } = useData()
  const [paste, setPaste] = useState(false)
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    addEventListener('keydown', esc)
    return () => removeEventListener('keydown', esc)
  }, [onClose])

  const focus = focusOf(profile)
  const planned = sessionOn(today())
  const gymW = planned?.kind === 'gymB' ? 'B' : 'A'
  const items: Item[] = [
    ...(focus === 'gym' ? [] : [{ label: 'Lari / jalan', sub: 'Ketik, atau impor file jam', icon: 'route' as const, tone: 'run', to: href('catat', { tab: 'lari' }) }]),
    ...(focus === 'run' ? [] : [{ label: 'Gym', sub: `Gym ${gymW}, beban dari sesi lalu`, icon: 'dumbbell' as const, tone: 'gym', to: href('catat', { tab: 'gym', w: gymW }) }]),
    ...(focus === 'gym' ? [{ label: 'Jalan / kardio', sub: 'Jalan kaki, treadmill, sepeda', icon: 'route' as const, tone: 'walk', to: href('catat', { tab: 'lari', type: 'walk' }) }] : []),
    { label: profile.trackBp ? 'Tensi & HR' : profile.trackHr === false ? 'Cek pagi' : 'HR & tidur', sub: profile.trackBp ? 'Pagi / malam' : profile.trackHr === false ? 'Tidur, rasa badan' : 'HR istirahat, tidur', icon: 'heart', tone: 'bp', to: href('kesehatan', { tab: 'tensi' }) },
    { label: 'Makan', sub: 'Pilih menu atau foto (AI)', icon: 'food', tone: 'food', to: href('kesehatan', { tab: 'makan' }) },
    ...(profile.medName ? [{ label: 'Obat', sub: 'Centang dosis hari ini', icon: 'pill' as const, tone: 'med', to: href('kesehatan', { tab: 'tensi' }) }] : []),
    { label: 'Berat & perut', sub: 'Komposisi tubuh', icon: 'scale', tone: 'body', to: href('kesehatan', { tab: 'tubuh' }) },
  ]

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet catat-sheet" role="dialog" aria-modal="true" aria-label="Catat apa?" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-h">
          <h2>Catat apa?</h2>
          <button className="link" onClick={onClose}>Tutup</button>
        </div>
        <div className="catat-grid">
          {items.map((x) => (
            <a key={x.label} href={x.to} className={`catat-opt t-${x.tone}`} onClick={onClose}>
              <span className="co-i"><Icon name={x.icon} size={20} /></span>
              <b>{x.label}</b>
              <span className="small muted">{x.sub}</span>
            </a>
          ))}
        </div>
        {!hasCoach(profile) ? null : paste ? (
          <div className="catat-paste">
            <b>Tempel dari coach</b>
            <PasteImport autoFocus />
          </div>
        ) : (
          <button className="catat-paste-btn" onClick={() => setPaste(true)}>
            <Icon name="paste" size={18} /> <span><b>Dari coach?</b> Tempel teks JSON, langsung terimpor.</span>
          </button>
        )}
      </div>
    </div>
  )
}

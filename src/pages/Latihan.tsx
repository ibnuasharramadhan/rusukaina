import { useState } from 'react'
import { ShareSheet } from '../components/ShareSheet'
import { Icon } from '../components/icons'
import { Card, PageHeader, Segmented } from '../components/ui'
import { gymSummary } from '../data/gym'
import { focusOf, plan, weekOf } from '../data/plan'
import { formatDate, today } from '../lib/date'
import { deleteGym, deleteRun } from '../lib/db'
import { formatDuration, formatPace, paceSecPerKm } from '../lib/pace'
import { href } from '../lib/router'
import { useData } from '../lib/store'
import type { RunLog } from '../lib/types'
import { DeleteBtn, FileImport, TYPE_LABEL } from './Log'
import { Progress } from './Progress'
import { Schedule } from './Schedule'

type View = 'jadwal' | 'riwayat' | 'progres'

/** Tab Latihan: jadwal, riwayat (lari, jalan, gym jadi satu), dan grafik progres. */
export function Latihan({ params }: { params: URLSearchParams }) {
  const v = params.get('v')
  const view: View = v === 'riwayat' || v === 'progres' ? v : 'jadwal'
  const setView = (x: View) => { location.hash = href('latihan', { v: x }) }
  const t = today()
  const no = weekOf(t)?.no
  const p = plan()
  const weeks = p.weeks.length
  return (
    <div className="page">
      <PageHeader eyebrow={no ? `Minggu ${no} dari ${weeks}${p.name ? ` · ${p.name}` : ''}` : t > p.end ? 'Program selesai' : 'Program belum mulai'} title="Latihan" />
      <Segmented<View> value={view} onChange={setView} options={[{ value: 'jadwal', label: 'Jadwal' }, { value: 'riwayat', label: 'Riwayat' }, { value: 'progres', label: 'Progres' }]} />
      {view === 'jadwal' && <Schedule />}
      {view === 'riwayat' && <History />}
      {view === 'progres' && <Progress />}
    </div>
  )
}

type Row =
  | { kind: 'run'; key: string; date: string; run: RunLog }
  | { kind: 'gym'; key: string; date: string; id: string; title: string; sub: string }

type Filter = 'semua' | 'lari' | 'jalan' | 'gym'
const BULAN_PANJANG = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
const monthLabel = (d: string) => `${BULAN_PANJANG[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}`

function History() {
  const { runs, walks, gym, profile, refresh, strava, stravaBusy, syncStrava } = useData()
  const [sharing, setSharing] = useState<RunLog | null>(null)
  const [limit, setLimit] = useState(20)
  const [filter, setFilter] = useState<Filter>('semua')
  const focus = focusOf(profile)
  const all = [...runs, ...walks]
  const allRows: Row[] = [
    ...all.map((r): Row => ({ kind: 'run', key: r.id, date: r.date + (r.time ?? ''), run: r })),
    ...gym.map((g): Row => ({ kind: 'gym', key: g.id, date: g.date + '~', id: g.id, title: `Gym ${g.workout}${g.rpe ? ` · RPE ${g.rpe}` : ''}`, sub: gymSummary(g) })),
  ].sort((a, b) => b.date.localeCompare(a.date))
  const rows = allRows.filter((x) => filter === 'semua' || (filter === 'gym' ? x.kind === 'gym' : x.kind === 'run' && (x.run.type === 'walk') === (filter === 'jalan')))
  const filters = ([
    ['semua', 'Semua', allRows.length],
    ['lari', 'Lari', runs.length],
    ['jalan', 'Jalan', walks.length],
    ['gym', 'Gym', gym.length],
  ] as const).filter(([k, , n]) => k === 'semua' || n > 0)
  // Ringkasan per bulan untuk judul pemisah.
  const monthSum = (m: string) => {
    const r = runs.filter((x) => x.date.startsWith(m)), g = gym.filter((x) => x.date.startsWith(m)), w = walks.filter((x) => x.date.startsWith(m))
    return [r.length && `${r.length} lari ${r.reduce((a, x) => a + x.distanceKm, 0).toFixed(1).replace('.', ',')} km`, g.length && `${g.length} gym`, w.length && `${w.length} jalan`].filter(Boolean).join(' · ')
  }
  const importCard = focus !== 'gym' || runs.length > 0

  return (
    <>
      <Card title="Riwayat">
        {filters.length > 2 && (
          <div className="chips" role="group" aria-label="Saring riwayat">
            {filters.map(([k, l, n]) => <button key={k} type="button" className={`chip-btn ${filter === k ? 'on' : ''}`} aria-pressed={filter === k} onClick={() => { setFilter(k); setLimit(20) }}>{l} <span className="num">{n}</span></button>)}
          </div>
        )}
        {!rows.length && <p className="muted">Belum ada latihan tercatat. Tekan tombol + untuk mencatat.</p>}
        <ul className="history">
          {rows.slice(0, limit).map((x, i, arr) => {
            const m = x.date.slice(0, 7)
            const head = i === 0 || arr[i - 1].date.slice(0, 7) !== m
              ? <li key={`m-${m}`} className="h-month"><b>{monthLabel(x.date)}</b><span className="muted small">{monthSum(m)}</span></li>
              : null
            if (x.kind === 'gym') return [head, (
              <li key={x.key}>
                <span className="h-ic gym"><Icon name="dumbbell" size={18} /></span>
                <div className="grow">
                  <b>{formatDate(x.date.slice(0, 10), true)}</b> · {x.title}
                  <div className="muted small">{x.sub}</div>
                </div>
                <a className="link" href={href('catat', { tab: 'gym', id: x.id })}>Ubah</a>
                <DeleteBtn onConfirm={async () => { await deleteGym(x.id); await refresh() }} />
              </li>
            )]
            const r = x.run
            const walk = r.type === 'walk'
            return [head, (
              <li key={x.key}>
                <span className={`h-ic ${walk ? 'walk' : 'run'}`}><Icon name={walk ? 'walk' : 'route'} size={18} /></span>
                <div className="grow">
                  <b>{formatDate(r.date, true)}</b> · {TYPE_LABEL[r.type]} · {String(r.distanceKm).replace('.', ',')} km · {formatDuration(r.durationSec)}
                  <div className="muted small">
                    Pace {formatPace(paceSecPerKm(r.distanceKm, r.durationSec))} · HR {r.avgHr ?? '–'}/{r.maxHr ?? '–'}
                    {r.avgHr && r.avgHr > profile.easyCap && r.type !== 'race' && !walk ? ' · di atas batas easy' : ''}
                  </div>
                </div>
                <button className="icon-btn" aria-label="Bagikan" title="Bagikan" onClick={() => setSharing(r)}><Icon name="share" size={18} /></button>
                <a className="link" href={href('catat', { tab: 'lari', id: r.id })}>Ubah</a>
                <DeleteBtn onConfirm={async () => { await deleteRun(r.id); await refresh() }} />
              </li>
            )]
          })}
        </ul>
        {rows.length > limit && <button className="btn block" onClick={() => setLimit(limit + 30)}>Tampilkan lebih banyak ({rows.length - limit} lagi)</button>}
      </Card>
      {importCard && (
        <Card title="Impor dari jam" action={strava ? <button className="link small" onClick={syncStrava} disabled={stravaBusy}>{stravaBusy ? 'Menyinkronkan…' : 'Sinkron Strava'}</button> : undefined}>
          <FileImport existing={all} onDone={refresh} />
        </Card>
      )}
      {sharing && <ShareSheet run={sharing} onClose={() => setSharing(null)} />}
    </>
  )
}

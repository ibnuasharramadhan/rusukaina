import { useState } from 'react'
import { BodyCard } from '../components/BodyCard'
import { DailyForm } from '../components/DailyForm'
import { FoodSection } from '../components/FoodLog'
import { Card, Field, LevelBadge, PageHeader, Segmented } from '../components/ui'
import { dayReadiness } from '../lib/body'
import { formatDate, today } from '../lib/date'
import { deleteDaily } from '../lib/db'
import { href } from '../lib/router'
import { useData } from '../lib/store'
import { DeleteBtn } from './Log'
import { HealthCharts } from './Progress'
import { MedsCard } from './Today'

type Tab = 'tensi' | 'makan' | 'tubuh'

/** Tab Kesehatan: tensi/HR + obat, makan, dan komposisi tubuh di satu tempat. */
export function Kesehatan({ params }: { params: URLSearchParams }) {
  const { profile } = useData()
  const p = params.get('tab')
  const tab: Tab = p === 'makan' || p === 'tubuh' ? p : 'tensi'
  const setTab = (x: Tab) => { location.hash = href('kesehatan', { tab: x }) }
  return (
    <div className="page">
      <PageHeader eyebrow={profile.trackBp ? 'Tensi, obat, makan, tubuh' : profile.trackHr === false ? 'Cek pagi, makan, tubuh' : 'HR, makan, tubuh'} title="Kesehatan" />
      <Segmented<Tab> value={tab} onChange={setTab} options={[
        { value: 'tensi', label: profile.trackBp ? 'Tensi & HR' : profile.trackHr === false ? 'Cek pagi' : 'HR & tidur' }, { value: 'makan', label: 'Makan' }, { value: 'tubuh', label: 'Tubuh' },
      ]} />
      {tab === 'tensi' && <TensiTab key={params.toString()} params={params} />}
      {tab === 'makan' && <FoodSection key={params.toString()} params={params} />}
      {tab === 'tubuh' && <BodyCard />}
    </div>
  )
}

function TensiTab({ params }: { params: URLSearchParams }) {
  const { profile, daily, refresh } = useData()
  const t = today()
  const d = daily.find((x) => x.date === t)
  return (
    <>
      {profile.medName && !!profile.medSchedule?.length && <MedsCard profile={profile} d={d} t={t} onSaved={refresh} />}
      <DailySection params={params} middle={<HealthCharts />} />
    </>
  )
}

function DailySection({ params, middle }: { params: URLSearchParams; middle?: React.ReactNode }) {
  const { daily, profile, refresh } = useData()
  const [date, setDate] = useState(params.get('date') ?? today())
  const [limit, setLimit] = useState(14)
  return (
    <>
      <Card title={profile.trackBp ? 'Tensi, HR istirahat, tidur' : profile.trackHr === false ? 'Tidur & rasa badan' : 'HR istirahat & tidur'}>
        <Field label="Tanggal"><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        <DailyForm key={date} date={date} />
      </Card>
      {middle}
      <Card title="Riwayat harian">
        {!daily.length && <p className="muted">Belum ada catatan.</p>}
        <ul className="history">
          {[...daily].reverse().slice(0, limit).map((d) => {
            const r = dayReadiness(profile, daily, d.date)
            return (
              <li key={d.date}>
                <div className="grow">
                  <b>{formatDate(d.date, true)}</b>{profile.trackBp && ` · ${[d.sys && d.dia ? `${d.sys}/${d.dia}` : null, d.sysPm && d.diaPm ? `malam ${d.sysPm}/${d.diaPm}` : null].filter(Boolean).join(' · ') || '–'}`} {d.restingHr != null && ` · HR ${d.restingHr}`}{d.feel && ` · ${d.feel === 'sakit' ? 'tidak enak badan' : d.feel}`}
                  {d.sleepHours != null && ` · tidur ${d.sleepHours} j`}
                  {d.dizzy && ' · pusing'}{d.dryCough && ' · batuk kering'}
                  {!!d.painAreas?.length && ` · nyeri ${d.painAreas.join(', ').toLowerCase()}${d.painScore ? ` ${d.painScore}/10` : ''}`}
                  <div><LevelBadge level={r.level} /></div>
                </div>
                <button className="link" onClick={() => { setDate(d.date); scrollTo({ top: 0, behavior: 'smooth' }) }}>Ubah</button>
                <DeleteBtn onConfirm={async () => { await deleteDaily(d.date); await refresh() }} />
              </li>
            )
          })}
        </ul>
        {daily.length > limit && <button className="btn block" onClick={() => setLimit(limit + 30)}>Tampilkan lebih banyak ({daily.length - limit} lagi)</button>}
      </Card>
    </>
  )
}


import { BarChart, LineChart } from '../components/charts'
import { Card, Stat } from '../components/ui'
import { focusOf, weekOf } from '../data/plan'
import { gymVolume } from '../lib/gymSets'
import { addDays, formatDate, mondayOf, today } from '../lib/date'
import { formatPace, metersPerBeat, paceSecPerKm } from '../lib/pace'
import { adherence, bpAverage, weekStats } from '../lib/stats'
import { useData } from '../lib/store'
import { dayBp } from '../lib/bp'

const C = { s1: 'var(--series-1)', s2: 'var(--series-2)' }

/** Grafik latihan (tab Latihan › Progres). */
export function Progress() {
  const { runs, walks, gym, marks, profile } = useData()
  const t = today()
  const ws = weekStats(runs, gym, marks, walks)
  const currentNo = weekOf(t)?.no
  const easy = runs.filter((r) => r.type !== 'race')
  const totalKm = runs.reduce((a, r) => a + r.distanceKm, 0)
  const { planned, done } = adherence(runs, gym, marks, t, walks)
  const withHr = easy.filter((r) => r.avgHr)
  const focus = focusOf(profile)
  const showRun = focus !== 'gym' || runs.length > 0
  const showGym = focus !== 'run' || gym.length > 0
  // Grafik per minggu kalender (12 minggu terakhir), supaya riwayat sebelum rencana sekarang tetap terlihat.
  const cal = Array.from({ length: 12 }, (_, i) => { const start = addDays(mondayOf(t), (i - 11) * 7); return { start, end: addDays(start, 6), label: formatDate(start) } })
  const calVol = cal.map((w) => ({ ...w, value: gym.filter((g) => g.date >= w.start && g.date <= w.end).reduce((a, g) => a + gymVolume(g), 0) }))
  const calKm = cal.map((w) => ({ ...w, value: Math.round(runs.filter((r) => r.date >= w.start && r.date <= w.end).reduce((a, r) => a + r.distanceKm, 0) * 10) / 10 }))

  return (
    <>
      <div className="stats grid4">
        {showRun && <Stat label="Total jarak" value={`${totalKm.toFixed(1).replace('.', ',')} km`} sub={`${runs.length} lari`} />}
        {showGym && <Stat label="Sesi gym" value={gym.length} />}
        {focus === 'gym' && <Stat label="Volume gym" value={`${(gym.reduce((a, g) => a + gymVolume(g), 0) / 1000).toFixed(1).replace('.', ',')} ton`} sub="kg × repetisi" />}
        <Stat label="Konsistensi" value={planned ? `${Math.round((done / planned) * 100)}%` : '–'} sub={`${done}/${planned} sesi`} />
        <Stat label="Jalan kaki" value={`${walks.reduce((a, r) => a + r.distanceKm, 0).toFixed(1).replace('.', ',')} km`} sub={`${walks.length} kali`} />
      </div>

      {showRun && <>
      <Card title="Pace lari (/km)">
        <p className="muted small">Makin atas makin cepat. Pace easy akan turun sendiri dalam 6–10 minggu kalau HR dijaga.</p>
        <LineChart
          invert
          yFormat={(v) => formatPace(v)}
          series={[{ name: 'Pace', color: C.s1, points: runs.map((r) => ({ x: r.date, y: paceSecPerKm(r.distanceKm, r.durationSec)! })) }]}
        />
      </Card>

      <Card title="HR rata-rata saat lari">
        <LineChart
          series={[{ name: 'HR rata-rata', color: C.s1, points: withHr.map((r) => ({ x: r.date, y: r.avgHr! })) }]}
          refs={[{ y: profile.easyCap, label: String(profile.easyCap), tone: 'warn' }]}
        />
      </Card>

      <Card title="Efisiensi aerobik">
        <p className="muted small">Meter per detak jantung (jarak ÷ total detak). Naik = stamina membaik: lebih jauh dengan detak yang sama.</p>
        <LineChart
          yFormat={(v) => v.toFixed(3).replace('.', ',')}
          series={[{ name: 'm/detak', color: C.s1, points: withHr.map((r) => ({ x: r.date, y: metersPerBeat(r.distanceKm, r.durationSec, r.avgHr!)! })) }]}
        />
      </Card>

      </>}

      <Card title="Sesi selesai per minggu">
        <p className="muted small">Batang = sesi selesai, garis tipis = sesi di rencana.</p>
        <BarChart unit="sesi" bars={ws.map((w) => ({ label: String(w.no), value: w.done, target: w.planned, highlight: w.no === currentNo }))} />
      </Card>

      {showGym && (
        <Card title="Volume gym per minggu (kg, 12 minggu terakhir)">
          <p className="muted small">Total beban × repetisi semua set. Naik pelan-pelan = makin kuat; turun di minggu deload itu wajar.</p>
          <BarChart unit="kg" bars={calVol.map((w, i) => ({ label: `${w.label}`, tick: i % 3 === 2 ? w.label : '', value: w.value, highlight: i === 11 }))} />
        </Card>
      )}

      {showRun && (
        <Card title="Jarak lari per minggu (km, 12 minggu terakhir)">
          <BarChart unit="km" bars={calKm.map((w, i) => ({ label: `${w.label}`, tick: i % 3 === 2 ? w.label : '', value: w.value, highlight: i === 11 }))} />
        </Card>
      )}
    </>
  )
}

/** Grafik tensi & HR istirahat untuk tab Kesehatan. */
export function HealthCharts() {
  const { daily, profile } = useData()
  const t = today()
  const avg7 = bpAverage(daily, 7, t)
  const bpDays = daily.flatMap((d) => { const b = dayBp(d); return b ? [{ date: d.date, ...b }] : [] })
  const hrRows = daily.filter((d) => d.restingHr && d.date >= addDays(t, -6) && d.date <= t)
  const hr7 = hrRows.length ? Math.round(hrRows.reduce((a, d) => a + d.restingHr!, 0) / hrRows.length) : null
  const showHr = profile.trackHr !== false || daily.some((d) => d.restingHr)
  const sleepRows = daily.filter((d) => d.sleepHours != null && d.date >= addDays(t, -6) && d.date <= t)
  const sleep7 = sleepRows.length ? Math.round((sleepRows.reduce((a, d) => a + d.sleepHours!, 0) / sleepRows.length) * 10) / 10 : null
  return (
    <>
      <div className="stats grid4">
        {profile.trackBp && <Stat label="Tensi 7 hari" value={avg7 ? `${avg7.sys}/${avg7.dia}` : '–'} sub={avg7 ? `${avg7.n} hari` : 'belum ada'} />}
        {showHr && <Stat label="HR istirahat 7 hari" value={hr7 ?? '–'} sub={hr7 ? `batas ${profile.restingHrBaseline + 7}` : 'belum ada'} />}
        {sleep7 != null && <Stat label="Tidur 7 hari" value={`${String(sleep7).replace('.', ',')} j`} sub="rata-rata per malam" />}
      </div>
      {profile.trackBp && <Card title="Tekanan darah">
        <p className="muted small">Per hari: rata-rata pagi dan malam (atau yang dicatat saja). Target dokter umumnya &lt;130–140. Garis 140 = batas kuning, 160 = jangan latihan.</p>
        <LineChart
          series={[
            { name: 'Sistolik', color: C.s1, points: bpDays.map((d) => ({ x: d.date, y: d.sys })) },
            { name: 'Diastolik', color: C.s2, points: bpDays.map((d) => ({ x: d.date, y: d.dia })) },
          ]}
          refs={[{ y: 140, label: '140', tone: 'warn' }, { y: 160, label: '160', tone: 'bad' }, { y: 90, label: '90', tone: 'warn' }]}
          empty="Catat tensi lewat tombol + › Tensi & HR."
        />
      </Card>}

      {showHr && <Card title="HR istirahat">
        <p className="muted small">Naik ≥{profile.restingHrBaseline + 7} = kurang pulih. Turun pelan-pelan = jantung makin efisien.</p>
        <LineChart
          series={[{ name: 'HR istirahat', color: C.s1, points: daily.filter((d) => d.restingHr).map((d) => ({ x: d.date, y: d.restingHr! })) }]}
          refs={[{ y: profile.restingHrBaseline + 7, label: String(profile.restingHrBaseline + 7), tone: 'warn' }]}
        />
      </Card>}

    </>
  )
}

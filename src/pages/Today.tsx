import { useState } from 'react'
import { DailyForm } from '../components/DailyForm'
import { EnergySummary } from '../components/FoodLog'
import { Icon } from '../components/icons'
import { Card, CountUp, KIND, LEVEL_LABEL } from '../components/ui'
import { WeekRings } from '../components/WeekRings'
import { celebrate, originOf } from '../lib/motion'
import { plan, sessionOn, weekOf } from '../data/plan'
import { downloadBackup } from '../lib/backup'
import { diffDays, formatDate, toISO, today } from '../lib/date'
import { saveDaily, setMark } from '../lib/db'
import { hasCheckin, newMedUntil, overdueDoses } from '../lib/meds'
import { formatDuration, formatPace, paceSecPerKm } from '../lib/pace'
import { href } from '../lib/router'
import { bpLevel, feelVerdict, restingHrVerdict, sleepVerdict, STOP_SIGNS, type Level, type Readiness } from '../lib/safety'
import { backupDue, bpAverage, raceResult, runRuleWarnings, statusOf } from '../lib/stats'
import { dayReadiness, shoeKm, shoeState } from '../lib/body'
import { useData } from '../lib/store'
import type { DailyLog, PlannedSession, Profile, RunLog } from '../lib/types'
import { checkBp } from '../lib/bp'

const km = (n: number) => String(n).replace('.', ',')

export function Today() {
  const { profile, daily, runs, walks, gym, marks, shoes, lastExportAt, refresh } = useData()
  const t = today()
  const d = daily.find((x) => x.date === t)
  const [editing, setEditing] = useState(false)
  const r = dayReadiness(profile, daily, t)
  const medWeekUntil = newMedUntil(profile, t)
  const session = sessionOn(t)
  const week = weekOf(t)
  const p = plan()
  const race = p.race
  const daysToRace = race ? diffDays(t, race.date) : -1
  const markMap = new Map(marks.map((m) => [m.date, m]))
  const status = session ? statusOf(session, markMap, runs, gym, walks) : null
  const { start: planStart, end: planEnd, weeks } = p
  const daysAfterRace = race ? diffDays(race.date, t) : -1
  const result = race ? raceResult(runs, race.date) : undefined
  // Hasil race tampil sampai 2 minggu setelahnya, hanya selama rencana race itu yang aktif.
  const showRace = !!race && daysAfterRace >= 0 && daysAfterRace <= 14 && (!!result || daysAfterRace > 0)
  const inPlan = t >= planStart && t <= planEnd
  const hasData = runs.length + daily.length + gym.length > 0
  const planDays = diffDays(planStart, planEnd)
  const planPct = Math.min(1, Math.max(0, diffDays(planStart, t) / planDays))
  const wornShoes = shoes.filter((x) => !x.retired).map((x) => ({ ...x, km: shoeKm(x, [...runs, ...walks]) })).filter((x) => shoeState(x.km, x.limitKm) !== 'ok')

  const needCheckin = !hasCheckin(d) || editing
  const rest = !session || session.kind === 'rest'
  const steps: Step[] = [
    { label: 'Cek pagi', done: !needCheckin },
    { label: rest ? 'Istirahat' : KIND[session!.kind].label, done: rest || !!status },
    { label: 'Selesai', done: (rest && !needCheckin) || status === 'done' || status === 'swapped' },
  ]

  async function mark(st: 'done' | 'skipped' | null, origin?: { x: number; y: number }) {
    if (st === 'done') celebrate(origin)
    await setMark(st ? { date: t, status: st, updatedAt: 0 } : { date: t, status: null })
    await refresh()
  }

  return (
    <div className="page">
      <header className="hero">
        <div className="hero-top">
          <div>
            <p className="eyebrow">{formatDate(t, true)}{week ? ` · Minggu ${week.no}/${weeks.length}` : ''}</p>
            <h1>Halo, {profile.name}</h1>
          </div>
          {daysToRace >= 0 && (
            <div className="countdown" aria-label={`${daysToRace} hari menuju ${race!.name}`}>
              <span className="num"><CountUp value={daysToRace} /></span>
              <span className="countdown-l">hari lagi</span>
            </div>
          )}
        </div>
        {inPlan && (
          <div className="plan-bar" aria-hidden>
            <div className="plan-track"><div className="plan-fill" style={{ width: `${planPct * 100}%` }} /></div>
            <div className="plan-ends"><span>{formatDate(planStart)}</span><span><Icon name="flag" size={12} /> {race ? `${race.name} · ${formatDate(race.date)}` : `${p.name ?? 'Rencana'} · ${formatDate(planEnd)}`}</span></div>
          </div>
        )}
      </header>

      {medWeekUntil && (
        <aside className="note" aria-label="Minggu pertama obat baru">
          <Icon name="alert" size={18} />
          <p>
            <b>Minggu pertama {profile.medName} (sampai {formatDate(medWeekUntil)}).</b> Semua latihan easy dan tanpa strides,
            beban gym tidak dinaikkan, pendinginan 5–10 menit, dan bangun pelan-pelan dari duduk atau jongkok. Kalau pusing, berhenti dan duduk.
          </p>
        </aside>
      )}

      <NowSteps steps={steps} />

      {needCheckin && (
        <Card title="Cek pagi" className="ready lv-unknown">
          <p className="small muted">30 detik sebelum latihan. Sesi hari ini menyesuaikan hasilnya.</p>
          <DailyForm date={t} compact onSaved={() => setEditing(false)} />
        </Card>
      )}

      {session ? (
        <TodaySession session={session} easyCap={profile.trackHr === false ? 0 : profile.easyCap} canTrain={r.level === 'unknown' || r.canTrain} noStrides={r.noStrides} stridesNote={medWeekUntil ? 'Minggu pertama obat baru: lewati strides, lari easy saja.' : 'Tensi belum terpantau di bawah 140/90: lewati strides, lari easy saja.'} status={status} onMark={mark} ruleWarnings={runRuleWarnings(t, runs)} />
      ) : (
        <Card title="Hari ini">
          <p>{t < planStart ? `Program mulai ${formatDate(planStart)}.` : t > planEnd ? `${p.name ? `Program "${p.name}"` : 'Program'} sudah selesai. Saatnya menyusun rencana berikutnya.` : 'Tidak ada sesi.'}</p>
          {t > planEnd && <a className="btn small" href={href('mulai')}>Susun rencana baru</a>}
        </Card>
      )}

      {!needCheckin && <ReadinessCard d={d!} r={r} baseline={profile.restingHrBaseline} trackBp={profile.trackBp} trackHr={profile.trackHr !== false} onEdit={() => setEditing(true)} />}

      <QuickTiles profile={profile} daily={daily} d={d} t={t} onSaved={refresh} />

      {showRace && <RaceResultCard name={race!.name} date={race!.date} result={result} />}

      <WeekRings t={t} runs={runs} walks={walks} gym={gym} marks={marks} />

      {week?.note && (
        <aside className="note">
          <Icon name="bolt" size={18} />
          <p><b>Fokus minggu {week.no}.</b> {week.note}</p>
        </aside>
      )}

      <Card title="Kalori hari ini" action={<a className="link" href={href('kesehatan', { tab: 'makan' })}>Catat makan <Icon name="chevron" size={14} /></a>}>
        <EnergySummary date={t} compact />
      </Card>

      {wornShoes.map((x) => (
        <aside key={x.id} className="note">
          <Icon name="alert" size={18} />
          <p className="grow">
            <b>Sepatu {x.name} sudah {String(x.km).replace('.', ',')} km</b> dari batas {x.limitKm} km.{' '}
            {x.km >= x.limitKm ? 'Bantalannya sudah banyak berkurang; saatnya ganti.' : 'Mulai siapkan pengganti.'}{' '}
            <a className="link" href={href('saya')}>Kelola sepatu</a>
          </p>
        </aside>
      ))}

      {hasData && backupDue(lastExportAt, Date.now()) && (
        <aside className="note backup">
          <Icon name="download" size={18} />
          <div className="grow">
            <p>
              <b>{lastExportAt ? `Cadangan terakhir ${diffDays(toISO(new Date(lastExportAt)), t)} hari lalu.` : 'Data belum pernah dicadangkan.'}</b>{' '}
              Semua catatan hanya ada di HP ini.
            </p>
            <button className="btn small" onClick={async () => { await downloadBackup(); await refresh() }}>Unduh cadangan</button>
          </div>
        </aside>
      )}

      <details className="card stop">
        <summary><Icon name="alert" size={18} /> Berhenti & cari pertolongan kalau muncul…</summary>
        <ul>{STOP_SIGNS.map((x) => <li key={x}>{x}</li>)}</ul>
      </details>
    </div>
  )
}

export function MedsCard({ profile, d, t, onSaved }: { profile: Profile; d?: DailyLog; t: string; onSaved: () => Promise<void> }) {
  const schedule = profile.medSchedule ?? []
  const taken = d?.medDoses ?? []
  const now = new Date().toTimeString().slice(0, 5)
  const late = new Set(overdueDoses(schedule, taken, now).map((x) => x.time))
  const notes = (profile.medNotes ?? '').split('\n').map((x) => x.trim()).filter(Boolean)

  async function toggle(time: string) {
    const next = taken.includes(time) ? taken.filter((x) => x !== time) : [...taken, time].sort()
    await saveDaily({ ...(d ?? { date: t }), medDoses: next, medTaken: next.length >= schedule.length ? true : undefined, updatedAt: Date.now() })
    await onSaved()
  }

  return (
    <Card title="Obat hari ini">
      <ul className="doses">
        {schedule.map((x) => {
          const on = taken.includes(x.time)
          return (
            <li key={x.time} className="dose">
              <span className="num dose-time">{x.time}</span>
              <span className="grow">
                <span className="dose-l">{x.label ?? profile.medName}</span>
                {late.has(x.time) && <span className="dose-late">Belum diminum</span>}
              </span>
              <button className="btn small" aria-pressed={on} onClick={() => toggle(x.time)}>
                {on ? <><Icon name="check" size={14} /> Sudah</> : 'Tandai diminum'}
              </button>
            </li>
          )
        })}
      </ul>
      {notes.length > 0 && <ul className="small med-notes">{notes.map((n) => <li key={n}>{n}</li>)}</ul>}
    </Card>
  )
}

function BigStat({ value, unit, tone }: { value: React.ReactNode; unit: string; tone?: 'warn' }) {
  return (
    <div className={`big-stat ${tone ?? ''}`}>
      <span className="num">{value}</span>
      <span className="unit">{unit}</span>
    </div>
  )
}

/** Cincin 2–3 bagian: (tensi), HR istirahat, tidur. Tiap bagian berwarna sesuai statusnya sendiri. */
function ReadinessRing({ levels, overall }: { levels: Level[]; overall: Level }) {
  const R = 40
  const C = 2 * Math.PI * R
  const gap = 6
  const seg = C / levels.length
  return (
    <div className={`ring lv-${overall}`}>
      <svg viewBox="0 0 100 100" aria-hidden>
        {levels.map((lv, i) => (
          <circle key={i} className={`ring-seg lv-${lv}`} cx="50" cy="50" r={R} fill="none" strokeWidth="9" strokeLinecap="round"
            strokeDasharray={`${seg - gap} ${C - seg + gap}`} strokeDashoffset={-i * seg - gap / 2}
            style={{ animationDelay: `${i * 120}ms`, '--c': C } as React.CSSProperties} />
        ))}
      </svg>
      <span className="ring-label">{LEVEL_LABEL[overall]}</span>
    </div>
  )
}

function ReadinessCard({ d, r, baseline, trackBp, trackHr, onEdit }: { d: DailyLog; r: Readiness; baseline: number; trackBp: boolean; trackHr: boolean; onEdit: () => void }) {
  const bpv = checkBp(d)
  const bp = bpLevel(bpv?.sys, bpv?.dia)
  const hr = restingHrVerdict(d.restingHr, baseline).level
  const sl = sleepVerdict(d.sleepHours).level
  const FEEL_LABEL: Record<string, string> = { segar: 'Segar', biasa: 'Biasa', capek: 'Capek', sakit: 'Tidak enak' }
  const metrics: { label: string; icon: 'drop' | 'heart' | 'bed' | 'bolt'; value: string; level: Level }[] = [
    ...(trackBp ? [{ label: bpv?.evening ? 'Tensi malam' : 'Tensi', icon: 'drop' as const, value: bpv ? `${bpv.sys}/${bpv.dia}` : '–', level: bp }] : []),
    ...(trackHr ? [{ label: 'HR istirahat', icon: 'heart' as const, value: d.restingHr ? String(d.restingHr) : '–', level: hr }] : []),
    { label: 'Tidur', icon: 'bed', value: d.sleepHours != null ? `${km(d.sleepHours)} j` : '–', level: sl },
    ...(!trackHr || d.feel ? [{ label: 'Rasa badan', icon: 'bolt' as const, value: d.feel ? FEEL_LABEL[d.feel] : '–', level: feelVerdict(d.feel).level }] : []),
  ]
  return (
    <section className={`card ready lv-${r.level}`} aria-label="Kesiapan latihan">
      <div className="ready-top">
        <ReadinessRing levels={metrics.map((m) => m.level)} overall={r.level} />
        <div className="grow">
          <p className="eyebrow">Kesiapan hari ini</p>
          <h2 className="ready-title">{r.headline}</h2>
          <button className="link small" onClick={onEdit}>Ubah data hari ini</button>
        </div>
      </div>
      <div className="metrics">
        {metrics.map((m) => (
          <div key={m.label} className={`metric lv-${m.level}`}>
            <span className="metric-l"><Icon name={m.icon} size={14} /> {m.label}</span>
            <span className="metric-v">{m.value}</span>
          </div>
        ))}
      </div>
      <details className="why">
        <summary>Kenapa?</summary>
        <ul className="advice">{r.verdicts.flatMap((v) => v.advice).map((a) => <li key={a}>{a}</li>)}</ul>
      </details>
    </section>
  )
}

function TodaySession({ session, easyCap, canTrain, noStrides, stridesNote, status, onMark, ruleWarnings }: {
  session: PlannedSession; easyCap: number; canTrain: boolean; noStrides: boolean; stridesNote: string; status: string | null; onMark: (s: 'done' | 'skipped' | null, origin?: { x: number; y: number }) => void; ruleWarnings: string[]
}) {
  const isGym = session.kind === 'gymA' || session.kind === 'gymB'
  const isRun = session.kind === 'easy' || session.kind === 'long' || session.kind === 'race'
  const blocked = !canTrain && session.kind !== 'rest'
  return (
    <section className={`card session t-${KIND[session.kind].tone} ${status ? `is-${status}` : ''}`} aria-label="Sesi hari ini">
      <div className="session-top">
        <span className="chip"><Icon name={KIND[session.kind].icon} size={14} /> {KIND[session.kind].label}</span>
        {status && <span className={`pill ${status}`}>{status === 'done' ? <><Icon name="check" size={14} /> Selesai</> : status === 'skipped' ? 'Dilewati' : 'Diganti'}</span>}
      </div>
      <h2 className={`session-title ${blocked ? 'struck' : ''}`}>{session.title}</h2>
      {(session.minutes || session.km) && !blocked && (
        <div className="session-targets">
          {session.minutes && <span><span className="num">{session.minutes}</span> menit</span>}
          {session.km && <span><span className="num">{km(session.km)}</span> km</span>}
          {isRun && easyCap > 0 && <span><Icon name="heart" size={14} /> ≤{easyCap}</span>}
        </div>
      )}
      {session.detail && <p className="muted small">{session.detail}</p>}
      {blocked && <p className="swap">Hari ini diganti: <b>jalan santai saja</b>.</p>}
      {canTrain && noStrides && session.strides && <p className="swap">{stridesNote}</p>}
      {isRun && !status && ruleWarnings.map((w) => <p key={w} className="swap">{w}</p>)}
      {isRun && canTrain && !status && <p className="hint">{easyCap > 0 ? `Easy = masih bisa ngobrol kalimat penuh. Kalau HR lewat ${easyCap}, jalan sampai ~130.` : 'Easy = masih bisa ngobrol kalimat penuh. Kalau mulai ngos-ngosan, jalan dulu sampai napas tenang.'}</p>}
      {status ? (
        <button className="link small" onClick={() => onMark(null)}>Batalkan tanda</button>
      ) : (
        session.kind !== 'rest' && (
          <div className="row wrap actions">
            {isRun && <a className="btn primary" href={href('catat', { tab: 'lari', date: session.date })}>Catat lari</a>}
            {session.kind === 'walk' && <a className="btn primary" href={href('catat', { tab: 'lari', date: session.date, type: 'walk' })}>Catat jalan</a>}
            {isGym && <a className="btn primary" href={href('catat', { tab: 'gym', date: session.date, w: session.kind === 'gymA' ? 'A' : 'B' })}>Mulai Gym {session.kind === 'gymA' ? 'A' : 'B'}</a>}
            <button className="btn" onClick={(e) => onMark('done', originOf(e))}>Tandai selesai</button>
            <button className="btn ghost" onClick={() => onMark('skipped')}>Lewati</button>
          </div>
        )
      )}
    </section>
  )
}

function RaceResultCard({ name, date, result }: { name: string; date: string; result?: RunLog }) {
  if (!result) {
    return (
      <Card title={`Hasil ${name}`}>
        <p>Hasil race belum dicatat.</p>
        <div className="row">
          <a className="btn primary" href={href('catat', { tab: 'lari', date })}>Catat hasil race</a>
        </div>
      </Card>
    )
  }
  return (
    <section className="card race-result">
      <div className="session-top">
        <span className="chip"><Icon name="flag" size={14} /> Finish</span>
        <a className="link small" href={href('catat', { tab: 'lari', id: result.id })}>Ubah</a>
      </div>
      <h2 className="session-title">{name}</h2>
      <div className="big-stats">
        <BigStat value={formatDuration(result.durationSec)} unit={`${km(result.distanceKm)} km`} />
        <BigStat value={formatPace(paceSecPerKm(result.distanceKm, result.durationSec))} unit="/km" />
        {result.avgHr && <BigStat value={result.avgHr} unit={result.maxHr ? `bpm · maks ${result.maxHr}` : 'bpm'} />}
      </div>
      {result.notes && <p className="small">{result.notes}</p>}
    </section>
  )
}

type Step = { label: string; done: boolean }

/** Tiga langkah hari ini, supaya jelas apa yang perlu dilakukan sekarang. */
function NowSteps({ steps }: { steps: Step[] }) {
  const cur = steps.findIndex((x) => !x.done)
  return (
    <ol className="now-steps" aria-label="Langkah hari ini">
      {steps.map((x, i) => (
        <li key={i} className={x.done ? 'done' : i === cur ? 'cur' : ''} aria-current={i === cur ? 'step' : undefined}>
          <span className="ns-n">{x.done ? <Icon name="check" size={14} /> : i + 1}</span>
          <span>{x.label}</span>
        </li>
      ))}
    </ol>
  )
}

/** Ringkasan tensi dan obat. Dosis berikutnya bisa ditandai langsung dari sini. */
function QuickTiles({ profile, daily, d, t, onSaved }: { profile: Profile; daily: DailyLog[]; d?: DailyLog; t: string; onSaved: () => Promise<void> }) {
  const bp = bpAverage(daily, 7, t)
  const schedule = profile.medSchedule ?? []
  const taken = d?.medDoses ?? []
  const next = schedule.find((x) => !taken.includes(x.time))
  const now = new Date().toTimeString().slice(0, 5)
  const late = next && overdueDoses(schedule, taken, now).some((x) => x.time === next.time)
  async function take() {
    if (!next) return
    const list = [...taken, next.time].sort()
    await saveDaily({ ...(d ?? { date: t }), medDoses: list, medTaken: list.length >= schedule.length ? true : undefined, updatedAt: Date.now() })
    await onSaved()
  }
  const meds = !!profile.medName && schedule.length > 0
  if (!profile.trackBp && !meds) return null
  return (
    <div className="tiles">
      {profile.trackBp && (
        <a className="tile" href={href('kesehatan', { tab: 'tensi' })}>
          <span className="tile-l"><Icon name="drop" size={14} /> Tensi 7 hari</span>
          <span className={`tile-v num lv-${bp ? bpLevel(bp.sys, bp.dia) : 'unknown'}`}>{bp ? `${bp.sys}/${bp.dia}` : '–'}</span>
          <span className="tile-s">{bp ? `rata-rata ${bp.n} hari · grafik ›` : 'belum ada catatan'}</span>
        </a>
      )}
      {meds && (
        <div className="tile">
          <span className="tile-l"><Icon name="pill" size={14} /> Obat</span>
          <span className="tile-v num">{taken.length}/{schedule.length}</span>
          {next && <span className="tile-s">{next.label ?? profile.medName}</span>}
          {next ? (
            <button className={`btn small ${late ? 'primary' : ''}`} onClick={take}>Minum {next.time} ✓</button>
          ) : <span className="tile-s">Semua dosis hari ini</span>}
        </div>
      )}
    </div>
  )
}

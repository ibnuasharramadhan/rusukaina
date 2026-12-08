import { useRef, useState } from 'react'
import { ShareSheet } from '../components/ShareSheet'
import { Icon } from '../components/icons'
import { Card, Field, num, PageHeader, Segmented } from '../components/ui'
import { focusOf, sessionOn } from '../data/plan'
import { importActivityFiles } from '../lib/activityFile'
import { defaultShoeId } from '../lib/body'
import { formatDate, today } from '../lib/date'
import { saveRun, uid } from '../lib/db'
import { formatPace, paceSecPerKm } from '../lib/pace'
import { DurationInput } from '../components/inputs'
import { GymForm } from '../components/GymForm'
import { href } from '../lib/router'
import { runFlags } from '../lib/safety'
import { runRuleWarnings } from '../lib/stats'
import { celebrate } from '../lib/motion'
import { useData } from '../lib/store'
import type { RunLog, RunType } from '../lib/types'
import { karvonenZones, zoneFor } from '../lib/zones'

type Tab = 'lari' | 'gym'

export const TYPE_LABEL: Record<RunType, string> = { treadmill: 'treadmill', outdoor: 'luar', race: 'race', walk: 'jalan kaki' }

export function Log({ params }: { params: URLSearchParams }) {
  const tab: Tab = params.get('tab') === 'gym' ? 'gym' : 'lari'
  const setTab = (t: Tab) => { location.hash = href('catat', { tab: t }) }
  const { profile } = useData()
  const focus = focusOf(profile)
  return (
    <div className="page">
      <PageHeader eyebrow={<a className="link" href={href('latihan', { v: 'riwayat' })}>‹ Riwayat latihan</a>} title="Catat latihan" />
      <Segmented<Tab> value={tab} onChange={setTab} options={[{ value: 'lari', label: focus === 'gym' ? 'Jalan / kardio' : 'Lari / jalan' }, { value: 'gym', label: 'Gym' }]} />
      {tab === 'gym' ? <GymForm key={params.get('id') ?? params.get('date') ?? 'baru'} params={params} /> : <RunSection key={params.toString()} params={params} />}
    </div>
  )
}

// ---------- Lari

function RunSection({ params }: { params: URLSearchParams }) {
  const { runs, walks, shoes, profile, refresh } = useData()
  const all = [...runs, ...walks].sort((a, b) => (a.date + (a.time ?? '')).localeCompare(b.date + (b.time ?? '')))
  const editing = all.find((r) => r.id === params.get('id'))
  const initialDate = editing?.date ?? params.get('date') ?? today()
  const planned = sessionOn(initialDate)
  const [f, setF] = useState(() => ({
    date: initialDate,
    time: editing?.time ?? '',
    type: editing?.type ?? (params.get('type') === 'walk' || planned?.kind === 'walk' ? 'walk' : planned?.kind === 'race' ? 'race' : 'treadmill') as RunType,
    distance: editing ? String(editing.distanceKm) : '',
    avgHr: editing?.avgHr ? String(editing.avgHr) : '',
    maxHr: editing?.maxHr ? String(editing.maxHr) : '',
    cadence: editing?.cadence ? String(editing.cadence) : '',
    rpe: editing?.rpe ? String(editing.rpe) : '',
    splits: editing?.splits ?? '',
    notes: editing?.notes ?? '',
    shoeId: editing ? editing.shoeId ?? '' : defaultShoeId(shoes, all) ?? '',
    kcal: editing?.kcal ? String(editing.kcal) : '',
  }))
  const shoeOptions = shoes.filter((x) => !x.retired || x.id === f.shoeId)
  const [err, setErr] = useState('')
  const [saved, setSaved] = useState<RunLog | null>(null)
  const [sharing, setSharing] = useState<RunLog | null>(null)
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value })

  const dist = num(f.distance)
  const [dur, setDur] = useState<number | undefined>(editing?.durationSec)
  const pace = dist && dur ? paceSecPerKm(dist, dur) : null
  const zones = karvonenZones(profile.restingHrBaseline, profile.maxHr)
  const avg = num(f.avgHr)
  const zone = avg ? zoneFor(avg, zones) : undefined
  const isWalk = f.type === 'walk'
  const ruleWarnings = isWalk ? [] : runRuleWarnings(f.date, runs)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!dist || dist <= 0 || dist > 100) return setErr('Isi jarak dalam km, misalnya 5,15.')
    if (!dur) return setErr('Isi durasi: menit dan detik, misalnya 36 dan 02.')
    const now = Date.now()
    const run: RunLog = {
      id: editing?.id ?? uid(), date: f.date, time: f.time || undefined, type: f.type,
      distanceKm: dist, durationSec: dur, avgHr: avg, maxHr: num(f.maxHr), cadence: num(f.cadence), rpe: num(f.rpe),
      splits: f.splits.trim() || undefined, notes: f.notes.trim() || undefined, shoeId: f.shoeId || undefined, kcal: num(f.kcal),
      createdAt: editing?.createdAt ?? now, updatedAt: now,
    }
    await saveRun(run)
    if (!editing) celebrate()
    await refresh()
    setErr('')
    setSaved(run)
    if (!editing) setDur(undefined)
    if (!editing) setF({ ...f, distance: '', avgHr: '', maxHr: '', cadence: '', rpe: '', splits: '', notes: '', kcal: '', shoeId: f.shoeId })
  }

  return (
    <>
      <Card title={editing ? (isWalk ? 'Ubah jalan' : 'Ubah lari') : isWalk ? 'Jalan kaki baru' : 'Lari baru'}>
        {planned && <p className="muted small">Rencana {formatDate(f.date, true)}: {planned.title}</p>}
        {ruleWarnings.map((w) => <p key={w} className="swap">{w}</p>)}
        <form className="form" onSubmit={submit}>
          <div className="row-when">
            <Field label="Tanggal"><input type="date" value={f.date} onChange={set('date')} required /></Field>
            <Field label="Jam"><input type="time" value={f.time} onChange={set('time')} /></Field>
            <Field label="Jenis">
              <select value={f.type} onChange={set('type')}>
                <option value="treadmill">Treadmill</option>
                <option value="outdoor">Luar</option>
                <option value="race">Race</option>
                <option value="walk">Jalan kaki</option>
              </select>
            </Field>
          </div>
          <div className="row2 even">
            <Field label="Jarak (km)" hint="koma atau titik"><input inputMode="decimal" value={f.distance} onChange={set('distance')} placeholder="5,15" /></Field>
            <Field label="Pace"><output className="out">{formatPace(pace)}</output></Field>
          </div>
          <Field label="Durasi (jam, menit, detik)"><DurationInput value={dur} onChange={setDur} /></Field>
          <div className="row3">
            <Field label="HR rata-rata" hint={zone ? zone.name : undefined}><input inputMode="numeric" value={f.avgHr} onChange={set('avgHr')} placeholder="140" /></Field>
            <Field label="HR maks"><input inputMode="numeric" value={f.maxHr} onChange={set('maxHr')} /></Field>
            <Field label="Cadence"><input inputMode="numeric" value={f.cadence} onChange={set('cadence')} placeholder="163" /></Field>
          </div>
          <div className="row2 even">
            <Field label="RPE (1–10)"><input inputMode="numeric" value={f.rpe} onChange={set('rpe')} /></Field>
            <Field label="Kalori (kkal)" hint="kalori aktif dari jam"><input inputMode="numeric" value={f.kcal} onChange={set('kcal')} placeholder="350" /></Field>
          </div>
          <Field label="Split per km"><input value={f.splits} onChange={set('splits')} placeholder="7:16, 6:46, …" /></Field>
          {shoeOptions.length > 0 && (
            <Field label="Sepatu">
              <select value={f.shoeId} onChange={set('shoeId')}>
                <option value="">Tidak dicatat</option>
                {shoeOptions.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
              </select>
            </Field>
          )}
          <Field label="Catatan"><textarea rows={2} value={f.notes} onChange={set('notes')} placeholder="Rasa napas, cuaca, …" /></Field>
          {err && <p className="error" role="alert">{err}</p>}
          <div className="row">
            <button className="btn primary" type="submit">Simpan</button>
            {editing && <a className="btn ghost" href={href('latihan', { v: 'riwayat' })}>Batal</a>}
          </div>
        </form>
        {saved && (
          <div className="saved" role="status">
            <b>Tersimpan.</b> {formatPace(paceSecPerKm(saved.distanceKm, saved.durationSec))}/km
            {runFlags(saved, profile.easyCap).map((x) => <p key={x} className="flag"><Icon name="alert" size={16} /> {x}</p>)}
            {!runFlags(saved, profile.easyCap).length && saved.avgHr && <p>HR terjaga di zona easy. Mantap.</p>}
            <button className="btn small" onClick={() => setSharing(saved)}><Icon name="share" size={16} /> Bagikan hasil</button>
          </div>
        )}
      </Card>
      {sharing && <ShareSheet run={sharing} onClose={() => setSharing(null)} />}
    </>
  )
}

/** Impor lari/jalan dari file ekspor jam (GPX, TCX, FIT), bisa beberapa sekaligus. */
export function FileImport({ existing, onDone }: { existing: RunLog[]; onDone: () => Promise<void> }) {
  const ref = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string[]>([])
  async function run(files: File[], origin: { x: number; y: number } | undefined) {
    setBusy(true)
    const res = await importActivityFiles(files, existing, saveRun)
    setBusy(false)
    if (ref.current) ref.current.value = ''
    await onDone()
    if (res.added.length && origin) celebrate(origin)
    setMsg([
      res.added.length ? `${res.added.length} aktivitas masuk: ${res.added.map((r) => `${formatDate(r.date, true)} ${TYPE_LABEL[r.type]} ${String(r.distanceKm).replace('.', ',')} km`).join('; ')}.` : 'Tidak ada aktivitas baru.',
      ...res.skipped.map((s) => `${s.name}: ${s.reason.replace(/\.$/, '')}.`),
    ])
  }
  return (
    <div className="file-import">
      <p className="small muted">Punya file dari jam (Garmin, Coros, Huawei, dll.)? Impor file <b>.gpx</b>, <b>.tcx</b>, atau <b>.fit</b>; jarak, durasi, HR, dan split terisi otomatis.</p>
      <button className="btn small" disabled={busy} onClick={() => ref.current?.click()}>
        <Icon name="plus" size={16} /> {busy ? 'Membaca file…' : 'Impor file jam'}
      </button>
      <input ref={ref} type="file" multiple accept=".gpx,.tcx,.fit,application/gpx+xml,application/vnd.garmin.tcx+xml" hidden
        onChange={(e) => {
          const files = [...(e.target.files ?? [])]
          const b = ref.current?.previousElementSibling?.getBoundingClientRect()
          if (files.length) run(files, b && { x: b.left + b.width / 2, y: b.top + b.height / 2 })
        }} />
      {msg.length > 0 && <div role="status" className="small">{msg.map((m) => <p key={m}>{m}</p>)}</div>}
    </div>
  )
}

export function DeleteBtn({ onConfirm }: { onConfirm: () => void }) {
  const [ask, setAsk] = useState(false)
  if (!ask) return <button className="link danger" onClick={() => setAsk(true)}>Hapus</button>
  return (
    <span className="confirm">
      <button className="link danger" onClick={onConfirm}>Yakin?</button>
      <button className="link" onClick={() => setAsk(false)}>Batal</button>
    </span>
  )
}

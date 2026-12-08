import { useEffect, useMemo, useRef, useState } from 'react'
import { EXERCISE_LIBRARY, GROUPS, isTimed, searchExercises, type MuscleGroup } from '../data/exerciseLibrary'
import { GYM_RULES, moveFor } from '../data/gym'
import type { MoveId } from '../data/moves'
import { gymProgram, sessionOn } from '../data/plan'
import { dayReadiness } from '../lib/body'
import { formatDate, today } from '../lib/date'
import { saveGym, uid } from '../lib/db'
import { formatSets, lastFor, setsOf, startingSets, summarize } from '../lib/gymSets'
import { celebrate } from '../lib/motion'
import { formatDuration } from '../lib/pace'
import { href } from '../lib/router'
import { NO_BP_NOTE } from '../lib/safety'
import { useData } from '../lib/store'
import type { GymLog, SetEntry } from '../lib/types'
import { Icon } from './icons'
import { NumInput } from './inputs'
import { MoveToggle } from './MoveDemo'
import { Card, Field, LevelBadge, num, Segmented } from './ui'

type W = 'A' | 'B'
interface Item { key: string; name: string; prescription?: string; cue?: string; move?: MoveId; timed: boolean; sets: SetEntry[]; easy?: boolean }

const REST_KEY = 'rusukaina.rest'
const AUTO_KEY = 'rusukaina.restAuto'
const REST_OPTIONS = [30, 45, 60, 90, 120, 180]

function itemsFor(names: { name: string; prescription?: string; cue?: string; move?: MoveId; sets?: number }[], gym: GymLog[], date: string): Item[] {
  return names.map((e) => {
    const timed = isTimed(e.name)
    const prev = lastFor(gym, e.name, date)[0]?.sets
    return { key: uid(), name: e.name, prescription: e.prescription, cue: e.cue, move: e.move ?? moveFor({ name: e.name }), timed, sets: startingSets(prev, e.sets ?? 3, timed) }
  })
}

/** Form gym: gerakan bebas dipilih, tiap set punya beban dan repetisi sendiri, timer istirahat bisa diatur. */
export function GymForm({ params }: { params: URLSearchParams }) {
  const { gym, daily, profile, refresh } = useData()
  const editing = gym.find((g) => g.id === params.get('id'))
  const [date, setDate] = useState(editing?.date ?? params.get('date') ?? today())
  const planned = sessionOn(date)
  const [workout, setWorkout] = useState<W>(editing?.workout ?? (params.get('w') as W) ?? (planned?.kind === 'gymB' ? 'B' : 'A'))
  const [items, setItems] = useState<Item[]>(() => editing
    ? editing.exercises.map((e) => {
      const p = gymProgram(editing.workout).find((x) => x.name === e.exercise)
      return { key: uid(), name: e.exercise, prescription: p?.prescription, cue: p?.cue, move: moveFor({ name: e.exercise, move: p?.move }), timed: isTimed(e.exercise), sets: setsOf(e).map((s) => ({ ...s })), easy: e.easy }
    })
    : itemsFor(gymProgram(workout), gym, date))
  const [rpe, setRpe] = useState<number | undefined>(editing?.rpe)
  const [kcal, setKcal] = useState(editing?.kcal ? String(editing.kcal) : '')
  const [notes, setNotes] = useState(editing?.notes ?? '')
  const [picker, setPicker] = useState(false)
  const [saved, setSaved] = useState(params.get('saved') === '1')
  const ready = dayReadiness(profile, daily, date)
  const rest = useRest()
  // Id tetap selama form terbuka, jadi simpan berkali-kali tidak membuat entri ganda.
  const idRef = useRef(editing?.id ?? uid())
  const createdRef = useRef<number | undefined>(editing?.createdAt)

  const total = items.reduce((a, i) => a + i.sets.length, 0)
  const done = items.reduce((a, i) => a + i.sets.filter((s) => s.done).length, 0)
  const anyDone = done > 0

  function loadProgram(w: W) {
    setWorkout(w)
    if (!editing && !anyDone) setItems(itemsFor(gymProgram(w), gym, date))
  }
  const upd = (key: string, patch: Partial<Item>) => { setItems((xs) => xs.map((x) => (x.key === key ? { ...x, ...patch } : x))); setSaved(false) }
  const updSet = (it: Item, i: number, patch: Partial<SetEntry>) => upd(it.key, { sets: it.sets.map((s, j) => (j === i ? { ...s, ...patch } : s)) })
  function toggleDone(it: Item, i: number) {
    const on = !it.sets[i].done
    updSet(it, i, { done: on })
    if (on && rest.auto) rest.start()
  }
  function move(key: string, d: -1 | 1) {
    setItems((xs) => {
      const i = xs.findIndex((x) => x.key === key), j = i + d
      if (j < 0 || j >= xs.length) return xs
      const next = [...xs];[next[i], next[j]] = [next[j], next[i]]
      return next
    })
  }
  function add(name: string) {
    if (items.some((x) => x.name.toLowerCase() === name.toLowerCase())) return
    setItems((xs) => [...xs, ...itemsFor([{ name }], gym, date)])
    setPicker(false)
  }

  async function submit() {
    const now = Date.now()
    const id = idRef.current
    if (!editing && !saved) celebrate()
    await saveGym({
      id, date, workout, exercises: items.map((it) => summarize(it.name, it.sets, it.easy)),
      rpe, notes: notes.trim() || undefined, kcal: num(kcal), createdAt: createdRef.current ?? (createdRef.current = now), updatedAt: now,
    })
    await refresh()
    setSaved(true)
    if (!editing) history.replaceState(null, '', href('catat', { tab: 'gym', id }))
  }

  const used = useMemo(() => [...new Set(gym.flatMap((g) => g.exercises.map((e) => e.exercise)))], [gym])

  return (
    <>
      <Card title={editing ? 'Ubah sesi gym' : 'Sesi gym'} className="gym-card">
        <div className="row2">
          <Field label="Tanggal"><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
          <Field label="Program">
            <Segmented<W> value={workout} onChange={loadProgram} options={[{ value: 'A', label: 'Gym A' }, { value: 'B', label: 'Gym B' }]} />
          </Field>
        </div>
        {planned && <p className="muted small">Rencana {formatDate(date, true)}: {planned.title}</p>}
        {ready.level !== 'unknown' && ready.level !== 'green' && (
          <p className="swap"><LevelBadge level={ready.level} /> {ready.headline}{ready.noLoadIncrease ? '. Jangan naikkan beban hari ini.' : ''}</p>
        )}
        {!profile.trackBp && !!profile.medName && <p className="hint">{NO_BP_NOTE}</p>}
        <RestPicker rest={rest} />
        <div className="gym-progress" aria-label={`${done} dari ${total} set selesai`}>
          <div className="gp-bar"><div style={{ width: `${total ? (done / total) * 100 : 0}%` }} /></div>
          <span className="small muted">{done}/{total} set</span>
        </div>
      </Card>

      <ol className="ex-list">
        {items.map((it, idx) => {
          const hist = lastFor(gym, it.name, date)
          const up = hist.length >= 2 && hist[0].easy && hist[1].easy && !ready.noLoadIncrease
          const complete = it.sets.length > 0 && it.sets.every((s) => s.done)
          return (
            <li key={it.key} className={`card exc ${complete ? 'complete' : ''}`}>
              <div className="exc-h">
                <div className="grow">
                  <b className="exc-name">{complete && <Icon name="check" size={16} />} {it.name}</b>
                  <div className="muted small">{[it.prescription, it.cue].filter(Boolean).join(' · ')}</div>
                  {hist[0] && <div className="small exc-last">Terakhir {formatDate(hist[0].date)}: {formatSets(hist[0].sets)}</div>}
                  {up && <div className="up">↑ 2 sesi terakhir ringan: naikkan 1–2,5 kg</div>}
                </div>
                <div className="exc-tools">
                  <button type="button" className="icon-btn" aria-label={`Naikkan ${it.name}`} disabled={idx === 0} onClick={() => move(it.key, -1)}>↑</button>
                  <button type="button" className="icon-btn" aria-label={`Turunkan ${it.name}`} disabled={idx === items.length - 1} onClick={() => move(it.key, 1)}>↓</button>
                  <button type="button" className="icon-btn danger" aria-label={`Hapus ${it.name}`} onClick={() => setItems((xs) => xs.filter((x) => x.key !== it.key))}>✕</button>
                </div>
              </div>
              <MoveToggle id={it.move} name={it.name} />
              <div className="set-table" role="table" aria-label={`Set ${it.name}`}>
                <div className="set-row head" role="row"><span>Set</span><span>Beban (kg)</span><span>{it.timed ? 'Detik' : 'Repetisi'}</span><span>Selesai</span></div>
                {it.sets.map((s, i) => (
                  <div key={i} className={`set-row ${s.done ? 'done' : ''}`} role="row">
                    <span className="set-no">{i + 1}</span>
                    <NumInput aria-label={`Beban set ${i + 1} ${it.name}`} placeholder="–" value={s.kg} onChange={(kg) => updSet(it, i, { kg })} />
                    {it.timed
                      ? <NumInput decimal={false} aria-label={`Detik set ${i + 1} ${it.name}`} placeholder="30" value={s.sec} onChange={(sec) => updSet(it, i, { sec })} />
                      : <NumInput decimal={false} aria-label={`Repetisi set ${i + 1} ${it.name}`} placeholder="10" value={s.reps} onChange={(reps) => updSet(it, i, { reps })} />}
                    <button type="button" className="set-check" aria-pressed={!!s.done} aria-label={`Set ${i + 1} selesai`} onClick={() => toggleDone(it, i)}>
                      <Icon name="check" size={18} />
                    </button>
                  </div>
                ))}
              </div>
              <div className="exc-f">
                <button type="button" className="btn small" onClick={() => upd(it.key, { sets: [...it.sets, { ...(it.sets.at(-1) ?? (it.timed ? { sec: 30 } : { reps: 10 })), done: false }] })}>
                  <Icon name="plus" size={14} /> Set
                </button>
                {it.sets.length > 0 && <button type="button" className="link small" onClick={() => upd(it.key, { sets: it.sets.slice(0, -1) })}>Hapus set terakhir</button>}
                <label className="check small"><input type="checkbox" checked={!!it.easy} onChange={(e) => upd(it.key, { easy: e.target.checked })} /> terasa ringan</label>
              </div>
            </li>
          )
        })}
      </ol>

      <button type="button" className="btn block add-ex-btn" onClick={() => setPicker(true)}><Icon name="plus" size={18} /> Tambah gerakan</button>

      <Card title="Selesai latihan">
        <div className="row2">
          <Field label="RPE sesi (1–10)" hint="Target 6–7"><NumInput decimal={false} value={rpe} onChange={setRpe} /></Field>
          <Field label="Kalori (kkal)" hint="dari jam, kalau ada"><input inputMode="numeric" value={kcal} onChange={(e) => setKcal(e.target.value)} placeholder="200" /></Field>
        </div>
        <Field label="Catatan"><input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="mis. bahu kiri agak pegal" /></Field>
        <div className="row">
          <button className="btn primary" onClick={submit}>{editing ? 'Simpan perubahan' : 'Simpan sesi'}</button>
          {saved && <span role="status" className="small">✓ Tersimpan</span>}
          {editing && <a className="link small" href={href('latihan', { v: 'riwayat' })}>Ke riwayat</a>}
        </div>
        <details className="rules">
          <summary>Aturan gym</summary>
          <ul>{GYM_RULES.map((r) => <li key={r}>{r}</li>)}</ul>
        </details>
      </Card>

      {rest.left > 0 && <><div className="rest-spacer" /><RestBar rest={rest} /></>}
      {picker && <ExercisePicker used={used} taken={items.map((x) => x.name)} onPick={add} onClose={() => setPicker(false)} />}
    </>
  )
}

// ---------- Timer istirahat

type Rest = ReturnType<typeof useRest>

function useRest() {
  const [secs, setSecs] = useState(() => Number(localStorage.getItem(REST_KEY)) || 90)
  const [auto, setAutoState] = useState(() => localStorage.getItem(AUTO_KEY) !== '0')
  const [end, setEnd] = useState(0)
  const [now, setNow] = useState(Date.now())
  const buzzed = useRef(false)
  useEffect(() => {
    if (!end) return
    const t = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(t)
  }, [end])
  const left = end ? Math.max(0, Math.ceil((end - now) / 1000)) : 0
  useEffect(() => {
    if (end && left === 0 && !buzzed.current) {
      buzzed.current = true
      navigator.vibrate?.([200, 100, 200])
      setEnd(0)
    }
  }, [left, end])
  return {
    secs, auto, left, total: secs,
    setSecs(n: number) { setSecs(n); localStorage.setItem(REST_KEY, String(n)) },
    setAuto(v: boolean) { setAutoState(v); localStorage.setItem(AUTO_KEY, v ? '1' : '0') },
    start(n = secs) { buzzed.current = false; setNow(Date.now()); setEnd(Date.now() + n * 1000) },
    add(d: number) { setEnd((e) => (e ? Math.max(Date.now() + 1000, e + d * 1000) : e)) },
    stop() { setEnd(0) },
  }
}

function RestPicker({ rest }: { rest: Rest }) {
  const [custom, setCustom] = useState(false)
  return (
    <div className="rest-pick">
      <div className="rest-h">
        <span className="small"><b>Istirahat antar set</b></span>
        <label className="check small"><input type="checkbox" checked={rest.auto} onChange={(e) => rest.setAuto(e.target.checked)} /> mulai otomatis</label>
      </div>
      <div className="chips">
        {REST_OPTIONS.map((n) => (
          <button key={n} type="button" className={`chip-btn ${rest.secs === n ? 'on' : ''}`} onClick={() => { rest.setSecs(n); rest.start(n) }}>
            {n < 60 ? `${n}"` : n % 60 ? `${Math.floor(n / 60)}'${n % 60}"` : `${n / 60}'`}
          </button>
        ))}
        {custom ? (
          <NumInput decimal={false} autoFocus className="chip-input" aria-label="Istirahat (detik)" placeholder="detik" value={REST_OPTIONS.includes(rest.secs) ? undefined : rest.secs}
            onChange={(n) => { if (n && n > 0 && n <= 900) rest.setSecs(n) }} onBlur={() => setCustom(false)} />
        ) : (
          <button type="button" className={`chip-btn ${REST_OPTIONS.includes(rest.secs) ? '' : 'on'}`} onClick={() => setCustom(true)}>
            {REST_OPTIONS.includes(rest.secs) ? 'Lainnya…' : `${rest.secs}"`}
          </button>
        )}
      </div>
    </div>
  )
}

function RestBar({ rest }: { rest: Rest }) {
  return (
    <div className="rest-bar" role="timer" aria-live="off">
      <div className="rb-fill" style={{ width: `${(rest.left / rest.total) * 100}%` }} />
      <span className="rb-l">Istirahat</span>
      <b className="rb-t num">{formatDuration(rest.left)}</b>
      <button type="button" className="rb-btn" onClick={() => rest.add(-15)}>−15</button>
      <button type="button" className="rb-btn" onClick={() => rest.add(15)}>+15</button>
      <button type="button" className="rb-btn stop" onClick={rest.stop}>Lewati</button>
    </div>
  )
}

// ---------- Pilih gerakan

function ExercisePicker({ used, taken, onPick, onClose }: { used: string[]; taken: string[]; onPick: (name: string) => void; onClose: () => void }) {
  const [q, setQ] = useState('')
  const [group, setGroup] = useState<MuscleGroup | 'Pernah' | 'Semua'>(used.length ? 'Pernah' : 'Semua')
  const takenSet = new Set(taken.map((t) => t.toLowerCase()))
  const usedSet = new Set(used.map((t) => t.toLowerCase()))
  const list = searchExercises(q, used).filter((e) =>
    q ? true : group === 'Semua' ? true : group === 'Pernah' ? usedSet.has(e.name.toLowerCase()) : e.group === group && EXERCISE_LIBRARY.includes(e))
  const exact = list.some((e) => e.name.toLowerCase() === q.trim().toLowerCase())
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet picker" role="dialog" aria-modal="true" aria-label="Tambah gerakan" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-h"><h2>Tambah gerakan</h2><button className="link" onClick={onClose}>Tutup</button></div>
        <input type="search" placeholder="Cari, atau ketik nama gerakan baru" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cari gerakan" />
        {!q && (
          <div className="chips scroll-x">
            {(['Pernah', 'Semua', ...GROUPS] as const).filter((g) => g !== 'Pernah' || used.length).map((g) => (
              <button key={g} type="button" className={`chip-btn ${group === g ? 'on' : ''}`} onClick={() => setGroup(g)}>{g === 'Pernah' ? 'Pernah dicatat' : g}</button>
            ))}
          </div>
        )}
        <ul className="pick-list">
          {list.map((e) => {
            const has = takenSet.has(e.name.toLowerCase())
            return (
              <li key={e.name}>
                <button type="button" className="pick-row" disabled={has} onClick={() => onPick(e.name)}>
                  <span className="grow"><b>{e.name}</b><span className="small muted"> · {usedSet.has(e.name.toLowerCase()) && !EXERCISE_LIBRARY.some((x) => x.name === e.name) ? 'pernah dicatat' : e.group}</span></span>
                  {has ? <span className="small muted">sudah ada</span> : <Icon name="plus" size={18} />}
                </button>
              </li>
            )
          })}
        </ul>
        {q.trim() && !exact && (
          <button type="button" className="pick-row new" onClick={() => onPick(q.trim())}>
            <Icon name="plus" size={18} /> <span className="grow">Tambah “{q.trim()}”</span>
          </button>
        )}
      </div>
    </div>
  )
}

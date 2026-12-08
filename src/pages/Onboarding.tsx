import { useRef, useState } from 'react'
import { Icon } from '../components/icons'
import { Card, Field, num, Segmented } from '../components/ui'
import { baseLongMin, focusOfInput, generatePlan, gymDays, peakLongMin, weekLayout } from '../data/generator'
import { addDays, formatDate, today } from '../lib/date'
import { importAll, saveProfile } from '../lib/db'
import { celebrate, originOf } from '../lib/motion'
import { href } from '../lib/router'
import { useData } from '../lib/store'
import type { PlanInput, Profile, TrainingFocus } from '../lib/types'
import { ageOn, easyCapFor, tanakaMaxHr } from '../lib/zones'

const DISTANCES = [5, 10, 21.1]
const DAYS = [{ d: 1, l: 'Sen' }, { d: 2, l: 'Sel' }, { d: 3, l: 'Rab' }, { d: 4, l: 'Kam' }, { d: 5, l: 'Jum' }, { d: 6, l: 'Sab' }, { d: 0, l: 'Min' }]
const km = (n: number) => String(n).replace('.', ',')

/** HR maks (Tanaka) dan batas easy (≈67% cadangan HR, Karvonen), sama seperti hitungan untuk Ibnu. */
export function hrDefaults(birthDate: string, rest: number, on = today()) {
  const maxHr = tanakaMaxHr(ageOn(birthDate, on))
  return { maxHr, easyCap: easyCapFor(rest, maxHr) }
}

/** Kenalan, target, kondisi: tiga langkah untuk menyusun rencana sendiri. */
export function Onboarding() {
  const { profile, needsOnboarding, refresh } = useData()
  const prev = !needsOnboarding && profile.plan?.kind === 'generated' ? profile.plan.input : undefined
  const t = today()
  const [step, setStep] = useState(0)
  const [err, setErr] = useState('')
  const [f, setF] = useState(() => ({
    name: needsOnboarding ? '' : profile.name,
    birthDate: needsOnboarding ? '' : profile.birthDate,
    rest: needsOnboarding || profile.trackHr === false ? '' : String(profile.restingHrBaseline),
    trackBp: needsOnboarding ? false : profile.trackBp,
    htn: needsOnboarding ? false : !!profile.medName || profile.trackBp,
    medName: needsOnboarding ? '' : profile.medName ?? '',
    focus: (prev ? focusOfInput(prev) : 'both') as TrainingFocus,
    goal: (prev?.goal ?? (prev?.raceDate ? 'race' : 'base')) as 'race' | 'base',
    raceName: prev?.raceName ?? '',
    raceDate: prev?.raceDate ?? '',
    raceKm: prev?.raceKm ?? 5,
    weeks: prev?.weeks ?? 12,
    blockedDays: prev?.blockedDays ?? ([] as number[]),
    currentMin: prev?.currentMin ?? 20,
    runsPerWeek: prev?.runsPerWeek ?? 3,
    longDay: prev?.longDay ?? 6,
    gymPerWeek: (prev?.gymPerWeek ?? 2) as number,
  }))
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  const gymOnly = f.focus === 'gym'
  const runs = f.focus !== 'gym'
  const gymPerWeek = (f.focus === 'run' ? 0 : gymOnly ? Math.min(4, Math.max(2, f.gymPerWeek)) : Math.min(2, Math.max(1, f.gymPerWeek))) as PlanInput['gymPerWeek']
  const common = { start: t, focus: f.focus, raceKm: f.raceKm, currentMin: f.currentMin, runsPerWeek: f.runsPerWeek as 2 | 3, longDay: f.longDay as 0 | 6, gymPerWeek, blockedDays: runs ? f.blockedDays.filter((d) => d !== f.longDay) : f.blockedDays }
  const input: PlanInput | null = gymOnly ? { ...common, goal: 'base', weeks: f.weeks } : f.goal === 'base'
    ? { ...common, goal: 'base', weeks: f.weeks }
    : f.raceDate && f.raceDate >= addDays(t, 14)
      ? { ...common, goal: 'race', raceDate: f.raceDate, raceName: f.raceName.trim() || `Lari ${km(f.raceKm)}K` }
      : null
  const layout = gymOnly ? { runs: [] as number[], gym: gymDays(gymPerWeek, common.blockedDays) } : weekLayout(common)
  const dayNames = (ds: number[]) => ds.map((d) => DAYS.find((x) => x.d === d)!.l).join(', ')
  const toggleDay = (d: number) => setF({ ...f, blockedDays: f.blockedDays.includes(d) ? f.blockedDays.filter((x) => x !== d) : [...f.blockedDays, d] })
  const preview = input ? generatePlan(input) : null
  const longs = preview?.weeks.map((w) => w.longMin ?? 0).filter(Boolean) ?? []

  function next() {
    setErr('')
    if (step === 0) {
      const rest = num(f.rest)
      if (!f.name.trim()) return setErr('Isi nama dulu.')
      if (!f.birthDate || f.birthDate > addDays(t, -365 * 12)) return setErr('Isi tanggal lahir.')
      if (f.rest.trim() && (!rest || rest < 35 || rest > 100)) return setErr('HR istirahat biasanya 45–80. Kalau tidak tahu, kosongkan saja.')
    }
    if (step === 1 && !input) return setErr(`Pilih tanggal race paling cepat ${formatDate(addDays(t, 14))} (minimal 2 minggu persiapan), atau pilih Bangun stamina.`)
    setStep(step + 1)
  }

  async function finish(e: React.MouseEvent) {
    if (!input) return
    const origin = originOf(e)
    // Tanpa jam/band: HR istirahat diperkirakan 70 (rata-rata dewasa) hanya untuk menghitung batas HR easy.
    const known = num(f.rest)
    const rest = known ?? 70
    const p: Profile = {
      name: f.name.trim(), birthDate: f.birthDate, restingHrBaseline: rest, trackHr: known != null, ...hrDefaults(f.birthDate, rest),
      raceDate: input.raceDate, raceName: input.raceName, trackBp: f.htn && f.trackBp, medName: f.htn ? f.medName.trim() || undefined : undefined,
      plan: { kind: 'generated', input },
    }
    await saveProfile(p)
    celebrate(origin)
    location.hash = href('beranda')
    await refresh()
  }

  return (
    <div className="page onboarding">
      <header className="page-h">
        <p className="eyebrow">Langkah {step + 1} dari 3</p>
        <h1>{['Kenalan dulu', 'Tujuanmu', 'Kondisi & jadwal'][step]}</h1>
        <div className="steps" aria-hidden>{[0, 1, 2].map((i) => <span key={i} className={i <= step ? 'on' : ''} />)}</div>
      </header>

      {step === 0 && (
        <Card>
          <div className="form">
            <Field label="Nama panggilan"><input value={f.name} onChange={set('name')} autoComplete="given-name" /></Field>
            <Field label="Tanggal lahir"><input type="date" value={f.birthDate} onChange={set('birthDate')} /></Field>
            <Field label="HR istirahat (opsional)" hint="Kalau punya jam/band: lihat saat baru bangun. Tidak punya? Kosongkan saja, cek pagi cukup pakai jam tidur dan rasa badan."><input inputMode="numeric" value={f.rest} onChange={set('rest')} placeholder="mis. 60" /></Field>
            <label className="check"><input type="checkbox" checked={f.htn} onChange={set('htn')} /> Saya punya darah tinggi (hipertensi)</label>
            {f.htn && (
              <>
                <Field label="Obat tensi rutin (kosongkan kalau tidak ada)"><input value={f.medName} onChange={set('medName')} placeholder="mis. Amlodipin" /></Field>
                <label className="check"><input type="checkbox" checked={f.trackBp} onChange={set('trackBp')} /> Saya punya tensimeter dan ingin mencatat tensi</label>
              </>
            )}
            <p className="hint">Punya penyakit jantung, darah tinggi, atau pernah nyeri dada saat olahraga? Konsultasikan ke dokter dulu sebelum mulai.</p>
          </div>
        </Card>
      )}

      {step === 1 && (
        <Card>
          <div className="form">
            <div className="field">
              <span className="field-l">Mau latihan apa?</span>
              <Segmented value={f.focus} options={[{ value: 'run', label: 'Lari' }, { value: 'gym', label: 'Gym' }, { value: 'both', label: 'Lari + gym' }]} onChange={(v) => setF({ ...f, focus: v as TrainingFocus, gymPerWeek: v === 'gym' ? Math.max(3, f.gymPerWeek) : Math.min(2, Math.max(1, f.gymPerWeek)) })} />
            </div>
            {gymOnly ? (
              <>
                <div className="field">
                  <span className="field-l">Lama program</span>
                  <Segmented value={String(f.weeks)} options={[8, 12, 16].map((w) => ({ value: String(w), label: `${w} minggu` }))} onChange={(v) => setF({ ...f, weeks: Number(v) })} />
                </div>
                <p className="hint">Program gym full body A/B: 2 minggu belajar teknik, lalu beban naik bertahap, deload tiap minggu ke-4. Jalan santai opsional untuk jantung.</p>
              </>
            ) : (<>
            <div className="field">
              <span className="field-l">Tujuan lari</span>
              <Segmented value={f.goal} options={[{ value: 'base', label: 'Bangun stamina' }, { value: 'race', label: 'Persiapan race' }]} onChange={(v) => setF({ ...f, goal: v as 'race' | 'base' })} />
            </div>
            {f.goal === 'base' ? (
              <>
                <div className="field">
                  <span className="field-l">Target: lari tanpa henti sejauh</span>
                  <Segmented value={String(f.raceKm)} options={[5, 10].map((d) => ({ value: String(d), label: `${d} km` }))} onChange={(v) => setF({ ...f, raceKm: Number(v) })} />
                </div>
                <div className="field">
                  <span className="field-l">Lama program</span>
                  <Segmented value={String(f.weeks)} options={[8, 12, 16].map((w) => ({ value: String(w), label: `${w} minggu` }))} onChange={(v) => setF({ ...f, weeks: Number(v) })} />
                </div>
                <p className="hint">Tanpa tanggal race. Di minggu terakhir ada tes {f.raceKm} km tanpa henti; setelah itu susun rencana berikutnya.</p>
              </>
            ) : (
              <>
                <Field label="Nama race"><input value={f.raceName} onChange={set('raceName')} placeholder="mis. Jakarta Running Festival" /></Field>
                <Field label="Tanggal race"><input type="date" value={f.raceDate} min={addDays(t, 14)} onChange={set('raceDate')} /></Field>
                <div className="field">
                  <span className="field-l">Jarak</span>
                  <Segmented value={String(f.raceKm)} options={DISTANCES.map((d) => ({ value: String(d), label: `${km(d)}K` }))} onChange={(v) => setF({ ...f, raceKm: Number(v) })} />
                </div>
              </>
            )}
            </>)}
          </div>
        </Card>
      )}

      {step === 2 && (
        <>
          <Card>
            <div className="form">
              {runs && <>
              <div className="field">
                <span className="field-l">Lari nonstop terlama saat ini</span>
                <Segmented value={String(f.currentMin)} options={[5, 10, 20, 30, 45, 60].map((m) => ({ value: String(m), label: m === 5 ? '<10\'' : `${m}'` }))} onChange={(v) => setF({ ...f, currentMin: Number(v) })} />
              </div>
              <div className="field">
                <span className="field-l">Lari per minggu</span>
                <Segmented value={String(f.runsPerWeek)} options={[{ value: '2', label: '2x' }, { value: '3', label: '3x' }]} onChange={(v) => setF({ ...f, runsPerWeek: Number(v) as 2 | 3 })} />
              </div>
              <div className="field">
                <span className="field-l">Long run di hari</span>
                <Segmented value={String(f.longDay)} options={[{ value: '6', label: 'Sabtu' }, { value: '0', label: 'Minggu' }]} onChange={(v) => setF({ ...f, longDay: Number(v) as 0 | 6, blockedDays: f.blockedDays.filter((d) => d !== Number(v)) })} />
              </div>
              </>}
              <div className="field">
                <span className="field-l">Hari yang <b>tidak bisa</b> latihan (lembur, dinas, dll.)</span>
                <div className="chips">
                  {DAYS.filter((x) => !runs || x.d !== f.longDay).map((x) => (
                    <button key={x.d} type="button" className={`chip-btn ${f.blockedDays.includes(x.d) ? 'on' : ''}`} aria-pressed={f.blockedDays.includes(x.d)} onClick={() => toggleDay(x.d)}>{x.l}</button>
                  ))}
                </div>
              </div>
              {f.focus !== 'run' && (
                <div className="field">
                  <span className="field-l">Gym per minggu</span>
                  <Segmented value={String(gymPerWeek)} options={(gymOnly ? [2, 3, 4] : [1, 2]).map((n) => ({ value: String(n), label: `${n}x` }))} onChange={(v) => setF({ ...f, gymPerWeek: Number(v) })} />
                </div>
              )}
            </div>
          </Card>
          {preview && (
            <aside className="note">
              <Icon name="bolt" size={18} />
              {gymOnly ? (
                <div>
                  <p><b>{preview.weeks.length} minggu: {preview.name}.</b> Gym A dan B bergantian, beban naik bertahap, deload tiap minggu ke-4.</p>
                  <p className="small">Gym: {dayNames(layout.gym)}.{layout.gym.length < gymPerWeek ? ` Hari kosong hanya cukup untuk ${layout.gym.length}x gym.` : ''}</p>
                </div>
              ) : (
              <div>
                <p><b>{preview.weeks.length} minggu: {preview.name}.</b> Long run naik dari {longs[0]}' ke {Math.max(...longs)}', deload tiap minggu ke-4{input!.goal === 'race' ? ', lalu taper sebelum race' : ''}.</p>
                {input!.goal === 'race' && Math.max(...longs) < peakLongMin(f.raceKm) && <p>Waktu persiapan cukup pendek: long run belum sampai {peakLongMin(f.raceKm)}'. Race tetap bisa, dengan target finish nyaman.</p>}
                {input!.goal === 'base' && Math.max(...longs) < baseLongMin(f.raceKm) && <p>Programnya cukup pendek untuk target ini; long run belum sampai {baseLongMin(f.raceKm)}'. Pilih program lebih lama kalau ingin lebih santai.</p>}
                <p className="small">Lari: {dayNames(layout.runs)}{layout.gym.length ? ` · Gym: ${dayNames(layout.gym)}` : ''}. Semua lari easy, tidak pernah 2 hari berturut-turut.</p>
                {layout.runs.length < f.runsPerWeek && <p className="small">Hari kosong tidak cukup untuk {f.runsPerWeek}x lari tanpa berurutan, jadi lari {layout.runs.length}x seminggu.</p>}
                {f.currentMin < 15 && <p className="small">Minggu-minggu awal pakai lari-jalan (lari 2' / jalan 1').</p>}
              </div>
              )}
            </aside>
          )}
        </>
      )}

      {err && <p className="error" role="alert">{err}</p>}
      <div className="row">
        {step > 0 && <button className="btn ghost" onClick={() => { setErr(''); setStep(step - 1) }}>Kembali</button>}
        {!needsOnboarding && step === 0 && <a className="btn ghost" href={href('saya')}>Batal</a>}
        <span className="grow" />
        {step < 2 ? <button className="btn primary" onClick={next}>Lanjut</button> : <button className="btn primary" onClick={finish} disabled={!input}>Mulai latihan</button>}
      </div>
      {needsOnboarding && step === 0 && <Restore onDone={refresh} />}
    </div>
  )
}

/** HP baru tapi sudah punya file cadangan: pulihkan semuanya, termasuk profil. */
function Restore({ onDone }: { onDone: () => Promise<void> }) {
  const ref = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')
  async function restore(file: File) {
    try {
      await importAll(JSON.parse(await file.text()), { includeProfile: true })
      await onDone()
    } catch (e) {
      setMsg(`Gagal memulihkan: ${(e as Error).message}`)
    }
  }
  return (
    <p className="small muted center">
      Sudah pernah pakai aplikasi ini? <button className="link small" onClick={() => ref.current?.click()}>Pulihkan dari file cadangan</button>
      <input ref={ref} type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && restore(e.target.files[0])} />
      {msg && <span className="error block">{msg}</span>}
    </p>
  )
}

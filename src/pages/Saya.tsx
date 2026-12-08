import { useEffect, useRef, useState } from 'react'
import { FoodAiCard } from '../components/FoodAiCard'
import { PasteImport } from '../components/PasteImport'
import { ShoesCard } from '../components/ShoesCard'
import { StravaCard } from '../components/StravaCard'
import { Card, Field, num, PageHeader } from '../components/ui'
import { MoveToggle } from '../components/MoveDemo'
import { COOLDOWN, GYM_RULES, moveFor, WARMUP } from '../data/gym'
import { downloadBackup } from '../lib/backup'
import { focusOf, gymProgram, hasCoach, plan, sessionOn } from '../data/plan'
import { disableNotif, enableNotif, notifEnabled, notifSupport, showTestNotif, type NotifSupport } from '../lib/notify'
import { formatDate, today } from '../lib/date'
import { href } from '../lib/router'
import { importAll, saveProfile, wipeAll } from '../lib/db'
import { formatMedSchedule, parseMedSchedule } from '../lib/meds'
import { useInstallPrompt } from '../lib/pwa'
import { STOP_SIGNS } from '../lib/safety'
import { coachSummary } from '../lib/stats'
import { useData } from '../lib/store'
import { ageOn, easyCapFor, karvonenZones, mafHr, observedMaxHr, recentRestingHr, tanakaMaxHr } from '../lib/zones'

export function Saya() {
  const { profile } = useData()
  const focus = focusOf(profile)
  return (
    <div className="page">
      <PageHeader eyebrow="Profil, pengaturan, panduan" title="Saya" />
      <PlanCard />
      {hasCoach(profile) && <CoachCard />}
      <ProfileForm key={`${profile.restingHrBaseline}-${profile.maxHr}-${profile.easyCap}`} />
      {focus !== 'gym' && <ShoesCard />}
      <h2 className="section-h">Pengaturan & data</h2>
      <NotifCard />
      <StravaCard />
      <FoodAiCard />
      <DataTools />
      <ShareAppCard />
      <h2 className="section-h">Panduan</h2>
      {focus !== 'gym' && <Zones />}
      <Safety />
      {focus !== 'run' && <GymGuide />}
      <RaceDay />
      <About />
    </div>
  )
}

function Zones() {
  const { profile, daily, runs, refresh } = useData()
  const zones = karvonenZones(profile.restingHrBaseline, profile.maxHr)
  const age = ageOn(profile.birthDate, today())
  const recent = recentRestingHr(daily, today())
  const peak = observedMaxHr(runs)
  const formula = tanakaMaxHr(age)
  // Rencana otomatis: batas easy dihitung dari zona, jadi ikut diperbarui. Rencana dari coach: batas easy tetap.
  const generated = profile.plan?.kind === 'generated'
  const restOffer = recent && Math.abs(recent.avg - profile.restingHrBaseline) >= 2 ? recent.avg : undefined
  const maxOffer = peak && peak.hr > profile.maxHr ? peak.hr : undefined

  async function apply(patch: { restingHrBaseline?: number; maxHr?: number }) {
    const next = { ...profile, ...patch }
    await saveProfile(generated ? { ...next, easyCap: easyCapFor(next.restingHrBaseline, next.maxHr) } : next)
    await refresh()
  }
  return (
    <Card title="Zona HR (Karvonen)">
      <p className="muted small">HR istirahat {profile.restingHrBaseline}, HR maks ~{profile.maxHr}. Batas lari easy: <b>≤{profile.easyCap}</b>. Cek silang MAF (180 − {age}{profile.medName ? ' − 10 karena obat' : ''}) = {mafHr(age, !!profile.medName)}.</p>
      <table className="zones">
        <tbody>
          {zones.map((z) => (
            <tr key={z.id} className={z.id}>
              <td><span className="zdot" aria-hidden />{z.name}</td>
              <td className="mono">{z.low}{z.high ? `–${z.high}` : '+'}</td>
              <td className="muted small">{z.use}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="zone-src">
        <p className="small">
          <b>HR istirahat {profile.restingHrBaseline}.</b>{' '}
          {recent ? `Rata-rata 14 hari terakhir ${recent.avg} (${recent.n} catatan).` : 'Isi HR istirahat tiap pagi; setelah 5 catatan aplikasi bisa menyarankan angka terbaru.'}
        </p>
        {restOffer && (
          <div className="row wrap">
            <button className="btn small" onClick={() => apply({ restingHrBaseline: restOffer })}>Pakai {restOffer}</button>
            <span className="hint">Batas "kurang pulih" ikut jadi ≥{restOffer + 7}.</span>
          </div>
        )}
        <p className="small">
          <b>HR maks {profile.maxHr}.</b>{' '}
          {peak ? `Tertinggi tercatat ${peak.hr} (${formatDate(peak.date)}).` : 'Belum ada HR maks dari lari yang dicatat.'}{' '}
          Rumus usia (208 − 0,7 × {age}) = {formula}.
        </p>
        {maxOffer && <div className="row"><button className="btn small" onClick={() => apply({ maxHr: maxOffer })}>Pakai {maxOffer}</button></div>}
        <p className="hint">HR tertinggi yang benar-benar terukur (mis. di akhir race) lebih akurat daripada rumus.{generated ? ' Batas easy ikut dihitung ulang.' : ` Batas easy ${profile.easyCap} tetap dari coach.`}</p>
      </div>
    </Card>
  )
}

function Safety() {
  const { profile } = useData()
  return (
    <Card title={profile.trackBp ? 'Aturan tensi (wajib)' : 'Aturan keamanan'}>
      {profile.trackBp && <table className="rules-t">
        <tbody>
          <tr><td><span className="badge lv-green">✓ &lt; 140/90</span></td><td>Latihan sesuai rencana.</td></tr>
          <tr><td><span className="badge lv-yellow">! 140–159 / 90–99</span></td><td>Boleh latihan, tapi jangan naikkan beban, tanpa strides, patuhi batas HR easy.</td></tr>
          <tr><td><span className="badge lv-red">✕ ≥ 160/100</span></td><td>Jangan latihan, jalan santai, ulang cek.</td></tr>
          <tr><td><span className="badge lv-critical">✕ ≥ 180/110</span></td><td>Jangan latihan, hubungi dokter.</td></tr>
        </tbody>
      </table>}
      <p className="small">HR istirahat naik &gt;7 bpm dari biasanya → ganti jadi jalan santai. Tidur 5–6 jam → gym 1–2 set, lari lebih pendek. Tidur &lt;5 jam → skip, jalan 20'.</p>
      <p className="small"><b>Napas saat angkat beban:</b> hembuskan saat fase berat, tarik saat turun. Jangan menahan napas / mengejan (Valsalva).</p>
      {profile.medName && <p className="small"><b>{profile.medName}:</b> waspada pusing saat berdiri tiba-tiba. Pendinginan bertahap. Jangan ubah dosis sendiri.</p>}
      {profile.medName && profile.medNotes?.trim() && (
        <>
          <p className="small"><b>Aturan dari dokter:</b></p>
          <ul className="small">{profile.medNotes.split('\n').map((x) => x.trim()).filter(Boolean).map((x) => <li key={x}>{x}</li>)}</ul>
        </>
      )}
      <p className="small"><b>Berhenti & cari pertolongan:</b> {STOP_SIGNS.join('; ').toLowerCase()}.</p>
      <p className="muted small">Aplikasi ini alat bantu catatan, bukan pengganti dokter.</p>
    </Card>
  )
}

function GymGuide() {
  return (
    <Card title="Panduan gym">
      <ul className="small">{GYM_RULES.map((r) => <li key={r}>{r}</li>)}</ul>
      <p className="small">{WARMUP}<br />{COOLDOWN}</p>
      <div className="two">
        {(['A', 'B'] as const).map((w) => (
          <div key={w}>
            <h3>Gym {w}</h3>
            <ol className="small gym-guide">{gymProgram(w).map((e) => (
              <li key={e.name}>{e.name}, {e.prescription} <MoveToggle id={moveFor(e)} name={e.name} /></li>
            ))}</ol>
          </div>
        ))}
      </div>
    </Card>
  )
}

function RaceDay() {
  const { race, raceTips } = plan()
  if (!race || !raceTips.length || race.date < today()) return null
  return (
    <Card title={`Strategi race ${formatDate(race.date)}`}>
      <ul className="small">{plan().raceTips.map((tip) => <li key={tip}>{tip}</li>)}</ul>
    </Card>
  )
}

function NotifCard() {
  const [support, setSupport] = useState<NotifSupport | null>(null)
  const [on, setOn] = useState(false)
  const [msg, setMsg] = useState('')
  useEffect(() => {
    notifSupport().then(setSupport).catch(() => setSupport('no-notification'))
    notifEnabled().then(setOn).catch(() => {})
  }, [])
  if (!support) return null

  async function toggle() {
    if (on) {
      await disableNotif()
      setOn(false)
      setMsg('Notifikasi dimatikan.')
      return
    }
    const err = await enableNotif(plan().schedule, today())
    setOn(!err)
    setMsg(err ?? 'Aktif. Notifikasi jadwal muncul sekali sehari setelah jam 05.00.')
  }

  return (
    <Card title="Notifikasi jadwal">
      <p className="small">Sekali sehari, HP menampilkan sesi latihan hari itu, walau Rusukaina sedang tertutup.</p>
      {support === 'ok' ? (
        <>
          <div className="row wrap">
            <button className={`btn ${on ? '' : 'primary'}`} onClick={toggle}>{on ? 'Matikan notifikasi' : 'Aktifkan notifikasi'}</button>
            {on && <button className="btn ghost" onClick={() => showTestNotif(sessionOn(today())).catch(() => setMsg('Gagal menampilkan notifikasi.'))}>Kirim contoh</button>}
          </div>
          <p className="hint">Jam pastinya diatur browser (biasanya pagi atau saat HP tersambung internet), jadi bisa tidak tepat jam 05.00. Butuh Chrome di Android dan Rusukaina terpasang di layar utama.</p>
        </>
      ) : (
        <p className="small muted">{support === 'no-notification' ? 'Browser ini tidak mendukung notifikasi.' : 'Browser ini belum mendukung pengingat di latar belakang. Coba buka Rusukaina di Chrome Android dan pasang ke layar utama.'}</p>
      )}
      {msg && <p role="status" className="small">{msg}</p>}
    </Card>
  )
}

function PlanCard() {
  const { profile } = useData()
  const p = plan()
  const generated = profile.plan?.kind === 'generated'
  return (
    <Card title="Rencana latihan">
      <p className="small">
        <b>{p.name ?? p.race?.name ?? 'Rencana latihan'}</b>{p.race ? ` · race ${formatDate(p.race.date)}` : ''}. {p.weeks.length} minggu, {formatDate(p.start)} – {formatDate(p.end)}.{' '}
        {generated ? 'Disusun otomatis dari jawabanmu.' : 'Rencana dari coach.'}
      </p>
      <a className="btn small" href={href('mulai')}>Susun ulang rencana</a>
      <p className="hint">Catatan lari, gym, dan harian tetap aman; hanya jadwal yang berubah.{generated ? '' : ' Rencana dari coach akan diganti rencana otomatis.'}</p>
    </Card>
  )
}

/** Bagikan aplikasi ke teman: tiap HP punya data dan rencana sendiri dari onboarding. */
function ShareAppCard() {
  const [msg, setMsg] = useState('')
  const url = `${location.origin}${location.pathname}`
  const text = 'Coba Rusukaina, aplikasi latihan lari & gym. Buka linknya, jawab 3 pertanyaan, rencanamu langsung jadi. Data tersimpan di HP-mu sendiri.'
  async function share() {
    if (navigator.share) {
      try { await navigator.share({ title: 'Rusukaina', text, url }); return } catch { return /* dibatalkan */ }
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`)
      setMsg('Link disalin. Tempel ke chat temanmu.')
    } catch {
      setMsg(`Salin manual: ${url}`)
    }
  }
  return (
    <Card title="Bagikan ke teman">
      <p className="small">Temanmu cukup buka link ini. Saat pertama dibuka, aplikasi menanyakan tujuan, kemampuan lari sekarang, dan hari yang tidak bisa latihan, lalu menyusun rencana sesuai kondisinya.</p>
      <ul className="small tight">
        <li>Datanya tersimpan di HP masing-masing, tidak ada akun dan kamu tidak bisa melihat datanya (begitu juga sebaliknya).</li>
        <li>Batas HR easy dihitung dari HR istirahat dan umurnya sendiri.</li>
        <li>Fitur tensi & obat hanya muncul kalau dia mengisinya.</li>
      </ul>
      <button className="btn primary" type="button" onClick={share}>Bagikan link</button>
      <p role="status" className="small saved-msg">{msg}</p>
    </Card>
  )
}

/** Kirim laporan ke coach dan terima data dari coach. Hanya untuk profil dengan rencana dari coach. */
function CoachCard() {
  const { runs, walks, daily, gym, foods, profile } = useData()
  const [msg, setMsg] = useState('')
  const summary = coachSummary({ runs, walks, daily, gym, foods, until: today(), days: 7, medTimes: profile.medSchedule?.map((x) => x.time) })

  async function copySummary() {
    try {
      await navigator.clipboard.writeText(summary)
      setMsg('Ringkasan disalin. Tempel ke chat coach.')
    } catch {
      setMsg('Tidak bisa menyalin otomatis; pilih teks di bawah lalu salin manual.')
    }
  }

  async function share() {
    try {
      await navigator.share({ title: 'Laporan latihan', text: summary })
    } catch { /* dibatalkan */ }
  }

  return (
    <Card title="Coach">
      <p className="small">Kirim ringkasan 7 hari ke chat coach. Data latihan dari coach (teks JSON) cukup ditempel di bawah, atau lewat tombol + › Tempel dari coach.</p>
      <div className="row wrap">
        <button className="btn primary" onClick={copySummary}>Salin ringkasan 7 hari</button>
        {'share' in navigator && <button className="btn" onClick={share}>Bagikan…</button>}
      </div>
      {msg && <p role="status" className="small">{msg}</p>}
      <details>
        <summary className="small">Tempel teks JSON dari coach</summary>
        <PasteImport />
      </details>
      <details>
        <summary className="small">Pratinjau ringkasan</summary>
        <pre className="summary">{summary}</pre>
      </details>
    </Card>
  )
}

/** Cadangan & pindah HP: berlaku untuk semua pengguna. */
function DataTools() {
  const { refresh } = useData()
  const [msg, setMsg] = useState('')
  const [confirmWipe, setConfirmWipe] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  async function doExport() {
    await downloadBackup()
    await refresh()
    setMsg('File cadangan diunduh.')
  }

  async function doImport(text: string) {
    try {
      const res = await importAll(JSON.parse(text))
      await refresh()
      setMsg(`Impor selesai: ${res.runs} lari, ${res.daily} catatan harian, ${res.gym} gym, ${res.marks} tanda jadwal${res.foods ? `, ${res.foods} makanan` : ''}.`)
    } catch (e) {
      setMsg(`Gagal impor: ${e instanceof SyntaxError ? 'file bukan JSON yang utuh' : (e as Error).message}`)
    }
  }

  return (
    <Card title="Cadangan & pindah HP">
      <p className="small">Semua data tersimpan di HP ini saja, tanpa akun, dan tetap jalan tanpa internet. Simpan file cadangan sesekali; pakai file itu untuk memulihkan data di HP baru.</p>
      <div className="row wrap">
        <button className="btn" onClick={doExport}>Simpan cadangan (JSON)</button>
        <button className="btn" onClick={() => fileRef.current?.click()}>Pulihkan dari file</button>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) await doImport(await f.text()) }} />
      </div>
      {msg && <p role="status" className="small">{msg}</p>}
      <div className="danger-zone">
        {confirmWipe ? (
          <>
            <span className="small">Hapus semua data di perangkat ini? Simpan cadangan dulu kalau perlu.</span>
            <button className="btn danger" onClick={async () => { await wipeAll(); await refresh(); setConfirmWipe(false); setMsg('Semua data dihapus.') }}>Ya, hapus</button>
            <button className="btn ghost" onClick={() => setConfirmWipe(false)}>Batal</button>
          </>
        ) : (
          <button className="link danger" onClick={() => setConfirmWipe(true)}>Hapus semua data…</button>
        )}
      </div>
    </Card>
  )
}

function ProfileForm() {
  const { profile, refresh } = useData()
  const [f, setF] = useState({
    name: profile.name, birthDate: profile.birthDate, rest: String(profile.restingHrBaseline), max: String(profile.maxHr), cap: String(profile.easyCap),
    trackBp: profile.trackBp, trackHr: profile.trackHr !== false, medName: profile.medName ?? '', medStart: profile.medStart ?? '',
    medSchedule: formatMedSchedule(profile.medSchedule), medNotes: profile.medNotes ?? '',
  })
  const [ok, setOk] = useState(false)
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const value = e.target instanceof HTMLInputElement && e.target.type === 'checkbox' ? e.target.checked : e.target.value
    // Ganti obat → tanggal mulai otomatis hari ini (masih bisa diubah sebelum disimpan).
    const medStart = k === 'medName' && f.medStart === (profile.medStart ?? '') && value !== (profile.medName ?? '') ? today() : f.medStart
    setF({ ...f, medStart, [k]: value })
    setOk(false)
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault()
    await saveProfile({
      ...profile, name: f.name.trim() || profile.name, birthDate: f.birthDate || profile.birthDate,
      restingHrBaseline: num(f.rest) ?? profile.restingHrBaseline, maxHr: num(f.max) ?? profile.maxHr, easyCap: num(f.cap) ?? profile.easyCap,
      trackBp: f.trackBp, trackHr: f.trackHr, medName: f.medName.trim() || undefined, medStart: f.medStart || undefined,
      medSchedule: parseMedSchedule(f.medSchedule).length ? parseMedSchedule(f.medSchedule) : undefined, medNotes: f.medNotes.trim() || undefined,
    })
    await refresh()
    setOk(true)
  }
  return (
    <Card title="Profil">
      <form className="form" onSubmit={submit}>
        <div className="row2">
          <Field label="Nama"><input value={f.name} onChange={set('name')} /></Field>
          <Field label="Tanggal lahir"><input type="date" value={f.birthDate} onChange={set('birthDate')} /></Field>
        </div>
        <div className="row3">
          <Field label={f.trackHr ? 'HR istirahat normal' : 'HR istirahat (perkiraan)'}><input inputMode="numeric" value={f.rest} onChange={set('rest')} /></Field>
          <Field label="HR maks"><input inputMode="numeric" value={f.max} onChange={set('max')} /></Field>
          <Field label="Batas HR easy"><input inputMode="numeric" value={f.cap} onChange={set('cap')} /></Field>
        </div>
        <p className="hint">Ubah angka ini hanya setelah diskusi dengan {hasCoach(profile) ? 'coach atau dokter' : 'dokter'}. Zona HR dihitung ulang otomatis.</p>
        <label className="check"><input type="checkbox" checked={f.trackHr} onChange={set('trackHr')} /> Saya punya jam/band (catat HR istirahat tiap pagi)</label>
        <label className="check"><input type="checkbox" checked={f.trackBp} onChange={set('trackBp')} /> Saya punya tensimeter (tampilkan input & grafik tensi)</label>
        <Field label="Obat tensi rutin (kosongkan kalau tidak ada)"><input value={f.medName} onChange={set('medName')} placeholder="mis. Amlodipin 5 mg" /></Field>
        {f.medName.trim() && (
          <>
            <Field label="Mulai minum obat ini"><input type="date" value={f.medStart} onChange={set('medStart')} /></Field>
            <p className="hint">7 hari pertama obat baru: semua latihan dibuat easy, tanpa strides, beban gym tidak naik.</p>
            <Field label="Jadwal minum (jam dan nama, pisahkan koma)"><input value={f.medSchedule} onChange={set('medSchedule')} placeholder="06:00 obat pagi, 18:00 obat sore" /></Field>
            <p className="hint">Muncul sebagai pengingat di Hari ini saat aplikasi dibuka.</p>
            <Field label="Aturan dari dokter (satu per baris)"><textarea rows={3} value={f.medNotes} onChange={set('medNotes')} placeholder="mis. hindari ibuprofen, pakai parasetamol" /></Field>
          </>
        )}
        <div className="row"><button className="btn primary">Simpan profil</button>{ok && <span role="status">✓ Tersimpan</span>}</div>
      </form>
    </Card>
  )
}

function About() {
  const { canInstall, install, installed } = useInstallPrompt()
  return (
    <Card title="Tentang aplikasi">
      <p className="small">PWA offline-first: bisa dipasang di layar utama tanpa Play Store / App Store. Rencana latihan disusun dari jawaban saat pertama dibuka, dan bisa disusun ulang kapan saja.</p>
      {installed ? <p className="small">✓ Sudah terpasang.</p> : canInstall ? (
        <button className="btn primary" onClick={install}>Pasang aplikasi</button>
      ) : (
        <p className="small muted">Pasang: Android/Chrome → menu ⋮ › Tambahkan ke layar utama. iPhone/Safari → Bagikan › Tambah ke Layar Utama.</p>
      )}
      <p className="muted small">Versi {__APP_VERSION__}</p>
    </Card>
  )
}

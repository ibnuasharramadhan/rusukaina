import { formatSets } from './gymSets'
import { MAX_RUNS_PER_WEEK, plan, sessionOn, weekOf } from '../data/plan'
import { averageBp, dayBp } from './bp'
import { measures } from './bodycomp'
import { totals } from './nutrition'
import { addDays, formatDate, type ISODate } from './date'
import { formatDuration, formatPace, paceSecPerKm } from './pace'
import { bpLevel } from './safety'
import type { DailyLog, FoodEntry, GymLog, PlannedSession, RunLog, SessionMark, SessionStatus } from './types'

export interface WeekStat {
  no: number
  start: ISODate
  km: number
  runs: number
  gym: number
  planned: number
  done: number
}

const isTraining = (s: PlannedSession) => s.kind !== 'rest'

/** Status sesi: tanda manual menang; kalau tidak ada, lari/gym yang tercatat di tanggal itu dihitung selesai. */
export function statusOf(s: PlannedSession, marks: Map<string, SessionMark>, runs: RunLog[], gym: GymLog[], walks: RunLog[] = []): SessionStatus | null {
  const m = marks.get(s.date)
  if (m) return m.status
  // Rencana sengaja fleksibel (mis. Rabu boleh ganti Gym B), jadi latihan apa pun yang tercatat di hari itu dihitung selesai.
  if (s.kind !== 'rest' && (runs.some((r) => r.date === s.date) || gym.some((g) => g.date === s.date))) return 'done'
  // Jalan kaki hanya menyelesaikan sesi jalan, bukan sesi lari/gym.
  if (s.kind === 'walk' && walks.some((w) => w.date === s.date)) return 'done'
  return null
}

/** Peringatan kalau lari di `date` melanggar aturan lari (maks 3/minggu, tidak 2 hari berturut-turut, tidak di hari gym/libur). */
export function runRuleWarnings(date: ISODate, runs: RunLog[]): string[] {
  const out: string[] = []
  const others = runs.filter((r) => r.date !== date)
  const plan = sessionOn(date)
  if (plan && !['easy', 'long', 'race'].includes(plan.kind)) out.push('Hari ini jadwalnya bukan lari. Hari gym/libur tidak diganti lari.')
  if (others.some((r) => r.date === addDays(date, -1) || r.date === addDays(date, 1))) out.push('Ada lari di hari sebelum/sesudahnya. Jangan lari 2 hari berturut-turut.')
  const w = weekOf(date)
  if (w && !plan?.extraRunOk) {
    const n = new Set(others.filter((r) => r.date >= w.start && r.date <= w.end).map((r) => r.date)).size
    if (n >= MAX_RUNS_PER_WEEK) out.push(`Sudah ${n} lari minggu ini. Maks ${MAX_RUNS_PER_WEEK} lari per minggu.`)
  }
  return out
}

/** Sesi latihan yang sudah lewat (sampai `until`) dan berapa yang selesai. */
export function adherence(runs: RunLog[], gym: GymLog[], marks: SessionMark[], until: ISODate, walks: RunLog[] = []): { planned: number; done: number } {
  const markMap = new Map(marks.map((m) => [m.date, m]))
  const past = plan().schedule.filter((s) => isTraining(s) && s.date <= until)
  return { planned: past.length, done: past.filter((s) => statusOf(s, markMap, runs, gym, walks) === 'done').length }
}

export function weekStats(runs: RunLog[], gym: GymLog[], marks: SessionMark[], walks: RunLog[] = []): WeekStat[] {
  const markMap = new Map(marks.map((m) => [m.date, m]))
  return plan().weeks.map((w) => {
    const inWeek = (d: ISODate) => d >= w.start && d <= w.end
    const wr = runs.filter((r) => inWeek(r.date))
    const sessions = plan().schedule.filter((s) => inWeek(s.date) && isTraining(s))
    return {
      no: w.no,
      start: w.start,
      km: Math.round(wr.reduce((a, r) => a + r.distanceKm, 0) * 100) / 100,
      runs: wr.length,
      gym: gym.filter((g) => inWeek(g.date)).length,
      planned: sessions.length,
      done: sessions.filter((s) => statusOf(s, markMap, runs, gym, walks) === 'done').length,
    }
  })
}

/** Pengingat cadangan: belum pernah ekspor, atau ekspor terakhir sudah lebih dari `days` hari. */
export function backupDue(lastExportAt: number | undefined, now: number, days = 7): boolean {
  return lastExportAt == null || now - lastExportAt > days * 86_400_000
}

/** Lari tipe race yang dicatat di hari race. */
export function raceResult(runs: RunLog[], raceDate: ISODate): RunLog | undefined {
  return runs.find((r) => r.type === 'race' && r.date === raceDate)
}

/** Rata-rata tensi dari N hari terakhir yang tercatat (pagi dan/atau malam). */
export function bpAverage(daily: DailyLog[], days: number, until: ISODate): { sys: number; dia: number; n: number } | null {
  const from = addDays(until, -(days - 1))
  const rows = daily.filter((d) => d.date >= from && d.date <= until).map(dayBp).filter((x) => !!x)
  const avg = averageBp(rows)
  return avg ? { ...avg, n: rows.length } : null
}

function medLine(d: DailyLog, times: string[], until: ISODate): string | null {
  if (!times.length || !d.medDoses) return d.medTaken === false ? 'obat terlewat' : null
  const missed = times.filter((x) => !d.medDoses!.includes(x))
  if (!missed.length) return `obat ${times.length}/${times.length}`
  return d.date < until ? `obat terlewat ${missed.join(', ')}` : `obat ${times.length - missed.length}/${times.length}`
}

/**
 * Ringkasan teks untuk ditempel ke chat coach. Sengaja plain text supaya
 * terbaca di mana saja (chat, WhatsApp, catatan).
 */
export function coachSummary(input: { runs: RunLog[]; walks?: RunLog[]; daily: DailyLog[]; gym: GymLog[]; foods?: FoodEntry[]; until: ISODate; days?: number; medTimes?: string[] }): string {
  const days = input.days ?? 7
  const from = addDays(input.until, -(days - 1))
  const inRange = (d: ISODate) => d >= from && d <= input.until
  const lines: string[] = [`Laporan latihan ${formatDate(from)} – ${formatDate(input.until)}`]

  const runs = input.runs.filter((r) => inRange(r.date))
  lines.push('', `LARI (${runs.length}x, ${runs.reduce((a, r) => a + r.distanceKm, 0).toFixed(2).replace('.', ',')} km)`)
  for (const r of runs) {
    const hr = r.avgHr ? `, HR ${r.avgHr}${r.maxHr ? `/${r.maxHr}` : ''}` : ''
    lines.push(`- ${formatDate(r.date, true)}: ${r.type}, ${String(r.distanceKm).replace('.', ',')} km, ${formatDuration(r.durationSec)}, pace ${formatPace(paceSecPerKm(r.distanceKm, r.durationSec))}${hr}${r.notes ? `. ${r.notes}` : ''}`)
  }

  const walks = (input.walks ?? []).filter((w) => inRange(w.date))
  if (walks.length) {
    lines.push('', `JALAN KAKI (${walks.length}x)`)
    for (const w of walks) lines.push(`- ${formatDate(w.date, true)}: ${String(w.distanceKm).replace('.', ',')} km, ${formatDuration(w.durationSec)}${w.avgHr ? `, HR ${w.avgHr}` : ''}`)
  }

  const gym = input.gym.filter((g) => inRange(g.date))
  lines.push('', `GYM (${gym.length}x)`)
  for (const g of gym) {
    const ex = g.exercises.filter((e) => e.setsDone > 0).map((e) => {
      const sets = (e.sets ?? []).filter((x) => x.done)
      const detail = sets.some((x) => x.reps != null || x.sec != null) ? ` ${formatSets(sets)}` : `${e.weightKg ? ` ${e.weightKg}kg` : ''} ${e.setsDone}set`
      return `${e.exercise}${detail}${e.easy ? ' (ringan)' : ''}`
    })
    lines.push(`- ${formatDate(g.date, true)}: Gym ${g.workout}${g.rpe ? `, RPE ${g.rpe}` : ''}. ${ex.join('; ')}${g.notes ? `. ${g.notes}` : ''}`)
  }

  const daily = input.daily.filter((d) => inRange(d.date))
  lines.push('', 'TENSI & HR ISTIRAHAT')
  for (const d of daily) {
    const parts = [
      d.sys && d.dia ? `${d.sys}/${d.dia}${bpLevel(d.sys, d.dia) !== 'green' ? ' (!)' : ''}` : null,
      d.sysPm && d.diaPm ? `malam ${d.sysPm}/${d.diaPm}${bpLevel(d.sysPm, d.diaPm) !== 'green' ? ' (!)' : ''}` : null,
      d.restingHr ? `HR ${d.restingHr}` : null,
      d.sleepHours != null ? `tidur ${d.sleepHours} j` : null,
      medLine(d, input.medTimes ?? [], input.until),
      d.dizzy ? 'pusing' : null,
      d.dryCough ? 'batuk kering' : null,
      d.symptoms ? `keluhan: ${d.symptoms}` : null,
      d.painAreas?.length ? `nyeri ${d.painAreas.join(', ').toLowerCase()}${d.painScore ? ` ${d.painScore}/10` : ''}` : null,
    ].filter(Boolean)
    lines.push(`- ${formatDate(d.date, true)}: ${parts.join(', ')}`)
  }
  const avg = bpAverage(input.daily, days, input.until)
  if (avg) lines.push(`Rata-rata tensi: ${avg.sys}/${avg.dia} (${avg.n} hari)`)
  const { weight, waist } = measures(input.daily)
  const w = weight.at(-1), wc = waist.at(-1)
  if (w || wc) lines.push(`Tubuh terakhir: ${[w && `berat ${w.value} kg (${formatDate(w.date)})`, wc && `lingkar perut ${wc.value} cm (${formatDate(wc.date)})`].filter(Boolean).join(', ')}`)
  const eaten = (input.foods ?? []).filter((f) => inRange(f.date))
  const foodDays = new Set(eaten.map((f) => f.date)).size
  if (foodDays) {
    const t = totals(eaten)
    lines.push(`Makan (${foodDays} hari dicatat): rata-rata ${Math.round(t.kcal / foodDays)} kkal, protein ${Math.round(t.proteinG / foodDays)} g per hari`)
  }
  return lines.join('\n')
}

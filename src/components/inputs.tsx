import { useEffect, useState } from 'react'

/** Ubah teks angka jadi number. Koma dan titik sama-sama dianggap desimal. */
export function parseNum(v: string): number | undefined {
  const t = v.trim().replace(',', '.')
  if (t === '' || t === '.') return undefined
  const n = Number(t)
  return isFinite(n) ? n : undefined
}

const show = (n?: number) => (n == null ? '' : String(n).replace('.', ','))

/**
 * Input angka yang menyimpan teks mentahnya, supaya "12," atau "12." tidak langsung terhapus saat diketik.
 * Keyboard desimal HP punya tombol koma/titik.
 */
export function NumInput({ value, onChange, decimal = true, ...rest }: {
  value?: number
  onChange: (n: number | undefined) => void
  decimal?: boolean
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) {
  const [text, setText] = useState(show(value))
  // Nilai dari luar berubah (mis. salin set sebelumnya): tampilkan, kecuali teksnya memang sudah bernilai sama.
  useEffect(() => { if (parseNum(text) !== value) setText(show(value)) }, [value]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <input
      {...rest}
      inputMode={decimal ? 'decimal' : 'numeric'}
      value={text}
      onChange={(e) => {
        const raw = e.target.value.replace(decimal ? /[^\d.,]/g : /\D/g, '')
        setText(raw)
        onChange(parseNum(raw))
      }}
    />
  )
}

function split(sec?: number): [string, string, string] {
  if (sec == null) return ['', '', '']
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60
  return [h ? String(h) : '', String(m), String(s).padStart(2, '0')]
}

/** Durasi dalam tiga kotak angka (jam, menit, detik), jadi tidak perlu mengetik titik dua. */
export function DurationInput({ value, onChange, label = 'Durasi' }: { value?: number; onChange: (sec: number | undefined) => void; label?: string }) {
  const [p, setP] = useState(() => split(value))
  useEffect(() => {
    const cur = toSec(p)
    if (cur !== value) setP(split(value))
  }, [value]) // eslint-disable-line react-hooks/exhaustive-deps
  function toSec([h, m, s]: [string, string, string]) {
    if (!h && !m && !s) return undefined
    return (Number(h) || 0) * 3600 + (Number(m) || 0) * 60 + (Number(s) || 0)
  }
  function set(i: number, v: string) {
    const next = [...p] as [string, string, string]
    next[i] = v.replace(/\D/g, '').slice(0, i === 0 ? 2 : 3)
    setP(next)
    onChange(toSec(next))
  }
  const box = (i: number, ph: string, aria: string, max?: number) => (
    <input inputMode="numeric" aria-label={`${label}: ${aria}`} placeholder={ph} value={p[i]} onChange={(e) => set(i, e.target.value)}
      className={max && Number(p[i]) >= max ? 'bad' : ''} />
  )
  return (
    <div className="dur" role="group" aria-label={label}>
      {box(0, '0', 'jam')}<span>j</span>
      {box(1, '36', 'menit', 60)}<span>m</span>
      {box(2, '02', 'detik', 60)}<span>d</span>
    </div>
  )
}

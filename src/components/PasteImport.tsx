import { useRef, useState } from 'react'
import { importAll, looksLikeExport } from '../lib/db'
import { useData } from '../lib/store'

/** Tempel teks JSON dari coach. Teks utuh langsung diimpor saat ditempel, jadi tidak perlu mencari tombol di balik keyboard. */
export function PasteImport({ autoFocus, onDone }: { autoFocus?: boolean; onDone?: () => void }) {
  const { refresh } = useData()
  const [pasted, setPasted] = useState('')
  const [msg, setMsg] = useState('')
  const msgRef = useRef<HTMLParagraphElement>(null)

  async function run(text: string) {
    ;(document.activeElement as HTMLElement | null)?.blur()
    try {
      const res = await importAll(JSON.parse(text))
      await refresh()
      setMsg(`Impor selesai: ${res.runs} lari, ${res.daily} catatan harian, ${res.gym} gym, ${res.marks} tanda jadwal${res.foods ? `, ${res.foods} makanan` : ''}.`)
      setPasted('')
      onDone?.()
    } catch (e) {
      setMsg(`Gagal impor: ${e instanceof SyntaxError ? 'teks bukan JSON yang utuh, pastikan tersalin semua' : (e as Error).message}`)
    }
    requestAnimationFrame(() => msgRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }))
  }

  return (
    <div className="paste-import">
      <textarea
        aria-label="Teks JSON untuk impor"
        rows={4}
        autoFocus={autoFocus}
        value={pasted}
        placeholder="Tempel teks JSON dari coach di sini"
        onChange={(e) => setPasted(e.target.value)}
        onPaste={(e) => {
          const text = e.clipboardData.getData('text')
          if (!looksLikeExport(text)) return
          e.preventDefault()
          setPasted(text)
          void run(text)
        }}
      />
      <button className="btn primary block" disabled={!pasted.trim()} onClick={() => run(pasted)}>Impor teks</button>
      {msg && <p ref={msgRef} role="status" className="small paste-msg">{msg}</p>}
    </div>
  )
}

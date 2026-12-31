import { RefObject, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from './icons'

const bands = [60, 250, 1000, 4000, 12000]

export default function Tools({ audio, level, tap }: { tap: { current: AnalyserNode | undefined }; audio: RefObject<HTMLMediaElement>; level: number }) {
  const [gains, setGains] = useState<number[]>(() => JSON.parse(localStorage.getItem('orutu-eq') || '[0,0,0,0,0]'))
  const [fx] = useState(() => localStorage.getItem('orutu-fx') === '1')
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    addEventListener('keydown', esc)
    return () => removeEventListener('keydown', esc)
  }, [])
  const [rate, setRate] = useState(1)
  const [a, setA] = useState<number>()
  const [b, setB] = useState<number>()
  const [sleep, setSleep] = useState(0)
  const filters = useRef<BiquadFilterNode[]>([])
  const latest = useRef(gains)
  latest.current = gains
  const master = useRef<GainNode>()
  const loud = useRef(level)
  loud.current = level
  useEffect(() => {
    if (!fx) audio.current!.volume = level
    else if (master.current) master.current.gain.value = level
  }, [level])

  useEffect(() => {
    const el = audio.current!
    let ctx: AudioContext | undefined
    const connect = () => {
      if (!fx) return
      if (!ctx) {
        ctx = new AudioContext()
        filters.current = bands.map((f, i) => {
          const n = ctx!.createBiquadFilter()
          n.type = 'peaking'; n.frequency.value = f; n.gain.value = latest.current[i]
          return n
        })
        const end = filters.current.reduce<AudioNode>((prev, n) => prev.connect(n), ctx.createMediaElementSource(el))
        master.current = ctx.createGain()
        master.current.gain.value = loud.current
        tap.current = ctx.createAnalyser()
        end.connect(tap.current).connect(master.current).connect(ctx.destination)
      }
      ctx.resume()
    }
    el.addEventListener('play', connect)
    return () => el.removeEventListener('play', connect)
  }, [])

  useEffect(() => {
    filters.current.forEach((n, i) => { n.gain.value = gains[i] })
    localStorage.setItem('orutu-eq', JSON.stringify(gains))
  }, [gains])

  useEffect(() => {
    const el = audio.current!
    el.defaultPlaybackRate = el.playbackRate = rate
  }, [rate])

  useEffect(() => {
    const el = audio.current!
    const loop = () => { if (a !== undefined && b !== undefined && el.currentTime >= b) el.currentTime = a }
    const reset = () => { setA(undefined); setB(undefined) }
    el.addEventListener('timeupdate', loop)
    el.addEventListener('loadstart', reset)
    return () => { el.removeEventListener('timeupdate', loop); el.removeEventListener('loadstart', reset) }
  }, [a, b])

  useEffect(() => {
    if (!sleep) return
    const t = setTimeout(() => { audio.current!.pause(); setSleep(0) }, sleep * 60000)
    return () => clearTimeout(t)
  }, [sleep])

  const mark = () => {
    const now = audio.current!.currentTime
    if (a === undefined) setA(now)
    else if (b === undefined && now > a) setB(now)
    else { setA(undefined); setB(undefined) }
  }

  return <>
    <button aria-pressed={open} onClick={() => setOpen(!open)} title="Sound tools" aria-label="Sound tools"><Icon n="tune" /></button>
    {open && createPortal(<div className="panel">
    <div className="head"><b>Sound tools</b><button className="close" aria-label="Close" title="Close (Esc)" onClick={() => setOpen(false)}>✕</button></div>
    <label><input type="checkbox" checked={fx} onChange={e => { localStorage.setItem('orutu-fx', e.target.checked ? '1' : '0'); location.reload() }} /> Equalizer and spectrum (restarts playback)</label>
    <label>Speed <select value={rate} onChange={e => setRate(+e.target.value)}>
      {[0.5, 0.75, 1, 1.25, 1.5, 2].map(r => <option key={r} value={r}>{r}×</option>)}
    </select></label>
    <button onClick={mark}>{a === undefined ? 'Set loop start' : b === undefined ? 'Set loop end' : 'Clear loop'}</button>
    <label>Sleep timer <select value={sleep} onChange={e => setSleep(+e.target.value)}>
      {[0, 15, 30, 60].map(m => <option key={m} value={m}>{m ? `${m} minutes` : 'Off'}</option>)}
    </select></label>
    {bands.map((f, i) => <label key={f}>{f < 1000 ? `${f} Hz` : `${f / 1000} kHz`}
      <input type="range" min={-12} max={12} value={gains[i]} onChange={e => setGains(gains.map((g, j) => j === i ? +e.target.value : g))} />
    </label>)}
    <button onClick={() => setGains([0, 0, 0, 0, 0])}>Reset equalizer</button>
    </div>, document.getElementById('drawer')!)}
  </>
}

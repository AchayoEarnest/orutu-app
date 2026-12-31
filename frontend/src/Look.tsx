import { MutableRefObject, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from './icons'

const accents = ['#a97bff', '#5dff9b', '#ff6b9a', '#ffb347', '#4cc9f0']
const defaults = { theme: 'dark', accent: accents[0], compact: false, square: false, style: 'bars', scale: 1, font: 'system', icon: 20, stroke: 2, side: 220, card: 150, right: false }
const fonts: Record<string, string> = { system: '-apple-system, "Segoe UI Variable", sans-serif', rounded: 'ui-rounded, "Arial Rounded MT Bold", sans-serif', serif: 'Georgia, serif', mono: 'ui-monospace, Menlo, Consolas, monospace' }

export default function Look({ tap, playing }: { tap: MutableRefObject<AnalyserNode | undefined>; playing: boolean }) {
  const [p, setP] = useState(() => ({ ...defaults, ...JSON.parse(localStorage.getItem('orutu-look') || '{}') }))
  const [menu, setMenu] = useState(false)
  const [show, setShow] = useState(false)
  const [full, setFull] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const set = (k: string, v: string | boolean | number) => setP((o: typeof defaults) => ({ ...o, [k]: v }))

  useEffect(() => {
    const root = document.documentElement
    const system = matchMedia('(prefers-color-scheme: light)')
    const apply = () => { root.dataset.theme = p.theme === 'system' ? (system.matches ? 'light' : 'dark') : p.theme }
    apply()
    root.style.setProperty('--accent', p.accent)
    const vars = { '--font': fonts[p.font], '--zoom': p.scale, '--icon': `${p.icon}px`, '--stroke': p.stroke, '--sidew': `${p.side}px`, '--card': `${p.card}px` }
    Object.entries(vars).forEach(([k, v]) => root.style.setProperty(k, String(v)))
    root.classList.toggle('right', p.right)
    root.classList.toggle('compact', p.compact)
    root.classList.toggle('square', p.square)
    localStorage.setItem('orutu-look', JSON.stringify(p))
    system.addEventListener('change', apply)
    return () => system.removeEventListener('change', apply)
  }, [p])

  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setMenu(false); full ? setFull(false) : setShow(false) } }
    addEventListener('keydown', esc)
    return () => removeEventListener('keydown', esc)
  }, [full])

  useEffect(() => {
    if (!show) return
    let frame = 0
    const draw = () => {
      const c = canvas.current!, g = c.getContext('2d')!, an = tap.current
      const w = c.width = c.clientWidth, h = c.height = c.clientHeight
      if (an) {
        const data = new Uint8Array(an.frequencyBinCount)
        p.style === 'wave' ? an.getByteTimeDomainData(data) : an.getByteFrequencyData(data)
        g.fillStyle = g.strokeStyle = p.accent
        if (p.style === 'wave') {
          g.lineWidth = 2; g.beginPath()
          data.forEach((v, i) => g.lineTo(i / (data.length - 1) * w, v / 255 * h))
          g.stroke()
        } else {
          const n = 64, step = w / n
          for (let i = 0; i < n; i++) {
            const size = data[Math.floor(i * data.length * 0.7 / n)] / 255 * h
            g.fillRect(i * step, p.style === 'mirror' ? (h - size) / 2 : h - size, step * 0.7, size)
          }
        }
      }
      if (playing) frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [show, full, playing, p])

  const pick = (label: string, key: 'theme' | 'style', options: string[]) =>
    <label>{label} <select value={p[key]} onChange={e => set(key, e.target.value)}>{options.map(o => <option key={o}>{o}</option>)}</select></label>

  const slide = (label: string, key: 'scale' | 'icon' | 'stroke' | 'side' | 'card', min: number, max: number, by: number) =>
    <label>{label} <input type="range" min={min} max={max} step={by} value={p[key]} onChange={e => set(key, +e.target.value)} /></label>

  return <>
    <button title="Appearance" aria-pressed={menu} onClick={() => setMenu(!menu)}><Icon n="look" /><span>Appearance</span></button>
    <button title="Spectrum" aria-pressed={show} onClick={() => setShow(!show)}><Icon n="wave" /><span>Spectrum</span></button>
    {menu && createPortal(<div className="panel">
      <div className="head"><b>Appearance</b><button className="close" aria-label="Close" title="Close (Esc)" onClick={() => setMenu(false)}>✕</button></div>
      {pick('Theme', 'theme', ['system', 'dark', 'midnight', 'light'])}
      <div>{accents.map(c => <button key={c} className="swatch" aria-label={`Accent ${c}`} aria-pressed={p.accent === c} style={{ background: c }} onClick={() => set('accent', c)} />)}</div>
      <label><input type="checkbox" checked={p.compact} onChange={e => set('compact', e.target.checked)} /> Compact list</label>
      <label><input type="checkbox" checked={p.square} onChange={e => set('square', e.target.checked)} /> Square corners</label>
      <label>Font <select value={p.font} onChange={e => set('font', e.target.value)}>{Object.keys(fonts).map(f => <option key={f}>{f}</option>)}</select></label>
      {slide('Interface size', 'scale', 0.85, 1.25, 0.05)}
      {slide('Icon size', 'icon', 16, 28, 1)}
      {slide('Icon thickness', 'stroke', 1, 3, 0.25)}
      {slide('Sidebar width', 'side', 180, 300, 10)}
      {slide('Album card size', 'card', 110, 240, 10)}
      <label><input type="checkbox" checked={p.right} onChange={e => set('right', e.target.checked)} /> Sidebar on the right</label>
      <button onClick={() => setP(defaults)}>Reset to default</button>
    </div>, document.getElementById('drawer')!)}
    {show && createPortal(<div className={full ? 'spectrum full' : 'spectrum'}>
      <div>{pick('Style', 'style', ['bars', 'mirror', 'wave'])}
        <button title={full ? 'Shrink' : 'Fill window'} aria-label={full ? 'Shrink' : 'Fill window'} onClick={() => setFull(!full)}><Icon n={full ? 'shrink' : 'expand'} /></button>
        <button title="Close" aria-label="Close" onClick={() => { setShow(false); setFull(false) }}><Icon n="close" /></button></div>
      {localStorage.getItem('orutu-fx') !== '1' && <p>To see the spectrum, turn on “Equalizer and spectrum” in Sound tools.</p>}
      <canvas ref={canvas} />
    </div>, document.getElementById('spec')!)}
  </>
}

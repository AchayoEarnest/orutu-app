import { useEffect, useRef, useState } from 'react'
import Tools from './Tools'
import Look from './Look'

type Song = { id: number; title: string; artist: string; album: string; liked: boolean; video: boolean }
const api = () => (window as any).go.main.App
const time = (s: number) => isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00'
const icons: Record<string, string> = {
  home: 'M3 11l9-8 9 8v10h-6v-6H9v6H3z', songs: 'M9 18V5l11-2v13M9 18a3 3 0 11-6 0 3 3 0 016 0zm11-2a3 3 0 11-6 0 3 3 0 016 0z',
  albums: 'M12 3a9 9 0 100 18 9 9 0 000-18zm0 7a2 2 0 100 4 2 2 0 000-4z', artists: 'M12 12a4 4 0 100-8 4 4 0 000 8zm-8 9a8 8 0 0116 0',
  liked: 'M12 20C-4 10 6-1 12 7c6-8 16 3 0 13z', file: 'M12 5v14M5 12h14', folder: 'M3 6h6l2 2h10v11H3z', menu: 'M4 6h16M4 12h16M4 18h16',
  back: 'M15 5l-7 7 7 7', play: 'M7 4l13 8-13 8z', pause: 'M7 5v14M17 5v14', prev: 'M19 5L9 12l10 7zM5 5v14', next: 'M5 5l10 7-10 7zM19 5v14',
  sound: 'M4 9h4l5-4v14l-5-4H4zM17 8a6 6 0 010 8', muted: 'M4 9h4l5-4v14l-5-4H4zM17 9l5 6m0-6l-5 6',
  mini: 'M3 5h18v14H3zM12 12h6v4h-6z',
  max: 'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  shuffle: 'M3 6h4l10 12h4M3 18h4l3-4m4-4l3-4h4', repeat: 'M17 3l3 3-3 3M4 11V6h16M7 21l-3-3 3-3m13-2v5H4' }
const Icon = ({ n, fill }: { n: string; fill?: boolean }) => <svg viewBox="0 0 24 24" fill={fill ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={icons[n]} /></svg>
const art = (name: string) => { const h = [...name].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 360, 7); return { background: `linear-gradient(135deg, hsl(${h} 70% 62%), hsl(${(h + 70) % 360} 60% 28%))` } }
type Page = { id: 'home' | 'songs' | 'albums' | 'artists' | 'liked'; name?: string }
const saved = JSON.parse(localStorage.getItem('orutu') || '{}')

export default function App() {
  const [songs, setSongs] = useState<Song[]>([])
  const [trail, setTrail] = useState<Page[]>([{ id: 'home' }])
  const [slim, setSlim] = useState(false)
  const page = trail[trail.length - 1]
  const go = (p: Page) => { setWatch(false); setQuery(''); setTrail(t => [...t.slice(-20), p]) }
  const [query, setQuery] = useState('')
  const [queue, setQueue] = useState<number[]>([])
  const [current, setCurrent] = useState<number>()
  const [playing, setPlaying] = useState(false)
  const [pos, setPos] = useState(0)
  const [dur, setDur] = useState(0)
  const [volume, setVolume] = useState<number>(saved.volume ?? 0.8)
  const [shuffle, setShuffle] = useState<boolean>(saved.shuffle ?? false)
  const [repeat, setRepeat] = useState<'off' | 'all' | 'one'>(saved.repeat ?? 'off')
  const [muted, setMuted] = useState(false)
  const [isVideo, setIsVideo] = useState(false)
  const [watch, setWatch] = useState(false)
  const [full, setFull] = useState(false)
  const screen = (on: boolean) => { setFull(on); const r = (window as any).runtime; on ? r.WindowFullscreen() : r.WindowUnfullscreen() }
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape' && full) screen(false) }
    addEventListener('keydown', esc)
    return () => removeEventListener('keydown', esc)
  }, [full])
  const [kind, setKind] = useState('All')
  const [sort, setSort] = useState<'' | 'title' | 'artist' | 'album'>('')
  const [mini, setMini] = useState(false)
  const size = useRef({ w: 1200, h: 780 })
  const restoreWindow = () => {
    setMini(false)
    const r = (window as any).runtime
    r.WindowSetAlwaysOnTop(false); r.WindowSetMinSize(800, 560); r.WindowSetSize(size.current.w, size.current.h); r.WindowCenter()
  }
  // A reload while mini leaves the window small, so grow it again on start.
  useEffect(() => { if (window.innerWidth < 700) restoreWindow() }, [])
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape' && mini) restoreWindow() }
    addEventListener('keydown', esc)
    return () => removeEventListener('keydown', esc)
  }, [mini])
  const setMiniMode = async (on: boolean) => {
    const r = (window as any).runtime
    if (on) {
      r.WindowUnfullscreen(); r.WindowUnmaximise()
      size.current = await r.WindowGetSize()
      r.WindowSetMinSize(320, 420); r.WindowSetSize(340, 480); r.WindowSetAlwaysOnTop(true)
    } else {
      r.WindowSetAlwaysOnTop(false); r.WindowSetMinSize(800, 560); r.WindowSetSize(size.current.w, size.current.h)
    }
    setMini(on)
  }
  const [base, setBase] = useState('')
  const [note, setNote] = useState('')
  const audio = useRef<HTMLAudioElement>(null)
  const tap = useRef<AnalyserNode>()
  const search = useRef<HTMLInputElement>(null)

  const load = () => api().Songs().then(setSongs).catch((e: unknown) => setNote(String(e)))
  useEffect(() => { api().MediaBase().then(setBase); load() }, [])
  useEffect(() => {
    localStorage.setItem('orutu', JSON.stringify({ volume, shuffle, repeat }))
  }, [volume, shuffle, repeat])

  const cover = (id: number) => <img key={base + id} className="art" alt="" loading="lazy" src={`${base}art/${id}`} onError={e => { e.currentTarget.style.display = 'none' }} />
  const groupCover = (g: string) => { const s = songs.find(x => !x.video && (page.id === 'albums' ? x.album : x.artist) === g); return s && cover(s.id) }
  const q = query.toLowerCase()
  const recent = [...songs].sort((x, y) => y.id - x.id).slice(0, 8)
  const found = q ? songs.filter(s => `${s.title} ${s.artist} ${s.album}`.toLowerCase().includes(q))
    : page.id === 'home' ? recent
    : page.id === 'liked' ? songs.filter(s => s.liked)
    : page.name ? songs.filter(s => (page.id === 'albums' ? s.album : s.artist) === page.name)
    : songs
  const list = found.filter(s => kind === 'All' || s.video === (kind === 'Video'))
  if (sort) list.sort((x, y) => x[sort].localeCompare(y[sort], undefined, { numeric: true }))
  const grid = !q && !page.name && (page.id === 'albums' || page.id === 'artists')
  const groups = grid ? [...new Set(songs.map(s => page.id === 'albums' ? s.album : s.artist))].sort() : []
  const hour = new Date().getHours()
  const title = q ? 'Search results' : page.name ?? { home: hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening', songs: 'All songs', albums: 'Albums', artists: 'Artists', liked: 'Liked songs' }[page.id]
  const playList = () => { if (list[0]) { setQueue(list.map(x => x.id)); start(list[0].id) } }
  const song = songs.find(s => s.id === current)

  const start = (id: number) => {
    const a = audio.current!
    a.src = base + id
    setCurrent(id)
    a.play().catch(() => setNote('This file could not be played. It may be missing or in an unsupported format.'))
  }
  const toggle = () => {
    const a = audio.current!
    if (current === undefined) { if (list[0]) { setQueue(list.map(s => s.id)); start(list[0].id) } }
    else a.paused ? a.play() : a.pause()
  }
  const step = (d: 1 | -1, ended = false) => {
    if (!queue.length) return
    let i = queue.indexOf(current!) + d
    if (shuffle && queue.length > 1) {
      do i = Math.floor(Math.random() * queue.length); while (queue[i] === current)
    } else if (ended && repeat === 'off' && i >= queue.length) return
    start(queue[(i + queue.length) % queue.length])
  }
  const importWith = async (method: 'ImportFiles' | 'ImportFolder') => {
    setNote('Importing…')
    try {
      const r = await api()[method]()
      setNote(`Added ${r.added}, skipped ${r.skipped} duplicates, ${r.failed} failed.`)
      load()
    } catch (e) { setNote(String(e)) }
  }

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey
      const typing = (e.target as HTMLElement).matches('input, button, select, summary')
      if (e.code === 'Space' && !typing) toggle()
      else if (!mod && e.key.toLowerCase() === 'm' && !(e.target as HTMLElement).matches('input[type=search]')) setMuted(m => !m)
      else if (mod && e.key === 'f') search.current?.focus()
      else if (mod && e.key.toLowerCase() === 'o') importWith(e.shiftKey ? 'ImportFolder' : 'ImportFiles')
      else if (mod && e.key === 'ArrowRight') step(1)
      else if (mod && e.key === 'ArrowLeft') step(-1)
      else if (mod && e.key === 'ArrowUp') { setMuted(false); setVolume(v => Math.min(1, v + 0.05)) }
      else if (mod && e.key === 'ArrowDown') { setMuted(false); setVolume(v => Math.max(0, v - 0.05)) }
      else return
      e.preventDefault()
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  })

  const nav = (id: Page['id'], label: string) => <button title={label} aria-current={page.id === id} onClick={() => go({ id })}><Icon n={id} /><span>{label}</span></button>
  return <div className={`app${mini ? ' mini' : ''}${slim ? ' slim' : ''}${watch && isVideo ? ' watching' : ''}${full ? ' full' : ''}`}>
    <nav>
      <button title="Toggle sidebar" onClick={() => setSlim(!slim)}><Icon n="menu" /><span className="logo">Orutu</span></button>
      {nav('home', 'Home')}{nav('songs', 'Songs')}{nav('albums', 'Albums')}{nav('artists', 'Artists')}{nav('liked', 'Liked songs')}
      <hr />
      <button title="Import files" onClick={() => importWith('ImportFiles')}><Icon n="file" /><span>Import files</span></button>
      <button title="Import folder" onClick={() => importWith('ImportFolder')}><Icon n="folder" /><span>Import folder</span></button>
      <Look tap={tap} playing={playing} />
    </nav>
    <main>
      <header>
        <button aria-label="Back" disabled={trail.length < 2} onClick={() => { setQuery(''); setTrail(t => t.slice(0, -1)) }}><Icon n="back" /></button>
        <input ref={search} type="search" placeholder="Search your library" value={query} onChange={e => setQuery(e.target.value)} />
        <button className="max" title="Maximize or restore window" aria-label="Maximize or restore window" onClick={() => (window as any).runtime.WindowToggleMaximise()}><Icon n="max" /></button>
        <button title="Mini player" aria-label="Mini player" onClick={() => setMiniMode(true)}><Icon n="mini" /></button>
      </header>
      <h2>{title}</h2>
      <p role="status">{note}</p>
      {!songs.length && <div className="empty"><p>Your library is empty.</p><button className="pill" onClick={() => importWith('ImportFolder')}>Import a folder</button></div>}
      {grid ? <div className="grid">{groups.map(g => <button key={g} className="card" onClick={() => go({ id: page.id, name: g })}>
          <div className={page.id === 'artists' ? 'cover round' : 'cover'} style={art(g)}>{g[0]}{groupCover(g)}</div><b>{g}</b></button>)}</div>
      : <>
        <div className="bar">
          {list.length > 0 && <button className="pill" onClick={playList}>Play all</button>}
          {['All', 'Audio', 'Video'].map(k => <button key={k} aria-pressed={kind === k} onClick={() => setKind(k)}>{k}</button>)}
          <label>Sort by <select value={sort} onChange={e => setSort(e.target.value as typeof sort)}><option value="">Default</option><option value="title">Title</option><option value="artist">Artist</option><option value="album">Album</option></select></label>
        </div>
        {!q && page.id === 'home' && list.length > 0 && <h3>Recently added</h3>}
        {songs.length > 0 && !list.length && <p>Nothing here yet.</p>}
        {list.map(s => <div key={s.id} className={s.id === current ? 'row on' : 'row'}>
          <div className="thumb" style={art(s.album)}>{!s.video && cover(s.id)}{s.id === current && playing && <span className="eq"><i /><i /><i /></span>}</div>
          <button className="title" onClick={() => { setQueue(list.map(x => x.id)); start(s.id) }}>{s.video && <svg className="vid" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-label="Video"><path d="M3 7h11v10H3zM14 10l7-3v10l-7-3" /></svg>}{s.title}</button>
          <button onClick={() => go({ id: 'artists', name: s.artist })}>{s.artist}</button>
          <button onClick={() => go({ id: 'albums', name: s.album })}>{s.album}</button>
          <button aria-label="Like" className={s.liked ? 'lit' : ''} onClick={() => api().ToggleLike(s.id).then(load)}><Icon n="liked" fill={s.liked} /></button>
        </div>)}
      </>}
    </main>
    <div id="drawer" />
    <div id="spec" />
    <footer>
      <div className="now"><div className="thumb big" style={art(song?.album ?? 'Orutu')}>{song && !song.video && cover(song.id)}</div><div><b>{song?.title ?? 'Nothing playing'}</b><br />{song?.artist}</div></div>
      {mini && <button className="expand" onClick={restoreWindow}>⤢ Full player</button>}
      <div className="center">
        <button aria-label="Shuffle" aria-pressed={shuffle} onClick={() => setShuffle(!shuffle)}><Icon n="shuffle" /></button>
        <button aria-label="Previous" onClick={() => step(-1)}><Icon n="prev" /></button>
        <button className="play" aria-label={playing ? 'Pause' : 'Play'} onClick={toggle}><Icon n={playing ? 'pause' : 'play'} fill={!playing} /></button>
        <button aria-label="Next" onClick={() => step(1)}><Icon n="next" /></button>
        <button title={`Repeat ${repeat}`} aria-label={`Repeat ${repeat}`} aria-pressed={repeat !== 'off'} onClick={() => setRepeat(repeat === 'off' ? 'all' : repeat === 'all' ? 'one' : 'off')}><Icon n="repeat" />{repeat === 'one' && '1'}</button>
        <div className="seek">{time(pos)}<input aria-label="Seek" type="range" min={0} max={dur || 0} step={0.1} value={pos} onChange={e => { audio.current!.currentTime = +e.target.value }} />{time(dur)}</div>
      </div>
      <div className="side">{isVideo && <><button onClick={() => setWatch(!watch)}>{watch ? 'Library' : 'Show video'}</button>{watch && <button onClick={() => screen(true)}>Full screen</button>}</>}<div className="volume"><button title={muted ? 'Unmute (M)' : 'Mute (M)'} aria-label="Mute" aria-pressed={muted} onClick={() => setMuted(!muted)}><Icon n={muted || volume === 0 ? 'muted' : 'sound'} /></button>
        <input aria-label="Volume" type="range" min={0} max={1} step={0.01} value={muted ? 0 : volume} onChange={e => { setMuted(false); setVolume(+e.target.value) }} /></div><Tools tap={tap} audio={audio} level={muted ? 0 : volume} /></div>
    </footer>
    <video playsInline onClick={toggle} onDoubleClick={() => screen(!full)}
      onLoadedMetadata={e => { const v = (e.currentTarget as HTMLVideoElement).videoWidth > 0; setIsVideo(v); setWatch(v); if (!v && full) screen(false) }} crossOrigin="anonymous" ref={audio} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
      onTimeUpdate={e => setPos(e.currentTarget.currentTime)} onDurationChange={e => setDur(e.currentTarget.duration || 0)}
      onEnded={() => repeat === 'one' ? start(current!) : step(1, true)} />
  </div>
}

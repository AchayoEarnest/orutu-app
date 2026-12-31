const icons: Record<string, string> = {
  home: 'M3 11l9-8 9 8v10h-6v-6H9v6H3z', songs: 'M9 18V5l11-2v13M9 18a3 3 0 11-6 0 3 3 0 016 0zm11-2a3 3 0 11-6 0 3 3 0 016 0z',
  albums: 'M12 3a9 9 0 100 18 9 9 0 000-18zm0 7a2 2 0 100 4 2 2 0 000-4z', artists: 'M12 12a4 4 0 100-8 4 4 0 000 8zm-8 9a8 8 0 0116 0',
  liked: 'M12 20C-4 10 6-1 12 7c6-8 16 3 0 13z', file: 'M12 5v14M5 12h14', folder: 'M3 6h6l2 2h10v11H3z', menu: 'M4 6h16M4 12h16M4 18h16',
  back: 'M15 5l-7 7 7 7', play: 'M7 4l13 8-13 8z', pause: 'M7 5v14M17 5v14', prev: 'M19 5L9 12l10 7zM5 5v14', next: 'M5 5l10 7-10 7zM19 5v14',
  sound: 'M4 9h4l5-4v14l-5-4H4zM17 8a6 6 0 010 8', muted: 'M4 9h4l5-4v14l-5-4H4zM17 9l5 6m0-6l-5 6',
  mini: 'M3 5h18v14H3zM12 12h6v4h-6z',
  look: 'M12 3a9 9 0 100 18c3 0 0-4 3-4h3a3 3 0 003-3c0-6-4-11-9-11zM7.5 11h.01M10 7.5h.01M15 7.5h.01',
  wave: 'M4 10v4M8 6v12M12 3v18M16 7v10M20 10v4', tune: 'M4 7h9m4 0h3M4 17h3m4 0h9M15 5v4M9 15v4', close: 'M6 6l12 12M18 6L6 18',
  expand: 'M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7', shrink: 'M20 10h-6V4M14 10l7-7M4 14h6v6M10 14l-7 7', video: 'M3 7h11v10H3zM14 10l7-3v10l-7-3',
  trash: 'M4 7h16M10 7V4h4v3M6 7l1 13h10l1-13',
  shuffle: 'M3 6h4l10 12h4M3 18h4l3-4m4-4l3-4h4', repeat: 'M17 3l3 3-3 3M4 11V6h16M7 21l-3-3 3-3m13-2v5H4' }
export const Icon = ({ n, fill }: { n: string; fill?: boolean }) => <svg viewBox="0 0 24 24" fill={fill ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={icons[n]} /></svg>

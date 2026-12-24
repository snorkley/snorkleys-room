// The laptop's music player, laid out like a small streaming app.
// Songs come from the music folder; titles, artists and covers are set in config.js (`songs`).
import { songs, playlist } from './config.js'

const audioFiles = import.meta.glob('../music/*.{mp3,m4a,aac,ogg,oga,opus,wav,flac,webm,MP3,M4A,WAV}', { eager: true, query: '?url', import: 'default' })
const pictures = import.meta.glob('../music/*.{jpg,jpeg,jfif,png,webp,gif,JPG,JPEG,PNG}', { eager: true, query: '?url', import: 'default' })
const base = path => decodeURIComponent(path.split('/').pop()).normalize('NFC')
const stem = name => name.replace(/\.\w+$/, '')
const pics = Object.fromEntries(Object.entries(pictures).map(([p, url]) => [base(p), url]))
const byFile = Object.fromEntries(Object.entries(audioFiles).map(([p, url]) => [base(p), url]))

const listed = songs.filter(s => byFile[s.file.normalize('NFC')]).map(s => ({ ...s, url: byFile[s.file.normalize('NFC')], cover: pics[s.cover?.normalize('NFC')] }))
const known = new Set(songs.map(s => s.file.normalize('NFC')))
// files that aren't in the list: name them after the file, and use a picture whose name is in the file name as the cover
const extra = Object.entries(byFile).filter(([f]) => !known.has(f)).map(([f, url]) => {
  const name = stem(f).replace(/_/g, ' ').replace(/\([^)]*\)/g, '').replace(/^\d+[\s.\-]+/, '').trim()
  const [artist, title] = name.includes(' - ') ? name.split(/ - (.+)/) : ['', name]
  const pic = Object.keys(pics).find(p => f.toLowerCase().includes(stem(p).toLowerCase()))
  return { url, title, artist, cover: pic && pics[pic] }
})
export const tracks = [...listed, ...extra]

const audio = new Audio()
audio.preload = 'metadata'
audio.volume = +(localStorage.getItem('music.volume') ?? .8)
let current = -1, shuffle = false, repeat = 'all' // all, one, off

const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`
const ICON = {
  play: svg('M8 5.1v13.8c0 .8.9 1.3 1.6.8l10.4-6.9c.6-.4.6-1.2 0-1.6L9.6 4.3C8.9 3.8 8 4.3 8 5.1z'),
  pause: svg('M7 4h3.5v16H7zm6.5 0H17v16h-3.5z'),
  prev: svg('M6 5h2.2v14H6zm3.7 7L19 5.5v13z'),
  next: svg('M15.8 5H18v14h-2.2zM5 18.5V5.5l9.3 6.5z'),
  shuffle: svg('M10.6 9.2 5.4 4 4 5.4l5.2 5.2zM14.5 4l2 2L4 18.6 5.4 20 18 7.5l2 2V4zm.3 9.4-1.4 1.4 3.1 3.2-2 2H20v-5.5l-2 2z'),
  repeat: svg('M7 7h10v3l4-4-4-4v3H5v6h2zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2z'),
  volume: svg('M3 9v6h4l5 5V4L7 9zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z'),
  mute: svg('M3 9v6h4l5 5V4L7 9zm13.6 3 2.7-2.7-1.3-1.3-2.7 2.7-2.7-2.7-1.3 1.3 2.7 2.7-2.7 2.7 1.3 1.3 2.7-2.7 2.7 2.7 1.3-1.3z'),
  clock: svg('M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 18a8 8 0 1 1 0-16 8 8 0 0 1 0 16zm.5-13H11v6l5.2 3.2.8-1.3-4.5-2.7z'),
}
const h = (tag, props = {}, ...kids) => {
  const { class: cls, html, ...rest } = props
  const e = Object.assign(document.createElement(tag), rest)
  if (cls) e.className = cls
  if (html) e.innerHTML = html
  e.append(...kids.filter(k => k != null && k !== false))
  return e
}
const time = s => isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '–:––'
const cover = (t, cls) => t?.cover ? h('img', { class: cls, src: t.cover, alt: '' }) : h('div', { class: cls + ' blank', html: svg('M12 3v10.6A4 4 0 1 0 14 17V7h4V3z') })

// song lengths, read once when the player first opens
let lengthsRead = false
function readLengths() {
  if (lengthsRead) return
  lengthsRead = true
  tracks.forEach(t => {
    const a = new Audio(); a.preload = 'metadata'
    a.onloadedmetadata = () => { t.duration = a.duration; refresh() }
    a.src = t.url
  })
}
// the header takes its colour from the cover
const tints = new Map()
function tint(t) {
  if (!t?.cover) return '#535353'
  if (tints.has(t.cover)) return tints.get(t.cover)
  tints.set(t.cover, '#535353')
  const img = new Image()
  img.onload = () => {
    const c = Object.assign(document.createElement('canvas'), { width: 8, height: 8 }), g = c.getContext('2d')
    g.drawImage(img, 0, 0, 8, 8)
    const d = g.getImageData(0, 0, 8, 8).data
    let r = 0, gr = 0, b = 0
    for (let i = 0; i < d.length; i += 4) { r += d[i]; gr += d[i + 1]; b += d[i + 2] }
    const n = d.length / 4, k = .75
    tints.set(t.cover, `rgb(${r / n * k | 0} ${gr / n * k | 0} ${b / n * k | 0})`)
    refresh()
  }
  img.src = t.cover
  return '#535353'
}

export function play(i) {
  if (!tracks.length) return
  i = (i + tracks.length) % tracks.length
  if (i !== current) { current = i; audio.src = tracks[i].url; refresh() }
  audio.play().catch(() => {})
}
export const toggle = () => current < 0 ? play(shuffle ? Math.random() * tracks.length | 0 : 0) : audio.paused ? audio.play().catch(() => {}) : audio.pause()
function next(auto) {
  if (current < 0) return play(0)
  if (shuffle && tracks.length > 1) { let i; do i = Math.random() * tracks.length | 0; while (i === current); return play(i) }
  if (auto && repeat === 'off' && current === tracks.length - 1) { audio.currentTime = 0; return }
  play(current + 1)
}
const prev = () => audio.currentTime > 3 ? (audio.currentTime = 0) : play(current < 0 ? 0 : current - 1)
audio.addEventListener('ended', () => repeat === 'one' ? play(current) : next(true))

// everything on screen that shows the player redraws through here
const views = new Set()
function refresh() {
  for (const v of views) v.isConnected || v === bar ? v.update() : views.delete(v)
  const t = tracks[current]
  const state = t && { track: t, playing: !audio.paused, time: audio.currentTime || 0, duration: audio.duration || t.duration || 0, tint: tint(t) }
  for (const fn of listeners) fn(state)
}
// other parts of the site (the laptop screen in the room) can follow along; they get nothing until a song is picked
const listeners = new Set()
export const listen = fn => { listeners.add(fn); fn(null) }
for (const e of ['play', 'pause', 'timeupdate', 'durationchange', 'volumechange', 'emptied']) audio.addEventListener(e, refresh)

const button = (name, label, onclick, cls = '') => h('button', { class: `mbtn ${name} ${cls}`, ariaLabel: label, title: label, html: ICON[name], onclick })
function slider(label, get, set) {
  const s = h('input', { type: 'range', min: 0, max: 1000, step: 1, ariaLabel: label })
  s.dragging = false
  s.oninput = () => { s.dragging = true; s.style.setProperty('--fill', s.value / 10 + '%'); set(s.value / 1000, false) }
  s.onchange = () => { s.dragging = false; set(s.value / 1000, true) }
  s.sync = () => { if (s.dragging) return; const v = get(); s.value = v * 1000; s.style.setProperty('--fill', v * 100 + '%') }
  return s
}

export function musicView() {
  if (!tracks.length) {
    return h('div', { class: 'laptop' }, h('div', { class: 'lscreen' }, h('div', { class: 'sp empty' },
      h('h2', { textContent: 'No music yet' }),
      h('p', { textContent: 'Put audio files (mp3, m4a, wav, ogg, flac) in the music folder and they show up here.' }))), h('div', { class: 'lbase' }))
  }
  readLengths()

  // playlist header
  const head = h('header', { class: 'sp-head' })
  const headArt = h('div', { class: 'sp-art' })
  const headInfo = h('p', { class: 'sp-info' })
  head.append(headArt, h('div', {}, h('small', { textContent: 'Playlist' }), h('h2', { textContent: playlist.name }), headInfo))
  const bigPlay = button('play', 'Play', toggle, 'big')
  const shuffleTop = button('shuffle', 'Shuffle', () => { shuffle = !shuffle; refresh() })

  // songs
  const rows = tracks.map((t, i) => {
    const num = h('span', { class: 'num' }), len = h('span', { class: 'len' })
    const row = h('li', {}, h('button', { onclick: () => i === current ? toggle() : play(i) },
      num, cover(t, 'thumb'), h('span', { class: 'who' }, h('b', { textContent: t.title }), h('small', { textContent: t.artist })), len))
    row.update = () => {
      const on = i === current, live = on && !audio.paused
      row.classList.toggle('on', on)
      num.replaceChildren(live ? h('i', { class: 'eq' }, h('b'), h('b'), h('b')) : String(i + 1))
      num.dataset.hover = on && !audio.paused ? 'pause' : 'play'
      len.textContent = time(t.duration)
      row.firstChild.ariaLabel = `${live ? 'Pause' : 'Play'} ${t.title}`
    }
    return row
  })

  // the bar at the bottom
  const npArt = h('div', { class: 'np-art' }), npTitle = h('b'), npArtist = h('small')
  const playBtn = button('play', 'Play', toggle, 'main')
  const shuffleBtn = button('shuffle', 'Shuffle', () => { shuffle = !shuffle; refresh() })
  const repeatBtn = button('repeat', 'Repeat', () => { repeat = { all: 'one', one: 'off', off: 'all' }[repeat]; refresh() })
  const now = h('span'), total = h('span')
  const seek = slider('Position in song', () => audio.duration ? audio.currentTime / audio.duration : 0, (v, done) => {
    if (!isFinite(audio.duration)) return
    now.textContent = time(v * audio.duration)
    if (done) audio.currentTime = v * audio.duration
  })
  let lastVolume = audio.volume || .8
  const vol = slider('Volume', () => audio.muted ? 0 : audio.volume, v => { audio.muted = false; audio.volume = v; if (v) lastVolume = v; localStorage.setItem('music.volume', v) })
  const muteBtn = button('volume', 'Mute', () => { if (audio.muted || !audio.volume) { audio.muted = false; audio.volume = lastVolume } else audio.muted = true })

  const sp = h('div', { class: 'sp' },
    h('div', { class: 'sp-main' }, head,
      h('div', { class: 'sp-actions' }, bigPlay, shuffleTop),
      h('div', { class: 'sp-cols', ariaHidden: 'true' }, h('span', { textContent: '#' }), h('span', { textContent: 'Title' }), h('span', { html: ICON.clock })),
      h('ol', { class: 'sp-list' }, ...rows)),
    h('footer', { class: 'sp-bar' },
      h('div', { class: 'np' }, npArt, h('div', { class: 'who' }, npTitle, npArtist)),
      h('div', { class: 'ctl' },
        h('div', { class: 'btns' }, shuffleBtn, button('prev', 'Previous', prev), playBtn, button('next', 'Next', () => next(false)), repeatBtn),
        h('div', { class: 'seek' }, now, seek, total)),
      h('div', { class: 'vol' }, muteBtn, vol)))
  const el = h('div', { class: 'laptop' }, h('div', { class: 'lscreen' }, sp), h('div', { class: 'lbase' }))

  let shownArt, shownNp
  el.update = () => {
    const t = tracks[current] ?? tracks[0], playing = !audio.paused
    sp.style.setProperty('--tint', tint(t))
    if (shownArt !== t) { shownArt = t; headArt.replaceChildren(cover(t, 'big-art')) }
    const total_ = tracks.reduce((s, t) => s + (t.duration || 0), 0)
    headInfo.textContent = `${playlist.by} · ${tracks.length} song${tracks.length === 1 ? '' : 's'}${total_ ? ', ' + Math.round(total_ / 60) + ' min' : ''}`
    for (const b of [bigPlay, playBtn]) { b.innerHTML = playing ? ICON.pause : ICON.play; b.ariaLabel = b.title = playing ? 'Pause' : 'Play' }
    for (const b of [shuffleBtn, shuffleTop]) { b.classList.toggle('lit', shuffle); b.ariaPressed = shuffle }
    repeatBtn.classList.toggle('lit', repeat !== 'off'); repeatBtn.classList.toggle('one', repeat === 'one')
    repeatBtn.ariaLabel = repeatBtn.title = { all: 'Repeat: all', one: 'Repeat: this song', off: 'Repeat: off' }[repeat]
    const np = tracks[current]
    if (shownNp !== np) { shownNp = np; npArt.replaceChildren(np ? cover(np, 'thumb') : '') }
    npTitle.textContent = np?.title ?? ''
    npArtist.textContent = np?.artist ?? 'Pick a song'
    seek.sync(); vol.sync()
    if (!seek.dragging) now.textContent = time(audio.currentTime || 0)
    total.textContent = time(audio.duration)
    muteBtn.innerHTML = audio.muted || !audio.volume ? ICON.mute : ICON.volume
    rows.forEach(r => r.update())
  }
  views.add(el); el.update()
  return el
}

// a small bar in the room so you can pause or skip without going back to the laptop
const barArt = h('div', { class: 'np-art' }), barTitle = h('span')
const barPlay = button('play', 'Play', toggle)
const bar = h('div', { id: 'nowplaying', hidden: true }, barArt, barTitle, barPlay, button('next', 'Next song', () => next(false)))
let barShown
bar.update = () => {
  bar.hidden = current < 0
  if (current < 0) return
  const t = tracks[current]
  if (barShown !== t) { barShown = t; barArt.replaceChildren(cover(t, 'thumb')) }
  barTitle.textContent = t.artist ? `${t.title} · ${t.artist}` : t.title
  barPlay.innerHTML = audio.paused ? ICON.play : ICON.pause
  barPlay.ariaLabel = audio.paused ? 'Play' : 'Pause'
  bar.classList.toggle('playing', !audio.paused)
}
views.add(bar)
document.body.append(bar)

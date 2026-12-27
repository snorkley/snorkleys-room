// The room's music: one song that starts with the room and loops while you're in it. The laptop is its player.
// The song is a file in the free-music folder; its title and artist are set in config.js (`song`).
import { song } from './config.js'
import { muted, setMuted, followSound } from './sound.js'

const files = Object.entries(import.meta.glob('../free-music/*.{mp3,m4a,aac,ogg,opus,wav,flac}', { eager: true, query: '?url', import: 'default' }))
const url = files.find(([path]) => path.endsWith('/' + song.file))?.[1]

const audio = new Audio()
audio.loop = true
audio.volume = .5
let wanted = true, started = false // wanted: not paused on the laptop

const start = () => { if (url && wanted && !muted() && !document.hidden) audio.play().catch(() => {}) } // browsers may refuse until the first click
export const toggle = () => {
  wanted = audio.paused
  if (!wanted) return audio.pause()
  if (muted()) setMuted(false)
  start()
}
followSound(() => muted() ? audio.pause() : start())
document.addEventListener('visibilitychange', () => document.hidden ? audio.pause() : started && start())

// Tries straight away. Most browsers block sound until the visitor does something, so the first click, tap or key also starts it.
export function startMusic() {
  if (!url) return
  audio.src = url
  const nudge = e => { if (!e.target.closest?.('.player, #sound')) start() } // those two decide for themselves
  const events = ['pointerup', 'click', 'keydown']
  for (const e of events) addEventListener(e, nudge, true)
  audio.addEventListener('playing', () => { started = true; for (const e of events) removeEventListener(e, nudge, true) }, { once: true })
  start()
}

// Whoever shows the player (the window, the laptop in the room) hears about changes, at most once a second.
const listeners = new Set()
const state = () => url ? { ...song, playing: !audio.paused, time: audio.currentTime || 0, duration: audio.duration || 0 } : null
export const listen = fn => { listeners.add(fn); fn(state()); return () => listeners.delete(fn) }
let last = ''
for (const e of ['play', 'pause', 'timeupdate', 'durationchange']) audio.addEventListener(e, () => {
  const s = state(), key = [s.playing, s.time | 0, s.duration | 0].join()
  if (key !== last) { last = key; for (const fn of listeners) fn(s) }
})
export const clock = s => `${s / 60 | 0}:${String(s % 60 | 0).padStart(2, '0')}`

const h = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e }
export function musicView() {
  const button = h('button', 'player-button'), time = h('p', 'player-time'), title = h('h2', '', url ? song.title : 'No song yet')
  const screen = h('div', 'lscreen', h('div', 'player', ...url ? [button] : [], h('div', 'player-song', title, h('p', '', url ? song.artist : 'The room is quiet for now.')), time))
  const view = h('div', 'laptop', screen, h('div', 'lbase'))
  button.innerHTML = `<svg class="ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="47"/><circle cx="50" cy="50" r="47" pathLength="1"/></svg><svg class="sign" viewBox="0 0 24 24" aria-hidden="true"><path/></svg>`
  button.onclick = toggle
  const stop = listen(s => {
    if (!s) return
    if (view.wasShown && !view.isConnected) return stop?.()
    view.wasShown ||= view.isConnected
    button.ariaLabel = s.playing ? 'Pause' : 'Play'
    button.querySelector('path').setAttribute('d', s.playing ? 'M6.5 4.5h4v15h-4zm7 0h4v15h-4z' : 'M8 4.6v14.8c0 .8.9 1.3 1.6.8l11-7.4c.6-.4.6-1.2 0-1.6l-11-7.4C8.9 3.3 8 3.8 8 4.6z')
    button.style.setProperty('--done', s.duration ? s.time / s.duration : 0)
    time.textContent = s.duration ? `${clock(s.time)} / ${clock(s.duration)}` : ''
  })
  return view
}

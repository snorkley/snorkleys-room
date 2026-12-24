import * as THREE from 'three'
import labelUrl from './assets/can-label.jpg'
import laptopUrl from './assets/laptop-screen.jpg'
import { projects } from './config.js'

export function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat) }
  return t
}
const FONT = '"Bricolage Grotesque Variable", sans-serif'
const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(77)
const rr = (g, x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill() }

// herringbone parquet: L-shaped pairs of planks stepped along the diagonal
export const floor = () => canvasTex(1024, 1024, (g, W) => {
  g.fillStyle = '#8a5a26'; g.fillRect(0, 0, W, W)
  const s = 32, n = 4, cols = ['#d39a4c', '#c98d41', '#dca75a', '#c08338', '#d6a052']
  const plank = (x, y, w, h) => { g.fillStyle = cols[(rnd() * 5) | 0]; g.fillRect(x + 1, y + 1, w - 2, h - 2) }
  g.save(); g.translate(W / 2, W / 2); g.rotate(Math.PI / 4); g.translate(-W, -W)
  for (let i = -20; i < 90; i++) for (let j = -12; j < 14; j++) {
    const x = i * s + j * n * s, y = i * s - j * n * s
    plank(x, y, n * s, s); plank(x, y + s, s, n * s)
  }
  g.restore()
})

export const rug = () => canvasTex(1024, 768, (g, W, H) => {
  const band = (i, c) => { g.fillStyle = c; g.fillRect(i, i, W - 2 * i, H - 2 * i) }
  band(0, '#e2cba0'); band(12, '#23364f'); band(70, '#d9bd8c'); band(80, '#7a2433'); band(120, '#d9bd8c'); band(130, '#263c58')
  const flower = (x, y, r, a, b) => {
    g.fillStyle = a
    for (let i = 0; i < 8; i++) { g.beginPath(); g.ellipse(x + Math.cos(i * .785) * r * .6, y + Math.sin(i * .785) * r * .6, r * .45, r * .22, i * .785, 0, 7); g.fill() }
    g.fillStyle = b; g.beginPath(); g.arc(x, y, r * .28, 0, 7); g.fill()
  }
  for (let x = 41; x < W; x += 78.5) { flower(x, 41, 24, '#c98a62', '#e2cba0'); flower(x, H - 41, 24, '#c98a62', '#e2cba0') }
  for (let y = 118; y < H - 80; y += 76) { flower(41, y, 24, '#c98a62', '#e2cba0'); flower(W - 41, y, 24, '#c98a62', '#e2cba0') }
  const medal = (sx, sy, c) => {
    g.fillStyle = c; g.beginPath()
    for (let i = 0; i <= 96; i++) { const t = i / 96 * Math.PI * 2, k = 1 + .09 * Math.cos(t * 12); g.lineTo(W / 2 + Math.cos(t) * sx * k, H / 2 + Math.sin(t) * sy * k) }
    g.fill()
  }
  medal(340, 212, '#d9bd8c'); medal(322, 196, '#b5694a'); medal(225, 138, '#e2cba0'); medal(208, 124, '#7a2433'); medal(105, 64, '#d9bd8c')
  flower(W / 2, H / 2, 58, '#263c58', '#b5694a')
  for (const [x, y] of [[190, 190], [W - 190, 190], [190, H - 190], [W - 190, H - 190]]) flower(x, y, 52, '#b5694a', '#e2cba0')
  for (let i = 0; i < 12; i++) { const t = i / 12 * 6.283; flower(W / 2 + Math.cos(t) * 272, H / 2 + Math.sin(t) * 166, 24, '#e2cba0', '#7a2433') }
})

export const blanket = () => canvasTex(1024, 1280, (g, W, H) => {
  g.fillStyle = '#8c1f2e'; g.fillRect(0, 0, W, H)
  g.fillStyle = '#f0dfbf'; g.fillRect(150, 90, W - 300, H - 330)
  g.fillStyle = '#b9705a'; g.fillRect(172, 112, W - 344, H - 374)
  g.fillStyle = '#e6dcae'; g.beginPath(); g.moveTo(500, 112); g.lineTo(W - 172, 112); g.lineTo(W - 172, 660); g.quadraticCurveTo(560, 640, 500, 112); g.fill()
  g.fillStyle = '#cf8a70'; g.beginPath(); g.moveTo(172, 1018); g.quadraticCurveTo(430, 760, W - 172, 830); g.lineTo(W - 172, 1018); g.fill()
  g.lineCap = 'round'
  const stem = (c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(...p.slice(2)); g.stroke() }
  stem('#6d7a32', 22, 250, 960, 380, 700, 430, 440); stem('#87923f', 20, 250, 960, 480, 820, 620, 640); stem('#6d7a32', 18, 250, 960, 300, 700, 300, 560)
  g.fillStyle = '#87923f'; g.beginPath(); g.moveTo(330, 850); g.quadraticCurveTo(620, 740, 790, 850); g.quadraticCurveTo(560, 860, 330, 850); g.fill()
  const tulip = (x, y, s, a, c) => {
    g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = '#5a2a22'; g.lineWidth = 6
    for (const [dx, r, k] of [[-34, -.3, .92], [34, .3, .92], [0, 0, 1]]) { g.fillStyle = c; g.beginPath(); g.ellipse(dx * s, 0, 42 * s, 88 * s * k, r, 0, 7); g.fill(); g.stroke() }
    g.restore()
  }
  tulip(440, 370, 1.05, .15, '#e8b94e'); tulip(655, 570, 1.15, .6, '#efc965'); tulip(300, 500, .85, -.15, '#e2705f')
})

// every picture in posters/ (except the reference photos and the laptop picture), keyed by file name without the extension
const files = import.meta.glob(['../posters/*.{jpg,jpeg,png,webp}', '!../posters/note.jpg', '!../posters/headphones.jpg', '!../posters/mategy.png', '!../posters/Screenshot*'], { eager: true, query: '?url', import: 'default' })
export const posterImages = Object.fromEntries((await Promise.all(Object.entries(files).map(async ([path, url]) => {
  const t = await new THREE.TextureLoader().loadAsync(url).catch(() => null)
  if (!t) return null
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  return [path.split('/').pop().replace(/\.\w+$/, ''), t]
}))).filter(Boolean))

// the label image that wraps round the can on the desk
export const canLabel = await new THREE.TextureLoader().loadAsync(labelUrl)
export const laptopScreen = await new THREE.TextureLoader().loadAsync(laptopUrl)
for (const t of [canLabel, laptopScreen]) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8 }

// app icons that are pictures, loaded up front so the screens can paint them
const pics = Object.fromEntries(await Promise.all(Object.values(projects).filter(p => p.icon).map(async p => {
  const img = new Image(); img.src = p.icon
  await img.decode().catch(() => {})
  return [p.icon, img]
})))
// draws an app's picture, or its glyph on its colour
function appIcon(g, p, x, y, s, r) {
  const img = pics[p.icon]
  if (img?.naturalWidth) { g.save(); g.beginPath(); g.roundRect(x, y, s, s, r); g.clip(); g.drawImage(img, x, y, s, s); g.restore(); return }
  rr(g, x, y, s, s, r, p.color); g.fillStyle = '#fff'; g.font = `${Math.round(s * .6)}px sans-serif`; g.fillText(p.glyph, x + s / 2, y + s * .72)
}

export const monitorScreen = apps => canvasTex(1024, 576, (g, W, H) => {
  const s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, '#174a74'); s.addColorStop(.6, '#5aa7c4'); s.addColorStop(1, '#123552'); g.fillStyle = s; g.fillRect(0, 0, W, H)
  g.fillStyle = '#d8eef2'; g.beginPath(); g.moveTo(0, 400); g.bezierCurveTo(300, 330, 600, 470, 1024, 370); g.lineTo(1024, 410); g.bezierCurveTo(600, 510, 300, 370, 0, 440); g.fill()
  g.textAlign = 'center'
  apps.forEach((p, i) => {
    const x = 28 + ((i / 4) | 0) * 100, y = 26 + (i % 4) * 124
    appIcon(g, p, x, y, 76, 19); g.fillStyle = '#fff'
    g.font = `700 16px ${FONT}`; g.fillText(p.name, x + 38, y + 98, 98)
  })
  rr(g, 150, 60, 640, 400, 14, '#22252f'); rr(g, 150, 60, 640, 36, 14, '#373b49')
  const cs = ['#e88f6a', '#8fd0b0', '#e9c46a', '#8bb8ea']
  for (let r = 0; r < 12; r++) { let x = 180 + (r % 4) * 28; for (let k = 0; k < 4; k++) { const w = 40 + rnd() * 100; rr(g, x, 120 + r * 27, w, 11, 5, cs[(rnd() * 4) | 0]); x += w + 14 } }
  rr(g, 620, 300, 350, 210, 14, '#11131a'); for (let r = 0; r < 6; r++) rr(g, 645, 330 + r * 28, 90 + rnd() * 200, 9, 4, '#7bc49a')
  g.fillStyle = '#0d2236'; g.fillRect(0, H - 32, W, 32)
})
export const phoneScreen = apps => canvasTex(300, 655, (g, W, H) => {
  const s = g.createLinearGradient(0, 0, W, H); s.addColorStop(0, '#f0a35e'); s.addColorStop(1, '#8c1f2e'); g.fillStyle = s; g.fillRect(0, 0, W, H)
  g.fillStyle = '#fff'; g.font = `700 76px ${FONT}`; g.textAlign = 'center'; g.fillText('22:10', W / 2, 150); rr(g, 105, 17, 90, 27, 14, '#0b0b0d')
  apps.forEach((p, i) => { const x = 34 + (i % 3) * 84, y = 230 + ((i / 3) | 0) * 90; appIcon(g, p, x, y, 64, 16) })
})

// the laptop in the room while a song plays: cover, title, artist and how far along it is
export function nowPlayingScreen() {
  const W = 1024, H = 640
  const texture = canvasTex(W, H, () => {})
  const g = texture.image.getContext('2d')
  const covers = new Map()
  let last = null, key = ''
  const time = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
  function cover(url) {
    if (!url) return null
    if (!covers.has(url)) { const img = new Image(); img.onload = () => { key = ''; draw(last) }; img.src = url; covers.set(url, img) }
    const img = covers.get(url)
    return img.complete && img.naturalWidth ? img : null
  }
  function draw(s) {
    last = s
    if (!s) return
    const k = [s.track.title, s.playing, Math.floor(s.time), Math.floor(s.duration), s.tint].join('|')
    if (k === key) return
    key = k
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, s.tint); bg.addColorStop(.85, '#121212'); g.fillStyle = bg; g.fillRect(0, 0, W, H)
    // cover
    const img = cover(s.track.cover), cs = 380, cx = 64, cy = (H - cs) / 2 - 10
    g.save(); g.shadowColor = '#000a'; g.shadowBlur = 40; g.shadowOffsetY = 12
    rr(g, cx, cy, cs, cs, 14, '#333'); g.restore()
    if (img) { g.save(); g.beginPath(); g.roundRect(cx, cy, cs, cs, 14); g.clip(); g.drawImage(img, cx, cy, cs, cs); g.restore() }
    // words
    const x = cx + cs + 52, w = W - x - 56
    g.textAlign = 'left'; g.textBaseline = 'alphabetic'
    g.fillStyle = '#1ed760'; g.font = `800 26px ${FONT}`; g.fillText(s.playing ? 'NOW PLAYING' : 'PAUSED', x, cy + 40)
    g.fillStyle = '#fff'; g.font = `800 72px ${FONT}`; g.fillText(s.track.title, x, cy + 122, w)
    g.fillStyle = '#c8c8c8'; g.font = `500 34px ${FONT}`; g.fillText(s.track.artist || '', x, cy + 172, w)
    // progress
    const py = cy + 250, f = s.duration ? Math.min(s.time / s.duration, 1) : 0
    rr(g, x, py, w, 10, 5, '#ffffff40'); if (f) rr(g, x, py, Math.max(10, w * f), 10, 5, '#fff')
    g.fillStyle = '#c8c8c8'; g.font = `500 24px ${FONT}`
    g.fillText(time(s.time), x, py + 44); g.textAlign = 'right'; g.fillText(s.duration ? time(s.duration) : '', x + w, py + 44)
    // buttons: previous, play or pause, next
    const by = cy + cs - 34, mid = x + w / 2
    g.fillStyle = '#fff'; g.beginPath(); g.arc(mid, by, 38, 0, 7); g.fill()
    g.fillStyle = '#000'
    if (s.playing) { g.fillRect(mid - 13, by - 15, 9, 30); g.fillRect(mid + 4, by - 15, 9, 30) }
    else { g.beginPath(); g.moveTo(mid - 10, by - 17); g.lineTo(mid + 17, by); g.lineTo(mid - 10, by + 17); g.fill() }
    g.fillStyle = '#c8c8c8'
    const skip = (cx, dir) => { g.beginPath(); g.moveTo(cx - 14 * dir, by - 16); g.lineTo(cx + 10 * dir, by); g.lineTo(cx - 14 * dir, by + 16); g.fill(); g.fillRect(dir > 0 ? cx + 10 : cx - 15, by - 16, 5, 32) }
    skip(mid - 110, -1); skip(mid + 110, 1)
    texture.needsUpdate = true
  }
  return { texture, draw }
}

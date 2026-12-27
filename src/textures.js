import * as THREE from 'three'
import labelUrl from './assets/can-label.jpg'
import laptopUrl from './assets/laptop-screen.jpg'
import { projects } from './config.js'
import { rng, heights, mottle } from './materials.js'
import { small } from './device.js'
import { NOTE_COLORS } from './guestbook.js'
import cvText from './cv.html?raw'

export function canvasTex(w, h, draw, repeat) {
  let c = document.createElement('canvas')
  c.width = w; c.height = h
  draw(c.getContext('2d'), w, h)
  if (small && w * h > 2e6) { // phones have little memory: keep the biggest pictures at half size
    const half = document.createElement('canvas'); half.width = w / 2; half.height = h / 2
    const g = half.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, w / 2, h / 2)
    c.width = c.height = 0; c = half
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat) }
  return t
}
const FONT = '"Bricolage Grotesque Variable", sans-serif'
const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(77)
const rr = (g, x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill() }

// herringbone parquet for the whole 6 x 5.4 m floor: a colour picture and a height picture of the same planks
export function floor() {
  const W = 2560, H = 2304, s = 36, n = 4
  const draw = (g, bump) => {
    const r = rng(77)
    g.fillStyle = bump ? '#000' : '#3f2510'; g.fillRect(0, 0, W, H)
    const plank = (x, y, w, h) => {
      const up = h > w, L = up ? h : w, hue = 30 + r() * 6, sat = 36 + r() * 12, light = 42 + r() * 15, tone = 205 + r() * 50 | 0
      g.save(); g.translate(x, y); if (up) { g.translate(w, 0); g.rotate(Math.PI / 2) }
      g.beginPath(); g.rect(.8, .8, L - 1.6, s - 1.6); g.clip()
      g.fillStyle = bump ? `rgb(${tone} ${tone} ${tone})` : `hsl(${hue} ${sat}% ${light}%)`; g.fillRect(0, 0, L, s)
      const bow = (r() - .5) * 14
      for (let i = 0; i < 11; i++) { // grain
        const gy = r() * s, a = r()
        g.strokeStyle = bump ? `rgb(0 0 0 / ${a * .18})` : a > .8 ? `hsl(${hue + 4} 60% 68% / .25)` : `hsl(${hue - 6} 60% 20% / ${.06 + a * .3})`
        g.lineWidth = .5 + r() * 1.6; g.beginPath(); g.moveTo(0, gy); g.quadraticCurveTo(L / 2, gy + bow, L, gy + (r() - .5) * 5); g.stroke()
      }
      if (!bump) { g.strokeStyle = 'rgb(35 18 6 / .5)'; g.lineWidth = 2; g.strokeRect(0, 0, L, s) }
      g.restore()
    }
    g.save(); g.translate(W / 2, H / 2); g.rotate(Math.PI / 4)
    for (let i = -50; i < 50; i++) for (let j = -14; j < 14; j++) {
      const x = i * s + j * n * s, y = i * s - j * n * s
      if (Math.hypot(x, y) > 1950) { for (let k = 0; k < 90; k++) r(); continue }
      plank(x, y, n * s, s); plank(x, y + s, s, n * s)
    }
    g.restore()
    if (!bump) { mottle(g, W, H, 'plush', 1500, .45); mottle(g, W, H, 'plaster', 700, .25) }
  }
  return { map: canvasTex(W, H, g => draw(g, false)), bumpMap: canvasTex(W, H, g => draw(g, true)) }
}

// A worn Persian carpet: drawn mirrored four ways, then broken up into knots, faded bands and thin patches.
export const rug = () => canvasTex(2048, 1496, (g, W, H) => {
  const navy = '#22344c', blue = '#527391', wine = '#6b2430', clay = '#a5654a', rose = '#bd927a', cream = '#d8c6a2', olive = '#8d8a5e', ink = '#16202f'
  const four = fn => { for (const a of [-1, 1]) for (const b of [-1, 1]) { g.save(); g.translate(W / 2, H / 2); g.scale(a, b); fn(); g.restore() } }
  const petal = (r, w, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(w, -r * .35, w * .9, -r * .85, 0, -r); g.bezierCurveTo(-w * .9, -r * .85, -w, -r * .35, 0, 0); g.fill() }
  const rosette = (x, y, r, a, b, c, n = 8) => {
    g.save(); g.translate(x, y)
    for (let i = 0; i < n; i++) { g.save(); g.rotate(i * 2 * Math.PI / n); petal(r, r * .42, ink); petal(r * .92, r * .34, a); petal(r * .6, r * .18, b); g.restore() }
    g.fillStyle = ink; g.beginPath(); g.arc(0, 0, r * .3, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(0, 0, r * .22, 0, 7); g.fill()
    g.restore()
  }
  const palmette = (x, y, r, a, c1, c2, c3) => {
    g.save(); g.translate(x, y); g.rotate(a)
    for (const [t, k] of [[1.25, .6], [.85, .82], [.42, .96], [0, 1.08]]) for (const s of t ? [-1, 1] : [1]) { g.save(); g.rotate(s * t); petal(r * k, r * .34, ink); petal(r * k * .9, r * .27, c1); petal(r * k * .62, r * .16, c2); g.restore() }
    petal(r * .42, r * .16, c3); g.restore()
  }
  const vine = (pts, c, w, leaf) => { // curve with leaves on alternate sides
    const k = new THREE.SplineCurve(pts.map(p => new THREE.Vector2(...p))), q = k.getSpacedPoints(80)
    g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); q.forEach(p => g.lineTo(p.x, p.y)); g.stroke()
    for (let i = 5; i < 78; i += 7) { const d = Math.atan2(q[i + 1].y - q[i].y, q[i + 1].x - q[i].x); g.save(); g.translate(q[i].x, q[i].y); g.rotate(d + Math.PI / 2 + (i % 2 ? .9 : -.9)); petal(w * 8, w * 2.8, leaf[i % leaf.length]); g.restore() }
  }
  const lobes = (sx, sy, n, depth, c, point = 0) => {
    g.fillStyle = c; g.beginPath()
    for (let i = 0; i <= 400; i++) { const t = i / 400 * 2 * Math.PI, k = 1 - depth + depth * Math.abs(Math.cos(t * n / 2)) + point * Math.pow(Math.abs(Math.cos(t)), 24); g.lineTo(W / 2 + Math.cos(t) * sx * k, H / 2 + Math.sin(t) * sy * k) }
    g.fill()
  }
  const band = (i, c) => { g.fillStyle = c; g.fillRect(i, i, W - 2 * i, H - 2 * i) }
  // borders, from the outside in
  band(0, navy); band(22, cream); band(29, wine); band(62, cream); band(68, navy); band(204, cream); band(210, clay); band(246, cream); band(252, ink); band(258, navy)
  const along = (inset, step, fn) => {
    const nx = Math.round((W - 2 * inset) / step), ny = Math.round((H - 2 * inset) / step)
    for (let i = 0; i < nx; i++) { const x = inset + (i + .5) * (W - 2 * inset) / nx; fn(x, inset, 0, i); fn(x, H - inset, Math.PI, i) }
    for (let i = 0; i < ny; i++) { const y = inset + (i + .5) * (H - 2 * inset) / ny; fn(inset, y, -Math.PI / 2, i); fn(W - inset, y, Math.PI / 2, i) }
  }
  const small = [cream, rose, blue]
  along(45, 26, (x, y, a, i) => { g.save(); g.translate(x, y); g.rotate(a + Math.PI / 4); g.fillStyle = small[i % 3]; g.fillRect(-6, -6, 12, 12); g.fillStyle = navy; g.fillRect(-2, -2, 4, 4); g.restore() })
  along(228, 30, (x, y, a, i) => { g.save(); g.translate(x, y); g.rotate(a + (i % 2 ? Math.PI : 0)); g.translate(0, 14); petal(27, 9, i % 2 ? navy : cream); g.restore() })
  along(136, 124, (x, y, a, i) => {
    g.save(); g.translate(x, y); g.rotate(a)
    vine([[-62, 34], [-30, 46], [0, 30], [30, -46], [62, -34]], olive, 3.4, [cream, rose, clay]); g.restore()
    i % 2 ? palmette(x, y, 50, a + Math.PI, clay, cream, wine) : rosette(x, y, 42, rose, wine, cream)
  })
  for (const x of [136, W - 136]) for (const y of [136, H - 136]) rosette(x, y, 58, clay, cream, wine, 10)
  // field: vines and flowers
  four(() => {
    vine([[60, 420], [220, 440], [380, 390], [560, 420], [700, 330]], olive, 3.6, [clay, cream, blue])
    vine([[720, 60], [690, 160], [740, 260], [640, 330], [560, 300]], olive, 3.6, [rose, blue, cream])
    vine([[430, 460], [520, 380], [610, 360], [690, 420]], blue, 3, [cream, clay])
    palmette(250, 432, 46, 2.6, rose, wine, cream); palmette(690, 190, 50, 1.2, clay, cream, wine)
    rosette(410, 392, 27, cream, clay, wine); rosette(560, 432, 30, rose, wine, cream); rosette(735, 90, 24, cream, wine, clay); rosette(610, 330, 22, clay, cream, navy)
  })
  // filler sprigs, so the ground is never empty
  const sprig = (x, y, a, s, c1, c2) => { g.save(); g.translate(x, y); g.rotate(a); for (const t of [-1, 0, 1]) { g.save(); g.rotate(t * .75); petal(s, s * .2, t ? c2 : c1); g.restore() } g.fillStyle = cream; g.beginPath(); g.arc(0, 0, s * .16, 0, 7); g.fill(); g.restore() }
  four(() => {
    const r = rng(12), put = []
    for (let i = 0; i < 900 && put.length < 62; i++) {
      const x = r() * 745, y = r() * 470
      if ((x / 640) ** 2 + (y / 410) ** 2 < 1 || Math.hypot((x - 766) / 1.15, y - 490) < 285 || put.some(q => Math.hypot(q[0] - x, q[1] - y) < 40)) continue
      put.push([x, y]); sprig(x, y, r() * 6.3, 15 + r() * 10, [rose, cream, clay][r() * 3 | 0], [olive, blue][r() * 2 | 0])
    }
  })
  // corners
  four(() => {
    g.save(); g.translate(W / 2 - 258, H / 2 - 258)
    for (const [k, c] of [[1, cream], [.965, clay], [.8, ink], [.78, wine]]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); for (let i = 0; i <= 80; i++) { const t = Math.PI + i / 80 * Math.PI / 2, q = k * (245 + 22 * Math.abs(Math.cos(t * 8))); g.lineTo(Math.cos(t) * q * 1.15, Math.sin(t) * q) } g.fill() }
    palmette(-84, -74, 74, -.85, rose, cream, navy); rosette(-190, -34, 25, cream, clay, navy); rosette(-38, -168, 25, cream, clay, navy)
    g.restore()
  })
  // medallion
  lobes(612, 388, 16, .09, cream, .16); lobes(600, 377, 16, .09, clay, .15); lobes(520, 322, 16, .1, ink); lobes(514, 317, 16, .1, cream); lobes(496, 304, 16, .1, rose)
  four(() => { vine([[40, 268], [170, 262], [300, 200], [400, 90], [440, 20]], olive, 3.2, [wine, navy, cream]) })
  // scrolls round the two rings of the medallion
  const ring = (n, a, b, fn) => { for (let i = 0; i < n; i++) { const t = (i + .5) / n * 2 * Math.PI, x = W / 2 + Math.cos(t) * a, y = H / 2 + Math.sin(t) * b; fn(x, y, Math.atan2(Math.sin(t) / b, Math.cos(t) / a) + Math.PI / 2, i) } }
  ring(48, 540, 336, (x, y, a, i) => i % 2 ? sprig(x, y, a, 26, navy, wine) : sprig(x, y, a + Math.PI, 20, cream, olive))
  ring(60, 462, 282, (x, y, a, i) => sprig(x, y, a + (i % 2 ? 0 : Math.PI), 20, [wine, clay, navy][i % 3], olive))
  ring(48, 356, 215, (x, y, a, i) => sprig(x, y, a, 18, [navy, wine][i % 2], clay))
  for (let i = 0; i < 12; i++) { const t = (i + .5) / 12 * 2 * Math.PI, x = W / 2 + Math.cos(t) * 408, y = H / 2 + Math.sin(t) * 248; i % 2 ? rosette(x, y, 33, wine, cream, navy) : palmette(x, y, 40, t + Math.PI / 2, navy, cream, wine) }
  lobes(330, 200, 12, .13, ink); lobes(323, 195, 12, .13, cream); lobes(308, 184, 12, .13, navy)
  for (let i = 0; i < 12; i++) { const t = i / 12 * 2 * Math.PI; rosette(W / 2 + Math.cos(t) * 228, H / 2 + Math.sin(t) * 134, 22, i % 2 ? clay : rose, cream, wine) }
  ring(36, 268, 160, (x, y, a, i) => sprig(x, y, a, 15, [cream, rose][i % 2], blue)); ring(28, 188, 112, (x, y, a, i) => sprig(x, y, a, 13, clay, olive))
  lobes(172, 104, 8, .16, cream); lobes(162, 96, 8, .16, wine); rosette(W / 2, H / 2, 74, rose, cream, navy, 12)

  // weave it: every 3px block is one knot, with its own shade
  const src = g.getImageData(0, 0, W, H), out = g.createImageData(W, H), r = rng(9), k = 3, fade = heights('plush'), spots = heights('plaster')
  for (let y = 0; y < H; y += k) {
    const row = .93 + .1 * Math.sin(y * .021) * Math.sin(y * .0067 + 1) + (r() - .5) * .05
    for (let x = 0; x < W; x += k) {
      const sx = Math.min(W - 1, Math.max(0, x + ((r() - .5) * 5 | 0))), sy = Math.min(H - 1, Math.max(0, y + ((r() - .5) * 5 | 0))), i = (sy * W + sx) * 4
      const wear = Math.max(0, fade[(y >> 2) % 512 * 512 + (x >> 2) % 512] * .6 + spots[(y >> 1) % 512 * 512 + (x >> 1) % 512] * .55 - .57) * 1.5, m = row * (.84 + r() * .3)
      const R = (src.data[i] * (1 - wear) + 176 * wear) * m, G = (src.data[i + 1] * (1 - wear) + 150 * wear) * m, B = (src.data[i + 2] * (1 - wear) + 118 * wear) * m
      for (let b = 0; b < k && y + b < H; b++) for (let a = 0; a < k && x + a < W; a++) { const o = ((y + b) * W + x + a) * 4, e = b === k - 1 ? .8 : a === k - 1 ? .9 : 1.04; out.data[o] = R * e; out.data[o + 1] = G * e; out.data[o + 2] = B * e; out.data[o + 3] = 255 }
    }
  }
  g.putImageData(out, 0, 0)
})

// the plush tulip blanket
export const blanket = () => canvasTex(1536, 1920, (g, W, H) => {
  g.scale(1.5, 1.5); W /= 1.5; H /= 1.5
  g.fillStyle = '#74101f'; g.fillRect(0, 0, W, H)
  const patch = (c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach(q => g.lineTo(...q)); g.fill() }
  patch('#a5695a', [0, 110], [150, 90], [150, 1010], [0, 960]); patch('#b57a6c', [W - 150, 0], [W, 0], [W, 720], [W - 150, 640])
  g.fillStyle = '#ead9b8'; g.fillRect(142, 82, W - 284, H - 314)
  g.fillStyle = '#2b1717'; g.fillRect(166, 106, W - 332, H - 362)
  g.save(); g.beginPath(); g.rect(171, 111, W - 342, H - 372); g.clip()
  g.fillStyle = '#93513f'; g.fillRect(0, 0, W, H)
  const glow = g.createRadialGradient(700, 330, 60, 660, 400, 430); glow.addColorStop(0, '#dcdcae'); glow.addColorStop(.62, '#cfc698'); glow.addColorStop(.8, '#bf8d74'); glow.addColorStop(1, '#93513f00'); g.fillStyle = glow; g.fillRect(0, 0, W, 800)
  g.lineCap = 'round'
  const stem = (c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(...p.slice(2)); g.stroke() }
  for (const [w, c] of [[34, '#1f2414'], [24, '#6b7330'], [8, '#a9a552']]) { stem(c, w, 230, 990, 380, 700, 430, 440); stem(c, w, 235, 990, 480, 820, 620, 640); stem(c, w * .8, 225, 990, 300, 700, 300, 560) }
  const leaf = (x, y, a, l, w) => { g.save(); g.translate(x, y); g.rotate(a); for (const [k, c] of [[1.08, '#1f2414'], [1, '#6f7a30'], [.55, '#9aa04a']]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * .5, -w * k, l * (k > 1 ? 1.02 : 1), 0); g.quadraticCurveTo(l * .5, w * k * .6, 0, 0); g.fill() } g.restore() }
  leaf(330, 850, -.12, 480, 90); leaf(300, 820, -1.9, 300, 60); leaf(400, 760, -.75, 260, 46)
  const tulip = (x, y, s, a, c, hi) => {
    g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.strokeStyle = '#33150f'; g.lineWidth = 6; g.lineJoin = 'round'
    for (const [dx, r, k] of [[-46, -.36, .9], [46, .36, .9], [-22, -.12, 1], [24, .14, .97], [0, 0, .86]]) {
      g.save(); g.translate(dx, 0); g.rotate(r); const f = g.createLinearGradient(0, -100, 0, 90); f.addColorStop(0, hi); f.addColorStop(1, c); g.fillStyle = f
      g.beginPath(); g.moveTo(0, 92 * k); g.bezierCurveTo(-58, 50, -46, -50, 0, -104 * k); g.bezierCurveTo(46, -50, 58, 50, 0, 92 * k); g.fill(); g.stroke(); g.restore()
    }
    g.restore()
  }
  tulip(440, 370, 1.1, .15, '#d9912f', '#f0d57e'); tulip(655, 570, 1.25, .6, '#dc9c37', '#f3dc8c'); tulip(300, 500, .95, -.15, '#c84a3e', '#eda08a')
  g.fillStyle = '#231414'; g.font = 'italic 700 58px "Segoe Script", "Brush Script MT", cursive'; g.fillText('Santamora', 540, 985)
  g.restore()
  mottle(g, W, H, 'plush', 420, .85); mottle(g, W, H, 'boucle', 300, .3)
})

// printed cotton for the pillowcase and the folded sheet
export const print = kind => canvasTex(512, 512, (g, W) => {
  g.fillStyle = kind === 'dots' ? '#f1eeea' : '#9cc4ba'; g.fillRect(0, 0, W, W)
  const at = (x, y, fn) => { for (const a of [-W, 0, W]) for (const b of [-W, 0, W]) { g.save(); g.translate(x + a, y + b); fn(); g.restore() } }
  if (kind === 'dots') { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) at(i * 64 + (j % 2) * 32, j * 64, () => { g.rotate(i + j); g.strokeStyle = (i + j) % 2 ? '#4a5a96' : '#8a76a8'; g.lineWidth = 5; g.strokeRect(-7, -7, 14, 14) }) }
  else for (const [x, y, s] of [[130, 130, 1], [386, 386, 1], [386, 130, .6], [130, 386, .6]]) at(x, y, () => { for (let k = 0; k < 3; k++) for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * Math.PI / 6 + k * .26); g.fillStyle = ['#a95f24', '#e9d9b4', '#c98236'][k]; g.beginPath(); g.ellipse(0, -(96 - k * 28) * s, 15 * s, 30 * s, 0, 0, 7); g.fill(); g.restore() } })
}, [3, 3])

// embroidered voile for the curtain
export const curtain = () => canvasTex(512, 1792, (g, W, H) => {
  g.fillStyle = '#ddd3bd'; g.fillRect(0, 0, W, H)
  const r = rng(5)
  for (let n = 0; n < 110; n++) {
    let x = r() * W, y = H - Math.pow(r(), 1.8) * H * .75, a = -1.57 + (r() - .5)
    g.strokeStyle = g.fillStyle = r() > .5 ? '#c9bb99' : '#ece3cf'; g.lineWidth = 1.6
    g.beginPath(); g.moveTo(x, y)
    for (let i = 0; i < 26; i++) { a += Math.sin(i * .5 + n) * .22; x += Math.cos(a) * 4; y += Math.sin(a) * 4; g.lineTo(x, y); if (i % 5 === 4) { g.ellipse(x + 4, y, 5, 2, a, 0, 7); g.moveTo(x, y) } }
    g.stroke(); g.beginPath(); g.ellipse(x, y, 5, 8, a + 1.57, 0, 7); g.fill()
  }
})
export const label = (text, color = '#d9d9dd') => canvasTex(256, 64, g => { g.clearRect(0, 0, 256, 64); g.fillStyle = color; g.font = `600 46px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 32) })
// how light from the LED strip fades down the wall
export const fadeDown = () => canvasTex(4, 256, (g, W, H) => { for (let y = 0; y < H; y++) { const v = 255 * Math.pow(1 - y / H, 2.6); g.fillStyle = `rgb(${v} ${v} ${v})`; g.fillRect(0, y, W, 1) } })
// basket lattice: white stays, black is a hole
export const lattice = () => canvasTex(64, 64, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#000'; g.beginPath(); g.roundRect(14, 12, 36, 40, 6); g.fill() }, [30, 9])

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
const phonePicture = (g, W, H, apps) => {
  const s = g.createLinearGradient(0, 0, W, H); s.addColorStop(0, '#f0a35e'); s.addColorStop(1, '#8c1f2e'); g.fillStyle = s; g.fillRect(0, 0, W, H)
  g.fillStyle = '#fff'; g.font = `700 76px ${FONT}`; g.textAlign = 'center'; g.fillText(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }), W / 2, 150); rr(g, 105, 17, 90, 27, 14, '#0b0b0d')
  apps.forEach((p, i) => { const x = 34 + (i % 3) * 84, y = 230 + ((i / 3) | 0) * 90; appIcon(g, p, x, y, 64, 16) })
}
// the phone shows the visitor's own time
export function phoneScreen(apps) {
  const t = canvasTex(300, 655, (g, W, H) => phonePicture(g, W, H, apps))
  let shown = new Date().getMinutes()
  setInterval(() => { const m = new Date().getMinutes(); if (m === shown) return; shown = m; phonePicture(t.image.getContext('2d'), 300, 655, apps); t.needsUpdate = true }, 2000)
  return t
}

// six sticky notes side by side in one picture: the newest guestbook notes, or an invitation
export function noteTexture() {
  const S = 340, texture = canvasTex(S * 3, S * 2, () => {}), g = texture.image.getContext('2d')
  const draw = (notes = []) => {
    const list = notes.slice(0, 6)
    if (list.length < 6) list.push({ text: list.length ? 'Leave me a note!' : 'Hi! Leave me a note', name: 'snorkley', color: 0 })
    for (let i = 0; i < 6; i++) {
      const n = list[i], x = i % 3 * S, y = (i / 3 | 0) * S
      const c = g.createLinearGradient(x, y, x, y + S), base = NOTE_COLORS[n ? n.color : (i + 1) % 4] ?? NOTE_COLORS[0]
      c.addColorStop(0, new THREE.Color(base).multiplyScalar(.86).getStyle()); c.addColorStop(.16, base); c.addColorStop(1, base); g.fillStyle = c; g.fillRect(x, y, S, S)
      if (!n) continue
      g.fillStyle = '#2b161c'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'
      // the biggest lettering that still fits
      let lines, size = 54
      for (; size > 17; size -= 3) {
        g.font = `600 ${size}px ${FONT}`; lines = ['']
        for (const word of n.text.split(' ')) { const next = (lines.at(-1) + ' ' + word).trim(); if (lines.at(-1) && g.measureText(next).width > S - 48) lines.push(word); else lines[lines.length - 1] = next }
        if (lines.length * size * 1.12 < S - 96 && lines.every(l => g.measureText(l).width < S - 44)) break
      }
      lines.forEach((l, k) => g.fillText(l, x + S / 2, y + (S - 40) / 2 + (k - (lines.length - 1) / 2) * size * 1.12 + size * .34, S - 40))
      g.font = `700 24px ${FONT}`; g.globalAlpha = .7; g.fillText(n.name || 'Someone', x + S / 2, y + S - 24, S - 40); g.globalAlpha = 1
    }
    texture.needsUpdate = true
  }
  draw()
  return { texture, draw }
}

// a page of the notebook, and the page with the start of the CV on it
export const ruledPage = () => canvasTex(512, 720, (g, W, H) => { g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#b9bfdc'; for (let y = 78; y < H - 20; y += 26) g.fillRect(0, y, W, 1.5) })
export const cvPage = () => canvasTex(1024, 1510, (g, W, H) => {
  g.fillStyle = '#fbf5e6'; g.fillRect(0, 0, W, H)
  g.textBaseline = 'alphabetic'
  const M = 84, looks = { H2: [62, 800, 0, '#2b161c'], H3: [36, 800, 34, '#454f8c'], H4: [25, 700, 14, '#2b161c'], P: [24, 450, 8, '#2b161c'], LI: [24, 450, 8, '#2b161c'] }
  let y = 78
  for (const e of new DOMParser().parseFromString(cvText, 'text/html').body.querySelectorAll('h2, h3, h4, p, li')) {
    const [size, weight, gap, color] = looks[e.tagName], x = e.tagName === 'LI' ? M + 26 : M
    g.font = `${weight} ${size}px ${FONT}`; g.fillStyle = color
    y += gap
    const lines = ['']
    for (const word of e.textContent.trim().split(/\s+/)) { const next = (lines.at(-1) + ' ' + word).trim(); if (lines.at(-1) && g.measureText(next).width > W - M - x) lines.push(word); else lines[lines.length - 1] = next }
    if (y + lines.length * size * 1.32 > H - 60) break
    if (e.tagName === 'LI') { g.beginPath(); g.arc(M + 8, y + size * .72, 4, 0, 7); g.fill() }
    for (const l of lines) { g.fillText(l, x, y + size); y += size * 1.32 }
  }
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

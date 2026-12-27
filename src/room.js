import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import * as T from './textures.js'
import { paint, cloth, wood, metal, normals, shades, rng, worldUV, soft, pillow, drape, lathe, Coil } from './materials.js'
import { projects, phoneApps, browser, game, about, work, posters as posterList } from './config.js'
import { listen } from './music.js'
import { cat, snorkel, noteWall, sway } from './extras.js'

// Metres. Back (window) wall at z = -D, right (headboard) wall at x = W.
export const W = 3, D = 2.7, H = 3
const FACE_LEFT = -Math.PI / 2 // turns something built facing +z so it backs onto the right wall

const glow = o => new THREE.MeshBasicMaterial({ toneMapped: false, ...o })

function put(parent, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat)
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz)
  m.castShadow = m.receiveShadow = true
  parent.add(m)
  return m
}
const asMat = c => (c.isMaterial ? c : paint(c))
const box = (p, w, h, d, c, x, y, z, r = .02, ...rot) =>
  put(p, worldUV(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01))), asMat(c), x, y, z, ...rot)
const cyl = (p, a, b, h, c, x, y, z, ...rot) => put(p, new THREE.CylinderGeometry(a, b, h, 40), asMat(c), x, y, z, ...rot)
const ball = (p, r, c, x, y, z) => put(p, new THREE.SphereGeometry(r, 28, 18), asMat(c), x, y, z)
const plane = (p, w, h, mat, x, y, z, ...rot) => { const m = put(p, new THREE.PlaneGeometry(w, h), mat, x, y, z, ...rot); m.castShadow = false; return m }
const tube = (p, pts, r, c, steps = 48) => put(p, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(a => new THREE.Vector3(...a))), steps, r, 10), asMat(c))
const group = (p, x = 0, y = 0, z = 0, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g); return g }

export function buildRoom(scene) {
  const room = group(scene)
  const items = {}

  shell(room)
  const curtain = windowWall(room)
  bed(room)
  items.phone = phone(room)
  nightstand(room)
  const kitty = cat(couch(room), -.03, .565, .69, 3.1)
  items.cat = kitty.g
  door(room)
  Object.assign(items, desk(room))
  chair(room)
  bits(room)
  Object.assign(items, posters(room))
  const lamp = ceilingLamp(room)
  items.lamp = lamp.g
  const led = ledStrip(room)
  items.leds = led.g
  items.notes = noteWall(room, -.17, 1.86, -D)
  // hidden around the room for visitors to find
  const hidden = [
    [-1.3, 2.475, -D + .07, .25, -1.35], // lying on top of the air conditioner
    [-2.42, .27, -2.02, .6, -.4, .5], // in the waste basket
    [2.64, .05, -.98, -.9, -.5], // under the nightstand
    [1.49, .315, 1.86, -1.2, .1, .5], // in a boot
    [-.75, .05, -2.32, .3, -.5], // under the desk
  ]
  hidden.forEach((at, i) => { items['snorkel-' + i] = snorkel(room, ...at) })
  return { items, lamp, led, kitty, curtain, room }
}

function shell(p) {
  const plaster = (rx, ry) => { const n = normals('plaster', 1).clone(); n.repeat.set(rx, ry); return paint('#eeebe6', { roughness: .94, normalMap: n, normalScale: new THREE.Vector2(.1, .1) }) }
  const wall = plaster(1.4, 1.4), trim = paint('#f3f0ea', { roughness: .6 }), cut = paint('#5b3230', { roughness: .8 }), skirt = wood('#4a2a1f')
  plane(p, W * 2, D * 2, paint('#ffffff', { ...T.floor(), bumpScale: 1.2, roughness: .42 }), 0, 0, 0, -Math.PI / 2)
  box(p, W * 2 + .24, .2, D * 2 + .24, cut, .06, -.105, -.06, .03)
  box(p, W * 2 + .16, H, .16, wall, .08, H / 2, -D - .08, .005)
  box(p, .16, H, D * 2, wall, W + .08, H / 2, 0, .005)
  box(p, W * 2 + .16, .05, .17, cut, .08, H + .025, -D - .08, .01)
  box(p, .17, .05, D * 2, cut, W + .08, H + .025, 0, .01)
  // stepped plaster moulding at the top, wooden skirting at the bottom
  for (const [y, h, t, m] of [[H - .03, .06, .13, trim], [H - .075, .03, .1, trim], [H - .11, .04, .07, trim], [H - .15, .025, .045, trim], [.05, .1, .022, skirt], [.108, .016, .014, skirt]]) {
    box(p, W * 2, h, t, m, 0, y, -D + t / 2, .012)
    box(p, t, h, D * 2, m, W - t / 2, y, 0, .012)
  }
  rug(p)
}

function windowWall(p) {
  const g = group(p, 1.45, 1.62, -D)
  const cream = wood('#e4dac6', { lo: .8, roughness: .55 }), slat = wood('#7c6a55', { tile: .3 }), brass = metal('#c9a25e', .35)
  box(g, 1.5, 1.2, .08, cream, 0, 0, .03)
  const glass = paint('#9fb4b8', { roughness: .04, metalness: .2, transparent: true, opacity: .2 })
  for (const s of [-1, 1]) {
    box(g, .64, 1.02, .05, wood('#5d4e3d'), s * .35, 0, .055)
    for (let i = 0; i < 20; i++) box(g, .56, .036, .012, slat, s * .35, -.455 + i * .048, .086, .005, .6)
    box(g, .05, 1.1, .06, cream, s * .69, 0, .1, .008); box(g, .05, 1.1, .06, cream, s * .045, 0, .1, .008)
    for (const y of [-.52, .52]) box(g, .68, .06, .06, cream, s * .35, y, .1, .008)
    plane(g, .6, 1, glass, s * .37, 0, .112)
    for (const y of [-.36, .36]) cyl(g, .009, .009, .07, brass, s * .722, y, .125)
  }
  box(g, .022, .05, .02, brass, 0, 0, .138, .004); box(g, .016, .11, .014, brass, 0, -.045, .155, .006)
  box(g, 1.62, .045, .2, cream, 0, -.63, .09, .012); box(g, 1.54, .05, .1, cream, 0, -.675, .05, .01)
  box(p, 2.35, .26, .26, wood('#3b2220', { tile: .8 }), 1.2, 2.5, -D + .13, .008)
  // curtain: embroidered voile gathered into uneven pleats
  const geo = new THREE.PlaneGeometry(.52, 2.05, 160, 40), a = geo.attributes.position
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i), t = .5 - a.getY(i) / 2.05, u = x * 62 + Math.sin(x * 17) * 1.3
    a.setZ(i, Math.sin(u + t * .5) * (.026 + .016 * t) + Math.sin(u * .37 + t * 3) * .014 * t); a.setX(i, x * (.84 + t * .26) + Math.sin(u) * .004 + Math.sin(t * 5 + x * 8) * .008 * t)
  }
  geo.computeVertexNormals()
  const voile = new THREE.MeshPhysicalMaterial({ map: T.curtain(), roughness: .8, side: THREE.DoubleSide, sheen: .6, sheenRoughness: .4, sheenColor: new THREE.Color('#fff6e0') })
  put(p, geo, voile, .4, 1.36, -D + .15)

  // air conditioner
  const ac = group(p, -.95, 2.3, -D + .13), shellMat = paint('#f4f1ea', { roughness: .28 }), dark = paint('#2b2b2e', { roughness: .7 })
  put(ac, soft(1.05, .32, .24, .05, { warp: v => { if (v.z > 0) v.z -= Math.max(0, -v.y - .04) * .45 } }), shellMat)
  box(ac, 1.0, .004, .01, paint('#b9b5ac'), 0, -.045, .1165, .001); box(ac, .92, .034, .03, dark, 0, -.128, .07, .01, .5)
  box(ac, .94, .008, .07, shellMat, 0, -.118, .097, .003, .75)
  for (let i = 0; i < 26; i++) box(ac, .003, .02, .02, paint('#55555a'), -.44 + i * .0352, -.13, .078, .001, .5)
  for (let i = 0; i < 9; i++) box(ac, .98, .003, .008, paint('#c9c5bc'), 0, .16, -.08 + i * .02, .001)
  const badge = put(ac, new THREE.SphereGeometry(.03, 20, 10), paint('#1f4f9c', { roughness: .25 }), -.42, .05, .119); badge.scale.set(1.15, .5, .1)
  box(ac, .035, .008, .004, glow({ color: '#7bf0a5' }), .42, -.02, .12, .002)

  // ice skates hanging by their laces
  const sk = group(p, -2.56, 1.95, -D + .06), hide = paint('#1b1b20', { roughness: .42, normalMap: normals('leather', .06), normalScale: new THREE.Vector2(.5, .5) }), lace = cloth('#e9dfc9', { tile: .01 }), steel = metal('#d5dade', .18)
  box(sk, .05, .14, .03, wood('#3a2226'), 0, 0, -.03); tube(sk, [[0, .02, 0], [0, .02, .04], [0, -.02, .055], [0, -.01, .075]], .006, metal('#8a8d92'))
  for (const s of [-1, 1]) {
    for (const o of [-.012, .012]) tube(sk, [[o, 0, .05], [s * .06 + o, -.12, .07], [s * .12 + o, -.26, .1]], .0045, lace)
    const b = group(sk, s * .14, -.42, .1); b.rotation.z = s * -.18
    put(b, soft(.15, .32, .13, .05, { puff: .02, wrinkle: .008 }), hide, 0, .07, 0)
    put(b, soft(.29, .13, .13, .06, { puff: .015, warp: v => { v.y -= Math.max(0, s * v.x) * .18 } }), hide, s * .065, -.075, 0)
    put(b, soft(.13, .05, .115, .025, { puff: .015 }), cloth('#3c3c44', { tile: .02 }), 0, .23, 0)
    put(b, soft(.05, .2, .09, .025, { puff: .02 }), hide, s * .07, .11, 0)
    for (let i = 0; i < 6; i++) { box(b, .07, .007, .007, lace, s * .015, .19 - i * .034, .073, .003, 0, 0, i % 2 ? .25 : -.25); for (const q of [-1, 1]) cyl(b, .005, .005, .004, steel, s * .015 + q * .038, .19 - i * .034, .07, Math.PI / 2) }
    box(b, .29, .018, .07, '#0f0f12', s * .065, -.147, 0, .008)
    for (const q of [-.05, .165]) box(b, .05, .05, .024, '#e8e8ea', s * q, -.172, 0, .008)
    box(b, .33, .03, .005, steel, s * .06, -.208, 0, .002)
    tube(b, [[s * .05, .18, .075], [s * .1, -.1, .1], [s * .06, -.42, .06], [s * .09, -.6, .05]], .0035, '#17171a')
  }
  return sway(voile, 2.05)
}

function bed(p) {
  const g = group(p, W - .02, 0, -1.98, FACE_LEFT)
  const dark = wood('#2e1c18', { tile: .7 }), strip = wood('#4d3022', { tile: .3 })
  box(g, 1.42, 1.25, .07, dark, 0, .64, .05, .008)
  put(g, soft(1.33, 1.16, .05, .02, { puff: .008 }), cloth('#cbb795', { bumps: 'boucle', tile: .3, depth: .35, lo: .75, sheen: .2 }), 0, .645, .08)
  // the bent wooden line on the headboard
  const line = pts => { const m = put(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q, 0)), false, 'catmullrom', .15), 90, .022, 10), strip, 0, 0, .108); m.scale.z = .45 }
  line([[-.4, 1.22], [-.4, .9], [-.4, .5]])
  line([[-.4, 1.02], [-.385, .985], [-.34, .97], [0, .97], [.28, .97], [.335, .95], [.355, .9], [.355, .7], [.355, .5]])
  box(g, 1.32, .24, 2, dark, 0, .2, 1.09, .01)
  for (const x of [-.6, .6]) box(g, .07, .1, .07, dark, x, .05, 2, .01)
  put(g, soft(1.28, .24, 1.98, .06, { puff: .01 }), cloth('#efe6d6', { tile: .04, lo: .85 }), 0, .43, 1.1)
  const cotton = (kind, c = '#ffffff') => new THREE.MeshPhysicalMaterial({ color: c, map: kind && T.print(kind), roughness: .9, sheen: .4, sheenRoughness: .5, normalMap: normals('weave', .025), normalScale: new THREE.Vector2(.35, .35) })
  put(g, pillow(.6, .4, .2, .03), cotton('dots'), -.33, .69, .27, -.95, .05, .02)
  put(g, pillow(.64, .42, .22, .034), cotton(null, '#e4602c'), .32, .7, .28, -.9, -.08, -.04)
  const fold = put(g, new THREE.PlaneGeometry(1.42, .42, 80, 24), cotton('paisley')), f = fold.geometry.attributes.position; fold.material.side = THREE.DoubleSide
  for (let i = 0; i < f.count; i++) { const x = f.getX(i), t = .5 - f.getY(i) / .42, o = Math.max(0, Math.abs(x) - .65); f.setXYZ(i, x - Math.sign(x) * o * .7, .59 + Math.sin(t * Math.PI) * .055 + .012 * Math.sin(x * 19 + t * 5) + .008 * Math.sin(x * 41 - t * 9) - o * 2, .4 + t * .36 + .015 * Math.sin(x * 7)) }
  fold.geometry.computeVertexNormals()

  // blanket: heavy plush that lies in soft creases, then falls over the sides and foot
  const hw = .68, top = .585, len = 1.95, zEnd = 1.5, sin = Math.sin
  const geo = new THREE.PlaneGeometry(1.36 + .72, len, 150, 150), a = geo.attributes.position
  const ridge = (x, w) => { const s = 1 - Math.abs(sin(x)); return Math.pow(s, w) }
  for (let i = 0; i < a.count; i++) {
    const u = a.getX(i), v = len / 2 - a.getY(i)
    const ox = Math.max(0, Math.abs(u) - hw), oz = Math.max(0, v - zEnd), o = Math.hypot(ox, oz), dx = o && ox / o, dz = o && oz / o // which way it falls; corners fan out
    const n = sin(u * 5 + v * 3) + sin(v * 4.1 - u * 2.3)
    const wr = .016 * ridge(v * 5.5 + u * 1.8 + n * .8, 3) + .012 * ridge(u * 6.5 - v * 3 + n, 4) + .007 * sin(u * 9 + v * 5 + n) + .004 * sin(v * 27 - u * 16 + n * 2) + .03 * Math.exp(-(((v - .06) / .07) ** 2))
    const along = Math.min(Math.abs(u), hw) + Math.min(v, zEnd) + Math.atan2(oz, ox) * .12, hang = Math.min(1, o * 5)
    const flare = o * .16 + hang * (.02 * (1 + sin(along * 15 + n)) + .009 * (1 + sin(along * 34 + n * 2))) + Math.min(o, .03) * .9 + dx * dz * hang * .09
    const y = top + wr * (1 - hang) + .025 - o * 1.22
    a.setXYZ(i, Math.sign(u) * (Math.min(Math.abs(u), hw) + dx * flare), Math.max(.03 + .01 * sin(along * 20), y), .65 + Math.min(v, zEnd) + dz * flare)
  }
  geo.computeVertexNormals()
  const pile = normals('plush', .3)
  put(g, geo, new THREE.MeshPhysicalMaterial({ map: T.blanket(), side: THREE.DoubleSide, roughness: .85, normalMap: pile, normalScale: new THREE.Vector2(.5, .5), sheen: 1, sheenRoughness: .32, sheenColor: new THREE.Color('#d99a8c') }))
}

function phone(p) {
  const g = group(p, 1.52, .66, -1.72, -.55)
  g.rotation.x = .04
  // iPhone 15 Pro Max proportions: titanium frame, thin even bezel, side buttons
  const w = .195, h = .406, titanium = '#b3aca1'
  const rounded = (w, h, r) => {
    const s = new THREE.Shape(), x = w / 2, y = h / 2
    s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2)
    s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5)
    return s
  }
  put(g, new THREE.ExtrudeGeometry(rounded(w - .006, h - .006, .031), { depth: .015, bevelEnabled: true, bevelSize: .003, bevelThickness: .003, bevelSegments: 4, curveSegments: 16 }), paint(titanium), 0, -.0075, 0, -Math.PI / 2)
  const face = (inset, mat, y) => {
    const W = w - inset * 2, H = h - inset * 2, geo = new THREE.ShapeGeometry(rounded(W, H, .034 - inset), 16), p = geo.attributes.position, uv = geo.attributes.uv
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / W + .5, p.getY(i) / H + .5)
    put(g, geo, mat, 0, y, 0, -Math.PI / 2).castShadow = false
  }
  face(.003, glow({ color: '#0b0b0d' }), .0112)
  face(.0085, glow({ map: T.phoneScreen(phoneApps.map(k => projects[k])) }), .0122)
  const button = (side, z, len) => box(g, .004, .006, len, '#8f897f', side * (w / 2 + .0005), .001, z, .0015)
  button(1, -.065, .05); button(-1, -.122, .016); button(-1, -.083, .03); button(-1, -.043, .03)
  return g
}

function nightstand(p) {
  const g = group(p, 2.7, 0, -1.0), white = paint('#efeae0', { roughness: .35 })
  for (const x of [-.2, .2]) for (const z of [-.14, .14]) cyl(g, .012, .012, .5, white, x, .25, z)
  for (const z of [-.14, .14]) cyl(g, .008, .008, .4, white, 0, .2, z, 0, 0, Math.PI / 2)
  box(g, .46, .012, .34, paint('#c4dcd8', { roughness: .05, metalness: .1 }), 0, .521, 0, .004); box(g, .44, .02, .32, white, 0, .503, 0, .006)
  alarmClock(g, .1, .528, 0)
  // tissues
  box(g, .22, .075, .11, paint('#a93a72', { roughness: .3 }), -.08, .566, .09, .008, 0, .3); box(g, .1, .002, .04, '#f3dbe6', -.08, .604, .09, .001, 0, .3)
  const tissue = put(g, new THREE.PlaneGeometry(.11, .1, 20, 14), paint('#ffffff', { roughness: 1, side: THREE.DoubleSide }), -.08, .64, .09, 0, .3), t = tissue.geometry.attributes.position
  for (let i = 0; i < t.count; i++) { const k = t.getY(i) / .1 + .5; t.setXYZ(i, t.getX(i) * (.45 + k * .7), t.getY(i) * (1 - Math.abs(t.getX(i)) * 3), Math.sin(t.getX(i) * 90) * .014 * k + Math.sin(k * 5) * .012) }
  tissue.geometry.computeVertexNormals()
}

// twin-bell alarm clock showing the visitor's real time
function alarmClock(p, x, y, z) {
  const g = group(p, x, y, z, -.85), body = paint('#272c37', { roughness: .3 }), brass = metal('#d1a951', .22)
  const R = .08, cy = .105
  for (const s of [-1, 1]) {
    cyl(g, .008, .006, .05, brass, s * .045, .022, 0, 0, 0, s * .35)
    const bell = put(g, new THREE.SphereGeometry(.036, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), brass, s * .048, cy + .078, 0, 0, 0, s * -.5)
    bell.scale.y = .8
  }
  cyl(g, R, R, .055, body, 0, cy, 0, Math.PI / 2)
  cyl(g, R * .86, R * .86, .004, paint('#fbf7ec', {}), 0, cy, .028, Math.PI / 2)
  cyl(g, .004, .004, .035, brass, 0, cy + .09, 0); ball(g, .011, brass, 0, cy + .108, 0)
  const ink = paint('#22252e', {})
  for (let n = 0; n < 12; n++) { const t = n * Math.PI / 6; box(g, .005, n % 3 ? .008 : .015, .002, ink, Math.sin(t) * .057, cy + Math.cos(t) * .057, .031, .0008, 0, 0, -t) }
  const hand = (len, w, c, h) => { const a = group(g, 0, cy, h); box(a, w, len, .002, paint(c, {}), 0, len / 2 - .004, 0, .0008); return a }
  const hour = hand(.034, .008, '#22252e', .033), minute = hand(.051, .005, '#22252e', .0345)
  ball(g, .005, '#8c1f2e', 0, cy, .035)
  const tick = () => { const d = new Date(), m = d.getMinutes(); minute.rotation.z = -m * Math.PI / 30; hour.rotation.z = -(d.getHours() % 12 + m / 60) * Math.PI / 6 }
  tick(); setInterval(tick, 5000)
}

function couch(p) {
  const g = group(p, W - .06, 0, .33, FACE_LEFT)
  g.scale.set(1.07, 1, 1.16) // wide and deep
  const body = cloth('#4d6b57', { bumps: 'boucle', tile: .22, depth: .8, lo: .45 }), seat = cloth('#5d7f68', { bumps: 'boucle', tile: .22, depth: .8, lo: .45 }), cord = cloth('#3f5a48', { tile: .02 })
  const S = (geo, m, ...at) => put(g, geo, m, ...at)
  const brass = metal('#c39a55'), leg = wood('#4a2a1c', { tile: .2 })
  for (const x of [-.8, .8]) for (const z of [.14, .84]) { cyl(g, .03, .017, .13, leg, x, .085, z); cyl(g, .018, .016, .022, brass, x, .012, z) }
  // piping: a cord sewn round the top and bottom of a cushion
  const piping = (par, w, h, d, r) => { for (const s of [-1, 1]) {
    const pts = [], x = w / 2 - r * .3, z = d / 2 - r * .3, c = r * .8
    for (const [a, b, t] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= 5; i++) { const q = (t + i / 5) * Math.PI / 2; pts.push(new THREE.Vector3(a * (x - c) + Math.cos(q) * c, s * (h / 2 - r * .3), b * (z - c) + Math.sin(q) * c)) }
    put(par, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, 'catmullrom', .2), 140, .0055, 7, true), cord)
  } }
  S(soft(1.84, .2, .86, .04, { puff: .006 }), body, 0, .245, .5)
  S(soft(1.8, .64, .24, .09, { puff: .02, wrinkle: .003 }), body, 0, .6, .18, -.1)
  for (const s of [-1, 1]) {
    S(soft(.23, .48, .93, .1, { puff: .022, wrinkle: .004 }), body, s * .87, .4, .5)
    const sit = group(g, s * .378, .445, .58)
    put(sit, soft(.735, .19, .69, .06, { puff: .045, wrinkle: .009, seg: 34, warp: v => { if (v.y > 0) v.y -= .014 * Math.exp(-((v.x * 4) ** 2 + ((v.z - .02) * 4) ** 2)) } }), seat); piping(sit, .735, .19, .69, .06)
    // back cushion with two buttons pulled in
    const back = group(g, s * .375, .745, .34); back.rotation.x = -.2
    const buttons = [-.16, .16]
    put(back, soft(.71, .46, .19, .085, { puff: .07, wrinkle: .013, seg: 40, warp: v => { if (v.z > 0) for (const b of buttons) v.z -= .05 * Math.exp(-(((v.x - b) ** 2 + (v.y - .02) ** 2) / .0035)) } }), seat)
    for (const b of buttons) { const m = ball(back, .013, cord, b, .02, .105); m.scale.z = .5 }
  }
  // throw pillows
  const mustard = cloth('#d79f35', { bumps: 'weave', tile: .045, depth: 1, lo: .5 }), wine = cloth('#7c1526', { bumps: 'plush', tile: .3, depth: .4, sheen: 1, sheenRoughness: .3, sheenColor: new THREE.Color('#d0606c') })
  S(pillow(.45, .45, .19, .02), mustard, -.55, .755, .56, -.36, .3, .1)
  S(pillow(.4, .4, .17, .02), wine, .5, .73, .57, -.4, -.35, -.16)
  // knitted throw over the arm, with tassels
  const wool = kind => cloth(kind, { bumps: 'knit', tile: .075, depth: 1.3, lo: .4, side: THREE.DoubleSide })
  const over = [[.725, .56], [.738, .625], [.775, .665], [.87, .678], [.96, .662], [1.003, .6], [1.008, .45], [1.012, .27]], cream = wool('#eee0c6'), red = wool('#8c1f2e')
  const t = S(drape(over, .5, .007), cream, 0, 0, .55), groups = t.geometry, rows = 60, per = 40 * 6
  groups.clearGroups(); for (let i = 0; i < rows; i++) groups.addGroup(i * per, per, [8, 9, 11, 48, 50, 51, 53].includes(i) ? 1 : 0)
  t.material = [cream, red]
  const last = t.geometry.attributes.position, n = last.count
  for (let i = 0; i <= 40; i += 2) { const k = n - 41 + i, x = last.getX(k), y = last.getY(k), z = last.getZ(k) + .55; ball(g, .006, cream, x, y - .003, z); cyl(g, .003, .008, .055, cream, x, y - .034, z, 0, 0, Math.sin(i) * .1) }
  return g
}

function door(p) {
  const g = group(p, W, 0, 2.02, FACE_LEFT)
  const frame = wood('#4a2218', { tile: .6, roughness: .35 }), rail = wood('#5e2f20', { tile: .4, roughness: .32 }), brass = metal('#cfa75a', .25)
  box(g, 1.12, .12, .34, paint('#8f8a86', { roughness: .8, map: shades('boucle', .25, .55) }), 0, .06, .17, .008)
  box(g, 1.06, 2.2, .08, frame, 0, 1.22, .03, .008)
  const glass = paint('#8fa3a6', { roughness: .06, metalness: 1 })
  for (let r = 0; r < 4; r++) for (const s of [-1, 1]) {
    box(g, .36, .44, .012, glass, s * .21, .5 + r * .49, .076, .002)
    for (const q of [-1, 1]) { box(g, .012, .43, .02, rail, s * .21 + q * .162, .5 + r * .49, .09, .005); box(g, .33, .012, .02, rail, s * .21, .5 + r * .49 + q * .21, .09, .005) }
  }
  for (let r = 0; r < 5; r++) box(g, .84, .06, .05, rail, 0, .255 + r * .49, .085, .01)
  for (const x of [-.42, 0, .42]) box(g, x ? .09 : .06, 2.06, .05, rail, x, 1.23, .087, .01)
  box(g, .05, .26, .008, brass, -.42, 1.08, .114, .003)
  cyl(g, .011, .011, .17, brass, -.42, 1.08, .165); for (const y of [1, 1.16]) { ball(g, .014, brass, -.42, y, .165); cyl(g, .008, .01, .055, brass, -.42, y, .138, Math.PI / 2) }
  cyl(g, .014, .014, .01, brass, -.42, 1.3, .115, Math.PI / 2)
  for (const y of [.5, 1.9]) cyl(g, .012, .012, .1, brass, .5, y, .09)
}

function desk(p) {
  const g = group(p, -.95, 0, -2.2)
  const frame = paint('#1d1d21', { roughness: .45, metalness: .4 }), top = .76, alu = metal('#aeb1b7', .38)
  box(g, 2, .05, .9, paint('#e9e0cd', { roughness: .38, map: shades('plaster', .8, .82) }), 0, top - .025, 0); box(g, 2.02, .06, .03, frame, 0, top - .05, .45)
  for (const x of [-.95, .95]) { for (const z of [-.4, .4]) box(g, .05, .72, .05, frame, x, .36, z, .01); box(g, .04, .04, .8, frame, x, .15, 0, .01) }
  box(g, 1.85, .4, .03, wood('#c9b78c', { tile: .8, lo: .7 }), 0, .5, -.4)
  box(g, 1.4, .006, .56, cloth('#1f1f23', { tile: .012, depth: .5, sheen: .2 }), .02, top + .003, .13, .003)

  const monitor = group(g, -.18, top, -.2)
  box(monitor, .32, .02, .2, frame, 0, .01, 0); box(monitor, .06, .22, .05, frame, 0, .1, -.04)
  box(monitor, .98, .58, .03, frame, 0, .45, .006, .006); box(monitor, .7, .36, .03, frame, 0, .43, -.02, .012)
  box(monitor, .965, .565, .002, paint('#050506', { roughness: .15 }), 0, .45, .0222, .001); box(monitor, .03, .003, .002, glow({ color: '#7fc8ff' }), .44, .172, .0235, .001)
  plane(monitor, .94, .53, glow({ map: T.monitorScreen([about, work, browser, game]) }), 0, .455, .0245)

  const laptop = group(g, .66, top, -.14, -.38)
  box(laptop, .46, .018, .32, alu, 0, .016, 0, .007)
  box(laptop, .39, .0015, .148, '#0b0b0d', 0, .0253, -.045, .0005); box(laptop, .17, .001, .1, metal('#c2c5ca', .22), 0, .0254, .1, .0004)
  const cap = new THREE.InstancedMesh(new RoundedBoxGeometry(.0235, .003, .0215, 2, .0012), paint('#1a1a1d', { roughness: .6 }), 78), cm = new THREE.Matrix4()
  for (let i = 0; i < 78; i++) cap.setMatrixAt(i, cm.makeTranslation(-.18 + (i % 13) * .03, .0272, -.106 + (i / 13 | 0) * .0245))
  laptop.add(cap)
  for (const s of [-1, 1]) for (let i = 0; i < 40; i++) cyl(laptop, .0008, .0008, .0006, '#4a4c50', s * (.206 + (i % 4) * .004), .0252, -.11 + (i / 4 | 0) * .013)
  const lid = group(laptop, 0, .026, -.16); lid.rotation.x = -.28
  box(lid, .46, .3, .01, alu, 0, .15, 0, .004); box(lid, .45, .29, .001, paint('#050506', { roughness: .12 }), 0, .15, .0055, .0004); cyl(laptop, .006, .006, .4, '#1a1a1d', 0, .026, -.16, 0, 0, Math.PI / 2)
  // shows the photo until a song is picked on it, then what's playing
  const laptopMat = glow({ map: T.laptopScreen }), player = T.nowPlayingScreen()
  plane(lid, .435, .272, laptopMat, 0, .152, .0066)
  listen(state => { laptopMat.map = state ? player.texture : T.laptopScreen; player.draw(state) })

  // 60% keyboard with the orange space bar
  const kb = group(g, -.16, top + .012, .16, .04)
  box(kb, .42, .026, .16, paint('#ebe8e2', { roughness: .4 }), 0, .015, 0, .008); box(kb, .408, .001, .148, glow({ color: '#8f7bff' }), 0, .0285, 0, .0004)
  const keyGeo = keycap(), keys = new THREE.InstancedMesh(keyGeo, paint('#ffffff', {}), 56)
  const m4 = new THREE.Matrix4(), col = new THREE.Color()
  for (let i = 0; i < 56; i++) { const r = (i / 14) | 0, c = i % 14; keys.setMatrixAt(i, m4.makeTranslation(-.187 + c * .0288, .036, -.06 + r * .029)); keys.setColorAt(i, col.set(i === 0 ? '#ee7440' : (c < 2 || c > 11) ? '#a9a3c9' : '#dcd9ee')) }
  kb.add(keys)
  box(kb, .17, .016, .025, paint('#ee7440', {}), 0, .036, .057, .005)
  for (const x of [-.15, .15]) box(kb, .08, .016, .025, paint('#a9a3c9', {}), x, .036, .057, .005)
  const mouse = put(g, soft(.062, .036, .118, .017, { puff: .008, warp: v => { if (v.y > 0) v.y -= Math.max(0, v.z) * .12; v.x *= 1 - .12 * Math.cos(v.z * 26) } }), paint('#131316', { roughness: .38 }), .24, top + .026, .17)
  box(g, .0015, .003, .045, '#000000', .24, top + .0465, .135, .0005, -.1); cyl(g, .008, .008, .006, '#3a3a40', .24, top + .047, .135, 0, 0, Math.PI / 2)

  const phones = headphones(g, .43, top + .012, .26, -.1)

  // PS-style controller
  const pad = group(g, .78, top + .035, .25, -.5)
  const shell = paint('#1a1a1e', { roughness: .55 }), knob = paint('#0d0d0f', { roughness: .8 })
  put(pad, soft(.155, .038, .085, .018, { puff: .006 }), shell)
  for (const s of [-1, 1]) {
    put(pad, soft(.048, .042, .125, .02, { puff: .004, warp: v => { v.y -= Math.max(0, v.z) * .18; v.x *= 1 - Math.max(0, v.z) * 2.5 } }), shell, s * .073, -.004, .038, 0, s * .28)
    cyl(pad, .016, .017, .006, knob, s * .03, .02, .022); cyl(pad, .005, .005, .014, knob, s * .03, .026, .022); cyl(pad, .0125, .011, .005, knob, s * .03, .034, .022)
    box(pad, .036, .012, .014, knob, s * .056, .012, -.044, .005)
  }
  box(pad, .056, .003, .034, paint('#232328', { roughness: .4 }), 0, .0215, -.014, .001); box(pad, .05, .006, .003, glow({ color: '#4d7dff' }), 0, .008, -.0455, .001)
  for (const [x, z] of [[0, -1], [0, 1], [1, 0], [-1, 0]]) box(pad, .0095, .004, .0095, knob, -.06 + x * .0095, .0215, -.01 + z * .0095, .002)
  ;['#58b894', '#e2574a', '#d685b4', '#6a94d8'].forEach((c, i) => { const x = .06 + Math.cos(i * 1.57) * .0125, z = -.01 + Math.sin(i * 1.57) * .0125; cyl(pad, .0052, .0055, .004, knob, x, .022, z); put(pad, new THREE.TorusGeometry(.0026, .0005, 5, 16), paint(c), x, .0242, z, Math.PI / 2) })

  // energy drink, turned so the front of the label faces the room
  const can = group(g, -.86, top, .12, -1.88)
  cyl(can, .034, .034, .172, paint('#ffffff', { map: T.canLabel }), 0, .098, 0)
  cyl(can, .034, .027, .012, alu, 0, .006, 0); cyl(can, .028, .034, .014, alu, 0, .191, 0); box(can, .014, .004, .026, '#9aa1a8', 0, .2, .004, .002)

  const note = notebook(g, -.835, top, .315, .1)

  // router
  box(g, .055, .27, .19, paint('#151518', { roughness: .25 }), -.88, top + .135, -.27, .02); for (let i = 0; i < 4; i++) box(g, .004, .004, .002, glow({ color: i ? '#59e08a' : '#ffb03b' }), -.88, top + .2 - i * .02, -.174, .001)

  microphone(g, top)
  clutter(g, top)
  return { monitor, laptop, controller: pad, notebook: note, headphones: phones }
}

// The leather notebook, traced from a photo: every point below is a pixel position in that photo.
function notebook(p, x, y, z, turn) {
  const g = group(p, x, y, z, turn), w = .17, d = .235
  const at = (px, py) => { // photo pixel -> metres on the cover, undoing the slight perspective
    const v = (py - 455) / 1395, l = 345 - 90 * v, r = 1285 + 60 * v
    return [((px - l) / (r - l) - .5) * w, (v - .5) * d]
  }
  const own = (c, o = {}) => paint(c, o), plain = c => own(c)
  // Three parts come off when it opens: the band with the fish, the flap (hinged on the left) and the cover (hinged on the right).
  // Each is built in place on the closed book; `part` is where new pieces go.
  const hinge = (x, y, z = 0) => { const pivot = group(g, x, y, z); return [pivot, group(pivot, -x, -y, -z)] }
  const [flapHinge, flap] = hinge(-w / 2, .0225), [coverHinge, cover] = hinge(w / 2, .0195), bandZ = at(642, 1238)[1], [bandPivot, band] = hinge(0, 0, bandZ)
  let part = cover
  const sheet = (pts, thick, mat, h, curve) => {
    const v2 = pts.map(q => { const [a, b] = at(...q); return new THREE.Vector2(a, -b) })
    const s = curve ? new THREE.Shape(new THREE.SplineCurve([...v2, v2[0]]).getPoints(90)) : new THREE.Shape(v2)
    return put(part, new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelSize: .0006, bevelThickness: .0006, bevelSegments: 2 }), mat, 0, h, 0, -Math.PI / 2)
  }
  const dots = (pts, geo, mat, h, sy = 1) => {
    const m = new THREE.InstancedMesh(geo, mat, pts.length), M = new THREE.Matrix4()
    pts.forEach((q, n) => { const [a, b] = at(...q); m.setMatrixAt(n, M.makeScale(1, sy, 1).setPosition(a, typeof h === 'function' ? h(q) : h, b)) })
    m.receiveShadow = true; part.add(m)
  }
  const blue = own('#5560a0'), blue2 = own('#4c5693'), silver = metal('#7d7874', .28), pink = plain('#efc3dc')
  const low = .0215, high = .0255 // top of the cover, top of the flap

  // pages, back cover, spine and the fold on the left
  box(g, w - .012, .014, d - .004, own('#cfc7b4', { roughness: 1 }), 0, .01, .001, .002)
  box(g, w, .003, d, blue2, 0, .0025, 0, .001)
  box(g, .005, .02, d, blue2, w / 2, .011, 0, .002); box(g, .005, .023, d - .008, blue, -w / 2, .0125, -.003, .002)
  sheet([[345, 470], [1270, 478], [1290, 500], [1345, 1866], [530, 1860], [450, 1830], [410, 1800], [300, 1790]], .002, blue2, .0185)
  // the flap with its curved edge
  part = flap
  const edge = [[700, 446], [760, 468], [805, 510], [842, 590], [868, 700], [884, 850], [895, 1000], [908, 1200], [922, 1370], [929, 1500], [920, 1590], [895, 1655], [850, 1705], [780, 1750], [690, 1782], [600, 1798]]
  sheet([[262, 1795], [348, 480], [365, 458], [420, 448], [600, 443], ...edge, [480, 1803]], .002, blue, .0225)
  tube(part, edge.map(q => { const [a, b] = at(...q); return [a, high - .0006, b] }), .0005, plain('#aeb4d6'))

  // ostrich leather bumps
  const flapBumps = [[368, 565], [415, 633], [515, 620], [608, 655], [700, 592], [480, 712], [583, 750], [705, 685], [383, 755], [460, 825], [587, 843], [705, 780], [373, 877], [535, 920], [680, 920], [423, 965], [558, 965], [745, 1012], [405, 1045], [487, 1052], [620, 1050], [722, 1100], [843, 1098], [365, 1130], [540, 1142], [550, 1300], [348, 1322], [467, 1307], [395, 1380], [520, 1420], [788, 1282], [815, 1395], [300, 1412], [440, 1455], [358, 1485], [518, 1520], [612, 1550], [420, 1538], [535, 1607], [445, 1600], [357, 1637], [505, 1670], [605, 1660], [295, 1597], [413, 1700], [840, 1497], [757, 1655], [320, 1712]]
  const coverBumps = [[893, 565], [988, 605], [1110, 598], [915, 655], [1047, 687], [1155, 672], [968, 730], [1245, 710], [905, 800], [1020, 815], [1115, 765], [1225, 805], [942, 882], [1098, 885], [1233, 900], [1015, 942], [1177, 975], [910, 1045], [1068, 1025], [1205, 1020], [1055, 1103], [1137, 1110], [1272, 1113], [1015, 1210], [1200, 1200], [935, 1280], [1065, 1305], [1220, 1308], [1010, 1390], [1130, 1380], [1247, 1423], [960, 1480], [1062, 1452], [1193, 1500], [955, 1580], [1033, 1563], [1118, 1530], [1208, 1608], [1300, 1545], [970, 1672], [1098, 1617], [1045, 1718], [1130, 1688], [1225, 1698], [955, 1790], [1105, 1795]]
  const bump = new THREE.SphereGeometry(.0021, 10, 8)
  dots(flapBumps, bump, plain('#3f4880'), high - .0003, .4); part = cover; dots(coverBumps, bump, plain('#384074'), low - .0003, .4)

  // studs down the flap and along the cover
  const stud = new THREE.SphereGeometry(.0046, 16, 10)
  part = flap
  dots([[388, 507], [502, 492], [617, 497], [702, 519], [769, 578], [810, 683], [830, 801], [840, 897], [855, 1025], [863, 1160], [881, 1297], [885, 1436], [880, 1575], [832, 1680], [705, 1738], [555, 1748], [408, 1760], [285, 1760]], stud, silver, high, .5)
  part = cover
  dots([[916, 523], [1080, 509], [527, 1825], [705, 1822], [882, 1810], [1018, 1815], [1180, 1808]], stud, silver, low, .5)

  // eyelets laced with pink cord at the spine
  const ring = (px, py, h, r = .0042) => { const [a, b] = at(px, py); put(part, new THREE.TorusGeometry(r, .0015, 8, 20), silver, a, h, b, Math.PI / 2); cyl(part, r * .8, r * .8, .0006, plain('#20243f'), a, h - .0006, b) }
  for (const [a, b] of [[[1248, 528], [1250, 592]], [[1310, 1712], [1313, 1792]]]) {
    ring(...a, low + .0008); ring(...b, low + .0008)
    const A = at(...a), B = at(...b)
    tube(part, [[A[0], low, A[1]], [(A[0] + B[0]) / 2 + .002, low + .004, (A[1] + B[1]) / 2], [B[0], low, B[1]]], .0013, pink)
  }
  // elastic band right round the book
  const [ex, ez] = at(300, 1245), [fx, fz] = at(1318, 1190)
  const [loopPivot, loop] = hinge(0, .0135, bandZ); band.add(loopPivot)
  tube(loop, [[ex - .004, .001, ez], [ex - .005, .02, ez], [ex + .004, high + .0022, ez], [0, high + .0045, (ez + fz) / 2], [fx - .008, high - .001, fz], [fx + .003, .018, fz], [fx + .003, .001, fz], [0, .001, (ez + fz) / 2], [ex - .004, .001, ez]], .0013, pink, 90)

  // the pink leather fish
  const fish = part = group(band)
  sheet([[588, 1143], [640, 1163], [695, 1215], [748, 1275], [780, 1350], [784, 1430], [776, 1490], [802, 1530], [850, 1550], [884, 1580], [890, 1615], [866, 1650], [830, 1652], [800, 1624], [765, 1622], [745, 1650], [748, 1690], [720, 1716], [680, 1712], [655, 1684], [656, 1650], [690, 1592], [695, 1545], [650, 1490], [606, 1420], [585, 1340], [582, 1240]], .0014, own('#e3ab9c'), high + .0012, true)
  dots([[600, 1168], [637, 1290], [727, 1300], [620, 1352], [752, 1362], [670, 1410], [755, 1417], [735, 1482], [710, 1548]], new THREE.SphereGeometry(.0017, 10, 8), plain('#bd6c62'), high + .0032, .4)
  ring(642, 1238, high + .0036, .0036)

  // inside: the CV on the page, under two loose pages that turn with the cover
  const pageW = w - .016, pageD = d - .008, spine = w / 2 - .006, ruled = own('#cfc7b4', { roughness: 1 }) // no whiter than this, or sunlit paper glows and drowns the print
  ruled.map = T.ruledPage(); ruled.side = THREE.DoubleSide
  put(g, new THREE.PlaneGeometry(pageW, pageD), own('#cfcac0', { map: T.cvPage(), roughness: 1 }), 0, .0173, .001, -Math.PI / 2).castShadow = false
  const N = 22, leaves = [0, 1].map(n => {
    const geo = new THREE.PlaneGeometry(pageW, pageD, N, 1), pos = geo.attributes.position
    const m = put(g, geo, ruled, spine, .0179 - n * .0003, .001)
    // t: 0 lies on the book, 1 has turned over to the right. The spine leads and the free edge follows, so the paper curls.
    const turnTo = t => {
      let x = 0, y = 0, last = 0
      for (let i = 0; i <= N; i++) {
        const s = (i / N) ** 1.6 * pageW, u = Math.min(1, Math.max(0, t * 1.45 - .45 * s / pageW))
        const a = u * u * (3 - 2 * u) * (Math.PI + .04 - n * .015 - .95 * Math.exp(-s / .008))
        x -= Math.cos(a) * (s - last); y += Math.sin(a) * (s - last); last = s
        for (const row of [0, 1]) { const k = row * (N + 1) + N - i; pos.setXYZ(k, x, y, (row ? .5 : -.5) * pageD) }
      }
      pos.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere()
      m.visible = true
    }
    turnTo(0)
    return turnTo
  })

  // k: 0 is shut, 1 is open
  g.userData.open = k => {
    const step = (a, b) => { const t = Math.min(1, Math.max(0, (k - a) / (b - a))); return t * t * (3 - 2 * t) }
    const pull = step(0, .1), off = step(.07, .36)
    bandPivot.position.set(off * .33, pull * .012 + Math.sin(off * Math.PI) * .05 - off * .015, bandZ - off * .03)
    bandPivot.rotation.y = off * -1.35
    band.scale.x = 1 + .16 * pull - .24 * off
    loopPivot.rotation.x = off * Math.PI / 2; fish.position.y = off * -.0135
    flapHinge.rotation.z = step(.27, .56) * (Math.PI + .05)
    coverHinge.rotation.z = -step(.42, .74) * (Math.PI + .05)
    leaves[0](step(.6, .92)); leaves[1](step(.68, 1))
  }
  return g
}

// over-ear headphones lying on the desk, after a photo of the real pair
function headphones(p, x, y, z, turn) {
  const g = group(p, x, y, z, turn), slate = '#454c62', cap = '#292c37'
  const chrome = metal('#8f9298', .28)
  // padded band, with a collar where each chrome arm goes in
  const arc = [], bandR = .013
  for (let n = 0; n <= 14; n++) { const t = Math.PI * (.04 + .92 * n / 14); arc.push([Math.cos(t) * .083, .016 + Math.sin(t) * .012, -.062 - Math.sin(t) * .078]) }
  tube(g, arc, bandR, slate)
  for (const e of [arc[0], arc[14]]) { const c = ball(g, bandR * 1.06, slate, ...e); c.scale.z = 1.25 }
  const lathe = pts => new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(...q)), 40)
  for (const s of [-1, 1]) {
    const cup = group(g, s * .08, 0, .012); cup.rotation.set(.05, 0, s * -.05)
    tube(g, [[s * .083, .017, -.07], [s * .086, .02, -.05], [s * .082, .024, -.026]], .0055, chrome)
    // soft cushion, then the smooth cap sitting on it, a little towards the band
    put(cup, lathe([[0, 0], [.04, 0], [.049, .004], [.053, .012], [.05, .02], [.042, .025], [0, .025]]), paint(slate), 0, 0, 0)
    put(cup, lathe([[.036, .018], [.04, .024], [.041, .033], [.038, .039], [.031, .042], [0, .043]]), paint(cap), s * .002, 0, -.006)
    ball(cup, .0022, chrome, s * -.012, .031, .034)
  }
  return g
}

function chair(p) {
  const g = group(p, -1.15, 0, -1.2, Math.PI - .45), k = paint('#26262b', { roughness: .5, normalMap: normals('leather', .08), normalScale: new THREE.Vector2(.35, .35) }), fab = cloth('#202024', { tile: .03, depth: .8 }), steel = metal('#9da0a6', .22)
  put(g, soft(.54, .09, .52, .04, { puff: .035, wrinkle: .004, warp: v => { v.y -= Math.max(0, v.z - .16) * .25 } }), fab, 0, .485, 0); box(g, .5, .02, .48, '#0f0f11', 0, .432, 0)
  // back shell, curved round you, with diamond cut-outs
  const bend = x => x * x * .75
  const b = group(g, 0, .92, -.27); b.rotation.x = -.14
  put(b, soft(.5, .64, .04, .018, { seg: 34, warp: v => { v.x *= 1 - Math.max(0, v.y) * .28; v.z += bend(v.x) + Math.sin(v.y * 5) * .015 } }), k)
  for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) { const x = (c - 3 + (r % 2) * .5) * .042; if (x < .15) box(b, .017, .026, .006, '#000000', x, -.12 + r * .036, bend(x) - .018 + Math.sin((-.12 + r * .036) * 5) * .015, .004, 0, 0, .5) }
  for (let i = 0; i < 5; i++) tube(b, Array.from({ length: 9 }, (_, n) => { const x = (n - 4) * .053, y = .13 + i * .032; return [x * (1 - y * .28), y, bend(x) - .021 + Math.sin(y * 5) * .015] }), .003, k)
  for (const s of [-1, 1]) {
    put(g, soft(.07, .04, .34, .018, { puff: .008, warp: v => { v.y -= Math.max(0, v.z - .08) * .3 } }), k, s * .3, .72, .02)
    tube(g, [[s * .3, .705, .12], [s * .31, .6, .13], [s * .3, .47, .04], [s * .24, .43, -.02]], .016, k); tube(g, [[s * .3, .705, -.1], [s * .295, .72, -.2], [s * .24, .74, -.27]], .016, k)
    tube(g, [[s * .23, .425, -.12], [s * .24, .425, .15], [s * .25, .41, .23], [s * .25, .33, .265], [s * .25, .08, .245], [s * .25, .022, .2], [s * .25, .016, .1], [s * .25, .016, -.28]], .0135, steel)
    for (const z of [.12, -.25]) box(g, .034, .012, .05, '#0f0f11', s * .25, .007, z, .004)
  }
  tube(g, [[-.25, .016, -.28], [-.235, .016, -.305], [0, .016, -.31], [.235, .016, -.305], [.25, .016, -.28]], .0135, steel)
}

function bits(p) {
  // red plastic stool
  const s = group(p, -.32, 0, -2.08, .12), red = paint('#cf1f1f', { roughness: .32 }), red2 = paint('#a81717', { roughness: .4 })
  put(s, soft(.31, .045, .31, .02, { puff: .006 }), red, 0, .45, 0); box(s, .29, .05, .29, red2, 0, .418, 0, .01)
  for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) if ((i + j) % 2) cyl(s, .005, .005, .003, red2, (i - 4) * .026, .477, (j - 4) * .026)
  for (const x of [-1, 1]) for (const z of [-1, 1]) { box(s, .05, .43, .012, red, x * .142, .21, z * .158, .005, z * -.07, 0, x * .06); box(s, .012, .43, .05, red, x * .16, .21, z * .14, .005, z * -.07, 0, x * .06) }
  for (const z of [-1, 1]) { box(s, .27, .04, .012, red2, 0, .2, z * .163, .005); box(s, .012, .04, .27, red2, z * .163, .2, 0, .005) }
  // lattice waste basket with a bag folded over the rim
  const b = group(p, -2.45, 0, -2.05), holes = T.lattice(), pl = paint('#ddcfae', { roughness: .5, alphaMap: holes, alphaTest: .5, side: THREE.DoubleSide }), solid = paint('#e4d7b8', { roughness: .45 })
  put(b, new THREE.CylinderGeometry(.18, .14, .33, 60, 1, true), pl, 0, .17, 0); cyl(b, .14, .135, .02, solid, 0, .012, 0)
  for (const [r, y] of [[.182, .336], [.176, .3], [.143, .025]]) put(b, new THREE.TorusGeometry(r, .008, 8, 48), solid, 0, y, 0, Math.PI / 2)
  const bag = new THREE.CylinderGeometry(.186, .172, .12, 90, 8, true), q = bag.attributes.position
  for (let i = 0; i < q.count; i++) { const a = Math.atan2(q.getZ(i), q.getX(i)), t = q.getY(i) / .12 + .5, k = 1 + .025 * Math.sin(a * 17 + t * 4) + .02 * Math.sin(a * 31 - t * 7); q.setXYZ(i, q.getX(i) * k, q.getY(i) + (t > .9 ? .006 * Math.sin(a * 7) : 0), q.getZ(i) * k) }
  bag.computeVertexNormals(); put(b, bag, paint('#b8925c', { roughness: .25, transparent: true, opacity: .75, side: THREE.DoubleSide }), 0, .335, 0)
  for (const [x, y, z, r] of [[.04, .24, .03, .06], [-.06, .23, .02, .055], [.01, .25, -.07, .058]]) put(b, new THREE.IcosahedronGeometry(r, 1), paint('#efece6', { roughness: 1, flatShading: true }), x, y, z, x * 40, y * 9, 0)

  // tan nubuck boots by the couch
  const nubuck = cloth('#c08a3a', { bumps: 'plush', tile: .2, depth: .35, lo: .7, sheen: .7 }), collar = paint('#4a2f22', { roughness: .6, normalMap: normals('leather', .05) }), gum = paint('#6b4526', { roughness: .8 }), lace = cloth('#e0b84f', { tile: .01 })
  for (const [x, z, r, tip] of [[1.45, 1.62, -1.9, 0], [1.5, 1.88, -1.6, 0]]) {
    const g = group(p, x, 0, z, r); g.rotation.z = tip
    const foot = v => { const t = (v.z + .15) / .3; v.x *= .78 + .3 * Math.sin(Math.min(1, t) * 2.3); return v }
    put(g, soft(.116, .03, .3, .014, { warp: v => { foot(v); v.x *= Math.sqrt(1.02 - Math.abs(v.z / .15) ** 5) } }), gum, 0, .02, 0); box(g, .09, .02, .09, gum, 0, .012, -.105, .006)
    put(g, soft(.116, .1, .292, .046, { puff: .01, warp: v => { foot(v); if (v.z > 0) v.y -= v.z * .12 } }), nubuck, 0, .08, 0)
    put(g, soft(.1, .19, .13, .04, { puff: .01, wrinkle: .006, warp: v => { v.z += v.y * -.08 } }), nubuck, 0, .165, -.075)
    put(g, soft(.112, .045, .145, .02, { puff: .012 }), collar, 0, .262, -.082); put(g, soft(.06, .13, .022, .01, { puff: .008 }), nubuck, 0, .235, .0, -.35)
    box(g, .07, .012, .085, '#1a120d', 0, .284, -.085, .005)
    for (let i = 0; i < 5; i++) { const y = .128 + i * .03, zz = .052 - i * .021; for (const q of [-1, 1]) { box(g, .056, .006, .007, lace, 0, y, zz + .012, .003, 0, 0, q * .35); cyl(g, .005, .005, .004, '#3a2618', q * .031, y, zz + .004, 1.1) } }
    for (const q of [-1, 1]) { tube(g, [[0, .25, -.01], [q * .025, .268, .012], [q * .045, .24, .018], [q * .01, .246, 0]], .0028, lace); tube(g, [[0, .25, -.01], [q * .03, .2, .03], [q * .055, .12, .04]], .0028, lace) }
  }
  // green slides by the bed
  const eva = paint('#5c7448', { roughness: .75 }), eva2 = paint('#50673e', { roughness: .8 })
  for (const [x, z, r] of [[1.62, -.92, .15], [1.38, -.9, -.12]]) {
    const g = group(p, x, .012, z, r)
    put(g, soft(.115, .04, .29, .018, { seg: 30, warp: v => { const t = v.z / .29; v.x *= .92 + .16 * Math.sin(t * 2.6); if (v.y > 0) v.y -= .012 * Math.max(0, 1 - (v.x / .045) ** 2) * (1 - (t * 1.8) ** 2) } }), eva, 0, .022, 0)
    const strap = new THREE.PlaneGeometry(1, .13, 30, 10), a = strap.attributes.position
    for (let i = 0; i < a.count; i++) { const t = (a.getX(i) + .5) * Math.PI, w = a.getY(i); a.setXYZ(i, -Math.cos(t) * .064, .03 + Math.pow(Math.sin(t), .7) * (.052 + w * -.12), .055 + w * (1 - .2 * Math.sin(t))) }
    strap.computeVertexNormals(); put(g, strap, Object.assign(eva2, { side: THREE.DoubleSide }))
    const inner = put(g, strap.clone(), eva2); inner.scale.set(.93, .94, .98)
  }
}

function posters(p) {
  const out = {}
  for (const { image, wall, along, up, height, tilt = 0 } of posterList) {
    const map = T.posterImages[image]
    if (!map) { console.warn('No picture called', image, 'in posters/'); continue }
    const h = height, w = h * map.image.width / map.image.height
    const g = wall === 'door' ? group(p, W, up, along, FACE_LEFT) : group(p, along, up, -D)
    g.rotation.order = 'YXZ'; g.rotation.z = tilt
    const edge = wood('#1f1513', { tile: .3 })
    box(g, w + .01, h + .01, .012, edge, 0, 0, .008, .002)
    for (const q of [-1, 1]) { box(g, .022, h + .05, .03, edge, q * (w / 2 + .012), 0, .016, .005); box(g, w + .05, .022, .03, edge, 0, q * (h / 2 + .012), .016, .005) }
    plane(g, w, h, paint('#ffffff', { map, roughness: .35 }), 0, 0, .0165)
    g.userData.wall = wall
    out['poster-' + image] = g
  }
  return out
}

// three double cones on thin rods, dark outside and white inside
function ceilingLamp(p) {
  const g = group(p, .2, H + .1, .1), k = paint('#1b1c20', { roughness: .4, metalness: .5 }), white = paint('#f5efe2', { roughness: .6, side: THREE.BackSide }), steel = metal('#c4c7cc', .2), bulbs = []
  cyl(g, .085, .085, .16, k, 0, 0, 0); cyl(g, .045, .045, .05, k, 0, -.52, 0)
  const cone = [[.1, .25], [.085, .2], [.055, .12], [.03, .05], [.026, .02], [.03, -.02], [.06, -.09], [.1, -.15], [.135, -.21], [.142, -.235]]
  for (let i = 0; i < 3; i++) {
    const t = i * 2.094 + .5, cx = Math.cos(t), cz = Math.sin(t)
    tube(g, [[cx * .05, -.05, cz * .05], [cx * .045, -.28, cz * .045], [cx * .035, -.5, cz * .035]], .006, k); tube(g, [[cx * .03, -.52, cz * .03], [cx * .15, -.52, cz * .15], [cx * .27, -.52, cz * .27]], .006, k)
    const s = group(g, cx * .3, -.53, cz * .3); s.rotation.set(cz * -.45, 0, cx * .45)
    const m = put(s, lathe(cone, 48), Object.assign(k.clone(), { side: THREE.DoubleSide })), n = put(s, lathe(cone.slice(4).map(([a, b]) => [a - .002, b]), 48), white)
    m.castShadow = n.castShadow = false; ball(s, .014, steel, cx * -.03, 0, cz * -.03)
    cyl(s, .02, .02, .05, steel, 0, -.06, 0)
    bulbs.push(put(s, new THREE.SphereGeometry(.05, 24, 16), glow({ color: '#ffe9b8' }), 0, -.15, 0))
    bulbs[i].castShadow = false
  }
  return { g, bulbs }
}

function ledStrip(p) {
  const g = group(p), mat = glow({ color: '#ff3b45' })
  const halo = new THREE.MeshBasicMaterial({ color: '#ff3b45', map: T.fadeDown(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
  for (const m of [box(g, .012, .012, D * 2 - .2, mat, W - .06, H - .18, 0, .004), box(g, W * 2 - .2, .012, .012, mat, 0, H - .18, -D + .06, .004)]) m.castShadow = false
  for (const m of [plane(p, D * 2, .9, halo, W - .004, H - .62, 0, 0, FACE_LEFT), plane(p, W * 2, .9, halo, 0, H - .62, -D + .004)]) m.receiveShadow = false
  return { g, mat, halo }
}

function rug(p) {
  const g = group(p, .45, 0, .75), w = 3.7, d = 2.7
  const lie = (x, z) => .013 + .0035 * (Math.sin(x * 3.1 + z * 1.7) + Math.sin(z * 4.3 - x * 1.2)) * Math.min(1, (w / 2 - Math.abs(x)) * 4) // never perfectly flat
  const geo = new THREE.PlaneGeometry(w, d, 120, 90), a = geo.attributes.position
  for (let i = 0; i < a.count; i++) a.setZ(i, lie(a.getX(i), -a.getY(i)))
  geo.computeVertexNormals()
  const pile = normals('boucle', 1).clone(); pile.repeat.set(26, 19)
  put(g, geo, new THREE.MeshPhysicalMaterial({ map: T.rug(), roughness: 1, normalMap: pile, normalScale: new THREE.Vector2(.55, .55), sheen: .35, sheenRoughness: .6, sheenColor: new THREE.Color('#c9a99a') }), 0, 0, 0, -Math.PI / 2).castShadow = false
  // bound long edges and knotted fringe on the short ones
  const edge = cloth('#26304a', { tile: .03 })
  for (const s of [-1, 1]) put(g, new THREE.CapsuleGeometry(.009, w - .02, 4, 8), edge, 0, .009, s * d / 2, 0, 0, Math.PI / 2)
  const per = 230, strands = new THREE.InstancedMesh(new THREE.CylinderGeometry(.0028, .0016, .085, 5).rotateZ(Math.PI / 2), paint('#e0d2b4', { roughness: 1 }), per * 2)
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), r = rng(3)
  for (let i = 0; i < per * 2; i++) { const s = i < per ? -1 : 1, z = ((i % per + .5) / per - .5) * d; strands.setMatrixAt(i, m.compose(new THREE.Vector3(s * (w / 2 + .036), .005, z), q.setFromEuler(e.set(0, (r() - .5) * .7 + (s < 0 ? Math.PI : 0), 0)), new THREE.Vector3(.8 + r() * .4, 1, 1))) }
  strands.receiveShadow = true; g.add(strands)
}

// The microphone from the photo: foam cover, black body in a shock mount, on a sprung scissor arm.
function microphone(g, top) {
  const black = paint('#17171a', { roughness: .42, metalness: .35 }), rubber = paint('#0e0e10', { roughness: .9 }), steel = metal('#a9acb2', .25), cable = paint('#0c0c0e', { roughness: .6 })
  const V = (...a) => new THREE.Vector3(...a), up = V(0, 1, 0)
  const base = V(.93, top + .1, .4), elbow = V(1.02, top + .5, .3), wrist = V(.735, top + .245, .42)
  // clamp on the desk edge
  box(g, .06, .022, .075, black, .93, top + .012, .415, .006); box(g, .06, .11, .016, black, .93, top - .035, .468, .004); box(g, .06, .016, .06, black, .93, top - .088, .43, .004)
  cyl(g, .006, .006, .07, steel, .93, top - .09, .42); cyl(g, .02, .02, .008, black, .93, top - .056, .42); cyl(g, .016, .016, .012, rubber, .93, top - .126, .42)
  cyl(g, .013, .016, .07, black, .93, top + .055, .4); cyl(g, .018, .018, .014, steel, .93, top + .03, .4)
  const arm = (a, b) => {
    const L = a.distanceTo(b), q = group(g, ...a.toArray()); q.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize())
    for (const s of [-1, 1]) {
      box(q, .008, L, .011, black, s * .015, L / 2, 0, .002)
      put(q, new THREE.TubeGeometry(new Coil(.0052, L * .4, 26), 420, .0011, 5), steel, s * .015, L * .12, .015)
      cyl(q, .0012, .0012, L * .22, steel, s * .015, L * .63, .015); cyl(q, .003, .003, .014, steel, s * .015, L * .115, .011, Math.PI / 2); cyl(q, .003, .003, .014, steel, s * .015, L * .74, .011, Math.PI / 2)
    }
    for (const y of [.012, L - .012]) box(q, .05, .03, .02, black, 0, y, 0, .006)
  }
  arm(base, elbow); arm(elbow, wrist)
  for (const [q, r] of [[base, .017], [elbow, .02], [wrist, .017]]) { cyl(g, r, r, .034, black, q.x, q.y, q.z, Math.PI / 2); cyl(g, r * .55, r * .55, .044, steel, q.x, q.y, q.z, Math.PI / 2); box(g, .034, .009, .01, black, q.x, q.y, q.z + .025, .004, 0, 0, .5) }

  const m = group(g, .675, top + .33, .42); m.rotation.set(0, .22, Math.PI / 2 - .1) // +y is the end you talk into
  put(m, lathe([[0, -.125], [.012, -.125], [.0135, -.118], [.02, -.112], [.0235, -.1], [.0235, -.03], [.0245, -.028], [.0245, .024], [.0235, .026], [.0235, .05], [0, .05]]), black)
  for (const y of [-.03, .025]) put(m, new THREE.TorusGeometry(.0243, .0009, 6, 48), steel, 0, y, 0, Math.PI / 2)
  plane(m, .05, .0125, paint('#ffffff', { map: T.label('yanmai'), transparent: true, roughness: .4 }), 0, -.003, .0251, 0, 0, -Math.PI / 2)
  cyl(m, .0022, .0022, .003, glow({ color: '#ff3b30' }), .012, .018, .0215, Math.PI / 2)
  // foam windscreen: slightly lumpy, open-celled
  const prof = []; for (let i = 0; i <= 8; i++) prof.push([.027 + .0155 * Math.sin(i / 8 * Math.PI / 2), .028 + .02 * (1 - Math.cos(i / 8 * Math.PI / 2))]); for (let i = 0; i <= 18; i++) { const t = i / 18 * Math.PI / 2; prof.push([.0435 * Math.pow(Math.cos(t), .75), .092 + .044 * Math.sin(t)]) }
  const foam = lathe(prof, 72), f = foam.attributes.position
  for (let i = 0; i < f.count; i++) { const x = f.getX(i), y = f.getY(i), z = f.getZ(i), k = 1 + .012 * Math.sin(x * 160 + y * 90) * Math.sin(z * 140 - y * 70); f.setXYZ(i, x * k, y, z * k) }
  foam.computeVertexNormals()
  for (let i = 0, q = foam.attributes.uv; i < q.count; i++) q.setXY(i, q.getX(i) * .27, q.getY(i) * .16)
  put(m, foam, cloth('#1a1a1d', { bumps: 'foam', tile: .06, depth: 1.1, lo: .25, sheen: .25 }))
  // shock mount: outer cage and inner ring, held together by elastic cord
  for (const y of [-.095, -.045]) { put(m, new THREE.TorusGeometry(.045, .0042, 10, 48), black, 0, y, 0, Math.PI / 2) }
  for (const y of [-.08, -.06]) put(m, new THREE.TorusGeometry(.0275, .0036, 10, 40), black, 0, y, 0, Math.PI / 2)
  for (let i = 0; i < 4; i++) { const t = i * Math.PI / 2 + .78; box(m, .008, .056, .008, black, Math.cos(t) * .046, -.07, Math.sin(t) * .046, .003, 0, -t); box(m, .01, .03, .006, black, Math.cos(t) * .028, -.07, Math.sin(t) * .028, .002, 0, -t) }
  for (const [o, n] of [[-.095, -.08], [-.045, -.06]]) { const pts = []; for (let i = 0; i < 16; i++) { const t = i / 16 * 2 * Math.PI, out = i % 2; pts.push(V(Math.cos(t) * (out ? .044 : .029), out ? o : n, Math.sin(t) * (out ? .044 : .029))) } put(m, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, 'catmullrom', .05), 200, .0014, 6, true), rubber) }
  m.updateMatrix()
  const tail = V(0, -.125, 0).applyMatrix4(m.matrix), foot = V(-.048, -.07, 0).applyMatrix4(m.matrix), grip = V(0, 0, 0).lerpVectors(foot, wrist, .5)
  const stem = cyl(g, .009, .011, foot.distanceTo(wrist), black, ...grip.toArray()); stem.quaternion.setFromUnitVectors(up, foot.clone().sub(wrist).normalize())
  const plug = cyl(g, .0085, .0095, .045, steel, ...V(0, -.146, 0).applyMatrix4(m.matrix).toArray()); plug.quaternion.copy(m.quaternion)
  // the cable, tied along the arm and off to the back of the desk
  const along = (a, b, t, o = .022) => { const q = a.clone().lerp(b, t); return [q.x, q.y - .012, q.z - o] }
  tube(g, [tail.toArray(), [tail.x + .06, tail.y - .012, tail.z], [tail.x + .1, tail.y - .07, tail.z - .02], along(wrist, elbow, .3), along(wrist, elbow, .7), [elbow.x + .035, elbow.y + .01, elbow.z - .03], along(elbow, base, .35), along(elbow, base, .75), [.965, top + .06, .33], [.93, top + .006, .22], [.95, top + .005, 0], [.9, top + .005, -.25], [.93, top - .06, -.47]], .0032, cable, 200)
  for (const [a, b, t] of [[wrist, elbow, .3], [wrist, elbow, .7], [elbow, base, .35], [elbow, base, .75]]) { const q = a.clone().lerp(b, t); put(g, new THREE.TorusGeometry(.021, .002, 6, 20), rubber, q.x, q.y - .003, q.z - .006, Math.PI / 2 - .3) }
}

// the small stuff that makes a desk look used
function clutter(g, top) {
  const white = paint('#eceae5', { roughness: .45 }), black = paint('#101013', { roughness: .5 })
  tube(g, [[-.35, top + .02, .1], [-.42, top + .006, .02], [-.6, top + .006, .06], [-.72, top + .012, -.02], [-.66, top + .008, -.12], [-.56, top + .016, -.04], [-.68, top + .012, .05], [-.76, top + .008, -.08], [-.7, top + .006, -.3], [-.72, top - .05, -.47]], .0026, white, 160)
  tube(g, [[.5, top + .012, -.22], [.42, top + .006, -.3], [.3, top + .006, -.36], [.32, top - .06, -.47]], .0028, white, 60)
  tube(g, [[.78, top + .03, .2], [.8, top + .006, .1], [.87, top + .006, .06], [.84, top + .012, .16], [.9, top + .006, .2], [.92, top + .006, -.1], [.86, top - .05, -.47]], .0028, black, 120)
  // papers and a coaster
  for (const [x, z, r, c] of [[-.8, -.05, .3, '#f4f1ea'], [-.79, -.04, -.12, '#e9e4d8'], [.45, .02, .5, '#f1eee6']]) box(g, .1, .0012, .14, paint(c, { roughness: 1 }), x, top + .0015 + Math.abs(r) * .004, z, .0005, 0, r)
  cyl(g, .045, .045, .005, wood('#8a6238'), -.7, top + .003, .22)
}

// a keycap: narrower on top, with a slight dish
function keycap() {
  const k = new RoundedBoxGeometry(.0262, .015, .0262, 2, .003), q = k.attributes.position
  for (let i = 0; i < q.count; i++) if (q.getY(i) > 0) { q.setX(i, q.getX(i) * .78); q.setZ(i, q.getZ(i) * .8) }
  k.computeVertexNormals()
  return k
}

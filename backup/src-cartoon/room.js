import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import * as T from './textures.js'
import { projects, phoneApps, browser, game, about, posters as posterList } from './config.js'
import { listen } from './music.js'

// Metres. Back (window) wall at z = -D, right (headboard) wall at x = W.
export const W = 3, D = 2.7, H = 3
const FACE_LEFT = -Math.PI / 2 // turns something built facing +z so it backs onto the right wall

const ramp = new THREE.DataTexture(new Uint8Array([120, 185, 235, 255]), 4, 1, THREE.RedFormat)
ramp.needsUpdate = true
const mats = new Map()
function toon(color, extra) {
  if (extra) return new THREE.MeshToonMaterial({ color, gradientMap: ramp, ...extra })
  if (!mats.has(color)) mats.set(color, new THREE.MeshToonMaterial({ color, gradientMap: ramp }))
  return mats.get(color)
}
const noOutline = m => { m.userData.outlineParameters = { visible: false }; return m }
const flat = o => noOutline(new THREE.MeshLambertMaterial(o))
const glow = o => noOutline(new THREE.MeshBasicMaterial({ toneMapped: false, ...o }))

function put(parent, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat)
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz)
  m.castShadow = m.receiveShadow = true
  parent.add(m)
  return m
}
const asMat = c => (c.isMaterial ? c : toon(c))
const box = (p, w, h, d, c, x, y, z, r = .02, ...rot) =>
  put(p, new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), asMat(c), x, y, z, ...rot)
const cyl = (p, a, b, h, c, x, y, z, ...rot) => put(p, new THREE.CylinderGeometry(a, b, h, 24), asMat(c), x, y, z, ...rot)
const ball = (p, r, c, x, y, z) => put(p, new THREE.SphereGeometry(r, 20, 14), asMat(c), x, y, z)
const plane = (p, w, h, mat, x, y, z, ...rot) => { const m = put(p, new THREE.PlaneGeometry(w, h), mat, x, y, z, ...rot); m.castShadow = false; return m }
const tube = (p, pts, r, c) => put(p, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(a => new THREE.Vector3(...a))), 40, r, 8), asMat(c))
const group = (p, x = 0, y = 0, z = 0, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g); return g }

export function buildRoom(scene) {
  const room = group(scene)
  const items = {}

  shell(room)
  windowWall(room)
  bed(room)
  items.phone = phone(room)
  nightstand(room)
  couch(room)
  door(room)
  Object.assign(items, desk(room))
  chair(room)
  bits(room)
  Object.assign(items, posters(room))
  const lamp = ceilingLamp(room)
  items.lamp = lamp.g
  const led = ledStrip(room)
  items.leds = led.g
  return { items, lamp, led }
}

function shell(p) {
  const wall = flat({ color: '#f8f8f6' }), trim = toon('#fbfaf7'), cut = flat({ color: '#6b3b3a' })
  const f = T.floor(); f.wrapS = f.wrapT = THREE.RepeatWrapping; f.repeat.set(1.1, 1)
  plane(p, W * 2, D * 2, flat({ map: f }), 0, 0, 0, -Math.PI / 2)
  box(p, W * 2 + .24, .2, D * 2 + .24, cut, .06, -.105, -.06, .03)
  box(p, W * 2 + .16, H, .16, wall, .08, H / 2, -D - .08, .005)
  box(p, .16, H, D * 2, wall, W + .08, H / 2, 0, .005)
  box(p, W * 2 + .16, .05, .17, cut, .08, H + .025, -D - .08, .01)
  box(p, .17, .05, D * 2, cut, W + .08, H + .025, 0, .01)
  for (const [y, h, t] of [[H - .06, .1, .1], [H - .15, .06, .05], [.06, .12, .03]]) {
    box(p, W * 2, h, t, trim, 0, y, -D + t / 2, .015)
    box(p, t, h, D * 2, trim, W - t / 2, y, 0, .015)
  }
  const r = noOutline(toon('#ffffff', { map: T.rug() }))
  plane(p, 3.7, 2.7, r, .45, .012, .75, -Math.PI / 2)
}

function windowWall(p) {
  const g = group(p, 1.45, 1.62, -D)
  const cream = '#e9dcc0'
  box(g, 1.5, 1.2, .08, cream, 0, 0, .03)
  for (const s of [-1, 1]) {
    box(g, .64, 1.02, .05, '#75644f', s * .35, 0, .055)
    for (let i = 0; i < 12; i++) box(g, .56, .055, .025, '#92806a', s * .35, -.43 + i * .078, .085, .01, .35)
    box(g, .05, 1.1, .06, cream, s * .69, 0, .1); box(g, .05, 1.1, .06, cream, s * .045, 0, .1)
    for (const y of [-.52, .52]) box(g, .68, .06, .06, cream, s * .35, y, .1)
  }
  box(g, .03, .14, .05, '#c9b48a', 0, 0, .15)
  box(g, 1.6, .06, .18, cream, 0, -.63, .08)
  box(p, 2.35, .26, .26, '#3a2226', 1.2, 2.5, -D + .13)
  // curtain: a pleated sheet
  const geo = new THREE.PlaneGeometry(.5, 1.75, 60, 12), a = geo.attributes.position
  for (let i = 0; i < a.count; i++) { const x = a.getX(i), t = .5 - a.getY(i) / 1.75; a.setZ(i, Math.sin(x * 62) * .035); a.setX(i, x * (.85 + t * .25)) }
  geo.computeVertexNormals()
  put(p, geo, toon('#d8ccb4', { side: THREE.DoubleSide }), .42, 1.52, -D + .14)

  // air conditioner
  const ac = group(p, -.95, 2.3, -D + .13)
  box(ac, 1.05, .32, .25, '#f7f3ea', 0, 0, 0, .06)
  box(ac, .92, .05, .06, '#b9b4aa', 0, -.12, .105, .015, .4)
  box(ac, .07, .03, .01, '#2d5ea8', -.42, .05, .127, .004)
  box(ac, .05, .012, .01, '#7bc49a', .42, -.05, .127, .004)

  // skates on a hook
  const sk = group(p, -2.56, 1.95, -D + .06)
  box(sk, .05, .14, .05, '#3a2226', 0, 0, 0)
  for (const s of [-1, 1]) {
    tube(sk, [[0, 0, .04], [s * .06, -.12, .06], [s * .12, -.24, .08]], .008, '#f3e3c3')
    const b = group(sk, s * .14, -.42, .1); b.rotation.z = s * -.18
    box(b, .15, .3, .14, '#24242b', 0, .06, 0, .05)
    box(b, .27, .13, .14, '#24242b', s * .06, -.09, 0, .055)
    for (let i = 0; i < 4; i++) box(b, .09, .012, .012, '#f3e3c3', s * .02, .14 - i * .055, .073, .004)
    box(b, .26, .03, .05, '#8c1f2e', s * .06, -.165, 0, .01)
    box(b, .3, .035, .014, '#cfd6da', s * .06, -.2, 0, .006)
    tube(b, [[s * .05, .18, .07], [s * .1, -.1, .1], [s * .06, -.42, .06], [s * .09, -.6, .05]], .006, '#24242b')
  }
}

function bed(p) {
  const g = group(p, W - .02, 0, -1.98, FACE_LEFT)
  const dark = '#33211f'
  box(g, 1.42, 1.25, .07, dark, 0, .64, .06)
  box(g, 1.32, 1.14, .05, '#d5c2a3', 0, .65, .085)
  const strip = (w, h, x, y) => box(g, w, h, .025, '#5b3a2a', x, y, .115, .01)
  strip(.05, 1.12, -.4, .66); strip(.75, .05, 0, .98); strip(.05, .35, .36, .82)
  box(g, 1.34, .28, 2.05, dark, 0, .2, 1.12)
  box(g, 1.32, .24, 2.03, '#efe3cd', 0, .43, 1.12, .08)
  box(g, .56, .15, .36, '#f3ecdf', -.32, .62, .32, .07, .3)
  box(g, .6, .16, .36, '#ee7440', .32, .63, .32, .07, .3)
  box(g, 1.36, .07, .28, '#8fbcb0', 0, .575, .56, .035)

  // blanket: a sheet that lies flat, then folds down over the sides and foot
  const hw = .68, top = .585, len = 1.95, zEnd = 1.5
  const geo = new THREE.PlaneGeometry(1.36 + .72, len, 56, 60), a = geo.attributes.position
  for (let i = 0; i < a.count; i++) {
    const u = a.getX(i), v = len / 2 - a.getY(i)
    const ox = Math.max(0, Math.abs(u) - hw), oz = Math.max(0, v - zEnd), o = Math.max(ox, oz)
    const wr = .012 * Math.sin(u * 9 + v * 5) + .009 * Math.sin(v * 17 - u * 6)
    const flare = o * .14 + (o > 0 ? .016 * Math.sin((ox > oz ? v : u) * 24) * Math.min(1, o * 6) : 0)
    const x = Math.sign(u) * (Math.min(Math.abs(u), hw) + (ox ? flare : 0))
    a.setXYZ(i, x, Math.max(.05, top + wr + .025 - o * 1.25), .65 + Math.min(v, zEnd) + (oz ? flare : 0))
  }
  geo.computeVertexNormals()
  put(g, geo, noOutline(toon('#ffffff', { map: T.blanket(), side: THREE.DoubleSide })))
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
  put(g, new THREE.ExtrudeGeometry(rounded(w - .006, h - .006, .031), { depth: .015, bevelEnabled: true, bevelSize: .003, bevelThickness: .003, bevelSegments: 4, curveSegments: 16 }), toon(titanium), 0, -.0075, 0, -Math.PI / 2)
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
  const g = group(p, 2.7, 0, -1.0)
  for (const x of [-.18, .18]) for (const z of [-.13, .13]) cyl(g, .014, .014, .5, '#f3ecdf', x, .25, z)
  box(g, .46, .035, .34, '#cfe0dc', 0, .51, 0)
  alarmClock(g, .1, .528, 0)
  box(g, .2, .08, .11, '#a93a72', -.08, .57, .02, .015, 0, .4)
  box(g, .07, .05, .05, '#ffffff', -.08, .625, .02, .02, .4)
}

// twin-bell alarm clock showing the visitor's real time
function alarmClock(p, x, y, z) {
  const g = group(p, x, y, z, -.85), body = '#2f3440', brass = '#d9b45b'
  const R = .08, cy = .105
  for (const s of [-1, 1]) {
    cyl(g, .008, .006, .05, brass, s * .045, .022, 0, 0, 0, s * .35)
    const bell = put(g, new THREE.SphereGeometry(.036, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), toon(brass), s * .048, cy + .078, 0, 0, 0, s * -.5)
    bell.scale.y = .8
  }
  cyl(g, R, R, .055, body, 0, cy, 0, Math.PI / 2)
  cyl(g, R * .86, R * .86, .004, noOutline(toon('#fbf7ec', {})), 0, cy, .028, Math.PI / 2)
  cyl(g, .004, .004, .035, brass, 0, cy + .09, 0); ball(g, .011, brass, 0, cy + .108, 0)
  const ink = noOutline(toon('#22252e', {}))
  for (let n = 0; n < 12; n++) { const t = n * Math.PI / 6; box(g, .005, n % 3 ? .008 : .015, .002, ink, Math.sin(t) * .057, cy + Math.cos(t) * .057, .031, .0008, 0, 0, -t) }
  const hand = (len, w, c, h) => { const a = group(g, 0, cy, h); box(a, w, len, .002, noOutline(toon(c, {})), 0, len / 2 - .004, 0, .0008); return a }
  const hour = hand(.034, .008, '#22252e', .033), minute = hand(.051, .005, '#22252e', .0345)
  ball(g, .005, '#8c1f2e', 0, cy, .035)
  const tick = () => { const d = new Date(), m = d.getMinutes(); minute.rotation.z = -m * Math.PI / 30; hour.rotation.z = -(d.getHours() % 12 + m / 60) * Math.PI / 6 }
  tick(); setInterval(tick, 5000)
}

function couch(p) {
  const g = group(p, W - .06, 0, .33, FACE_LEFT)
  g.scale.set(1.07, 1, 1.16) // wide and deep
  const c = '#5f7f69', c2 = '#7a9a80', leg = '#4a2b20'
  for (const x of [-.8, .8]) for (const z of [.16, .82]) cyl(g, .035, .022, .14, leg, x, .07, z)
  box(g, 1.86, .24, .88, c, 0, .25, .5, .08)
  box(g, 1.8, .62, .26, c, 0, .6, .2, .11, -.1)
  for (const s of [-1, 1]) {
    box(g, .24, .46, .92, c, s * .87, .4, .5, .11)
    box(g, .72, .2, .66, c2, s * .375, .44, .58, .08)
    box(g, .7, .46, .22, c2, s * .375, .72, .34, .1, -.2)
  }
  box(g, .4, .4, .14, '#e8bd5d', -.53, .7, .55, .07, -.3, .25, .12)
  box(g, .36, .36, .13, '#8c1f2e', .5, .68, .55, .065, -.3, -.3, -.15)
  // knitted throw over the arm
  const th = '#f1e4cc'
  box(g, .29, .035, .5, th, .87, .645, .55, .015); box(g, .03, .36, .5, th, 1.005, .47, .55, .014); box(g, .03, .16, .5, th, .738, .57, .55, .014)
  for (const z of [.38, .5, .62, .74]) { box(g, .295, .037, .03, '#8c1f2e', .87, .646, z, .012); box(g, .033, .36, .03, '#8c1f2e', 1.005, .47, z, .012) }
}

function door(p) {
  const g = group(p, W, 0, 2.02, FACE_LEFT)
  const wood = '#5a2f23', w2 = '#6f3d2c'
  box(g, 1.12, .12, .34, '#a39a94', 0, .06, .17)
  box(g, 1.06, 2.2, .08, wood, 0, 1.22, .03)
  const glass = toon('#8fb0b5', { emissive: '#1d3036' })
  for (let r = 0; r < 4; r++) for (const s of [-1, 1]) box(g, .34, .42, .03, glass, s * .21, .5 + r * .49, .075, .01)
  for (let r = 0; r < 5; r++) box(g, .84, .06, .05, w2, 0, .255 + r * .49, .085)
  for (const x of [-.42, 0, .42]) box(g, x ? .09 : .06, 2.06, .05, w2, x, 1.23, .087)
  cyl(g, .016, .016, .2, '#d9b45b', -.42, 1.08, .15)
  for (const y of [.99, 1.17]) cyl(g, .012, .012, .06, '#d9b45b', -.42, y, .125, Math.PI / 2)
}

function desk(p) {
  const g = group(p, -.95, 0, -2.2)
  const metal = '#26262d', top = .76
  box(g, 2, .05, .9, '#efe6d3', 0, top - .025, 0); box(g, 2.02, .06, .03, metal, 0, top - .05, .45)
  for (const x of [-.95, .95]) { for (const z of [-.4, .4]) box(g, .05, .72, .05, metal, x, .36, z, .01); box(g, .04, .04, .8, metal, x, .15, 0, .01) }
  box(g, 1.85, .4, .03, '#d5c79f', 0, .5, -.4)
  box(g, 1.4, .012, .56, '#2c2c34', .02, top + .006, .13, .005)

  const monitor = group(g, -.18, top, -.2)
  box(monitor, .32, .02, .2, metal, 0, .01, 0); box(monitor, .06, .22, .05, metal, 0, .1, -.04)
  box(monitor, .98, .58, .045, metal, 0, .45, 0)
  plane(monitor, .94, .53, glow({ map: T.monitorScreen([about, browser, game]) }), 0, .455, .0245)

  const laptop = group(g, .66, top, -.14, -.38)
  box(laptop, .46, .022, .32, '#b9bcc2', 0, .016, 0, .01)
  box(laptop, .4, .004, .15, '#30323a', 0, .028, -.045, .002); box(laptop, .16, .004, .09, '#a6a9b0', 0, .028, .1, .002)
  const lid = group(laptop, 0, .026, -.16); lid.rotation.x = -.28
  box(lid, .46, .3, .016, '#8f939b', 0, .15, 0, .008)
  // shows the photo until a song is picked on it, then what's playing
  const laptopMat = glow({ map: T.laptopScreen }), player = T.nowPlayingScreen()
  plane(lid, .435, .272, laptopMat, 0, .152, .009)
  listen(state => { laptopMat.map = state ? player.texture : T.laptopScreen; player.draw(state) })

  // 60% keyboard with the orange space bar
  const kb = group(g, -.16, top + .012, .16, .04)
  box(kb, .42, .03, .16, '#f0ede6', 0, .016, 0, .01)
  const keyGeo = new RoundedBoxGeometry(.025, .016, .025, 2, .005), keys = new THREE.InstancedMesh(keyGeo, noOutline(toon('#ffffff', {})), 56)
  const m4 = new THREE.Matrix4(), col = new THREE.Color()
  for (let i = 0; i < 56; i++) { const r = (i / 14) | 0, c = i % 14; keys.setMatrixAt(i, m4.makeTranslation(-.187 + c * .0288, .036, -.06 + r * .029)); keys.setColorAt(i, col.set(i === 0 ? '#ee7440' : (c < 2 || c > 11) ? '#a9a3c9' : '#dcd9ee')) }
  kb.add(keys)
  box(kb, .17, .016, .025, noOutline(toon('#ee7440', {})), 0, .036, .057, .005)
  for (const x of [-.15, .15]) box(kb, .08, .016, .025, noOutline(toon('#a9a3c9', {})), x, .036, .057, .005)
  const mouse = ball(g, .04, '#1d1d23', .24, top + .025, .17); mouse.scale.set(.8, .6, 1.35)

  const phones = headphones(g, .43, top + .012, .26, -.1)

  // PS-style controller
  const pad = group(g, .78, top + .035, .25, -.5)
  box(pad, .17, .045, .09, '#24242b', 0, 0, 0, .02)
  for (const s of [-1, 1]) { box(pad, .05, .05, .12, '#24242b', s * .075, -.004, .045, .024, 0, s * .25); cyl(pad, .014, .014, .03, '#4a4a55', s * .034, .03, .03) }
  box(pad, .06, .01, .035, '#4a4a55', 0, .024, -.012, .004)
  ;['#7bc49a', '#ef6f53', '#e58ab5', '#6ea2dd'].forEach((c, i) => ball(pad, .007, c, .062 + Math.cos(i * 1.57) * .015, .025, -.008 + Math.sin(i * 1.57) * .015))

  // energy drink, turned so the front of the label faces the room
  const can = group(g, -.86, top, .12, -1.88), alu = '#c9ced3'
  cyl(can, .034, .034, .172, noOutline(toon('#ffffff', { map: T.canLabel })), 0, .098, 0)
  cyl(can, .034, .027, .012, alu, 0, .006, 0); cyl(can, .028, .034, .014, alu, 0, .191, 0); box(can, .014, .004, .026, '#9aa1a8', 0, .2, .004, .002)

  const note = notebook(g, -.835, top, .315, .1)

  // router
  box(g, .06, .27, .19, '#24242b', -.88, top + .135, -.27)

  // microphone on a boom arm
  const j = [[.94, top, .38], [.98, top + .34, .4], [.62, top + .42, .4]]
  cyl(g, .035, .04, .05, metal, j[0][0], top + .02, .38)
  const rod = (a, b) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), m = cyl(g, .012, .012, A.distanceTo(B), metal, ...A.clone().lerp(B, .5).toArray()); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()) }
  rod(j[0], j[1]); rod(j[1], j[2]); ball(g, .022, metal, ...j[1])
  cyl(g, .035, .035, .11, '#3a3a44', .6, top + .37, .4); const foam = ball(g, .052, '#17171b', .6, top + .29, .4); foam.scale.y = 1.15
  return { monitor, laptop, controller: pad, notebook: note, headphones: phones }
}

// The leather notebook, traced from a photo: every point below is a pixel position in that photo.
function notebook(p, x, y, z, turn) {
  const g = group(p, x, y, z, turn), w = .17, d = .235
  const at = (px, py) => { // photo pixel -> metres on the cover, undoing the slight perspective
    const v = (py - 455) / 1395, l = 345 - 90 * v, r = 1285 + 60 * v
    return [((px - l) / (r - l) - .5) * w, (v - .5) * d]
  }
  const own = (c, o = {}) => toon(c, o), plain = c => noOutline(own(c))
  const sheet = (pts, thick, mat, h, curve) => {
    const v2 = pts.map(q => { const [a, b] = at(...q); return new THREE.Vector2(a, -b) })
    const s = curve ? new THREE.Shape(new THREE.SplineCurve([...v2, v2[0]]).getPoints(90)) : new THREE.Shape(v2)
    return put(g, new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelSize: .0006, bevelThickness: .0006, bevelSegments: 2 }), mat, 0, h, 0, -Math.PI / 2)
  }
  const dots = (pts, geo, mat, h, sy = 1) => {
    const m = new THREE.InstancedMesh(geo, mat, pts.length), M = new THREE.Matrix4()
    pts.forEach((q, n) => { const [a, b] = at(...q); m.setMatrixAt(n, M.makeScale(1, sy, 1).setPosition(a, typeof h === 'function' ? h(q) : h, b)) })
    m.receiveShadow = true; g.add(m)
  }
  const blue = own('#5560a0'), blue2 = own('#4c5693'), silver = noOutline(new THREE.MeshPhongMaterial({ color: '#7d7874', specular: '#ffffff', shininess: 45 })), pink = plain('#efc3dc')
  const low = .0215, high = .0255 // top of the cover, top of the flap

  // pages, back cover, spine and the fold on the left
  box(g, w - .012, .014, d - .004, plain('#f3ecd9'), 0, .01, .001, .002)
  box(g, w, .003, d, blue2, 0, .0025, 0, .001)
  box(g, .005, .02, d, blue2, w / 2, .011, 0, .002); box(g, .005, .023, d - .008, blue, -w / 2, .0125, -.003, .002)
  sheet([[345, 470], [1270, 478], [1290, 500], [1345, 1866], [530, 1860], [450, 1830], [410, 1800], [300, 1790]], .002, blue2, .0185)
  // the flap with its curved edge
  const edge = [[700, 446], [760, 468], [805, 510], [842, 590], [868, 700], [884, 850], [895, 1000], [908, 1200], [922, 1370], [929, 1500], [920, 1590], [895, 1655], [850, 1705], [780, 1750], [690, 1782], [600, 1798]]
  sheet([[262, 1795], [348, 480], [365, 458], [420, 448], [600, 443], ...edge, [480, 1803]], .002, blue, .0225)
  tube(g, edge.map(q => { const [a, b] = at(...q); return [a, high - .0006, b] }), .0005, plain('#aeb4d6'))

  // ostrich leather bumps
  const flapBumps = [[368, 565], [415, 633], [515, 620], [608, 655], [700, 592], [480, 712], [583, 750], [705, 685], [383, 755], [460, 825], [587, 843], [705, 780], [373, 877], [535, 920], [680, 920], [423, 965], [558, 965], [745, 1012], [405, 1045], [487, 1052], [620, 1050], [722, 1100], [843, 1098], [365, 1130], [540, 1142], [550, 1300], [348, 1322], [467, 1307], [395, 1380], [520, 1420], [788, 1282], [815, 1395], [300, 1412], [440, 1455], [358, 1485], [518, 1520], [612, 1550], [420, 1538], [535, 1607], [445, 1600], [357, 1637], [505, 1670], [605, 1660], [295, 1597], [413, 1700], [840, 1497], [757, 1655], [320, 1712]]
  const coverBumps = [[893, 565], [988, 605], [1110, 598], [915, 655], [1047, 687], [1155, 672], [968, 730], [1245, 710], [905, 800], [1020, 815], [1115, 765], [1225, 805], [942, 882], [1098, 885], [1233, 900], [1015, 942], [1177, 975], [910, 1045], [1068, 1025], [1205, 1020], [1055, 1103], [1137, 1110], [1272, 1113], [1015, 1210], [1200, 1200], [935, 1280], [1065, 1305], [1220, 1308], [1010, 1390], [1130, 1380], [1247, 1423], [960, 1480], [1062, 1452], [1193, 1500], [955, 1580], [1033, 1563], [1118, 1530], [1208, 1608], [1300, 1545], [970, 1672], [1098, 1617], [1045, 1718], [1130, 1688], [1225, 1698], [955, 1790], [1105, 1795]]
  const bump = new THREE.SphereGeometry(.0021, 10, 8)
  dots(flapBumps, bump, plain('#3f4880'), high - .0003, .4); dots(coverBumps, bump, plain('#384074'), low - .0003, .4)

  // studs down the flap and along the cover
  const stud = new THREE.SphereGeometry(.0046, 16, 10)
  dots([[388, 507], [502, 492], [617, 497], [702, 519], [769, 578], [810, 683], [830, 801], [840, 897], [855, 1025], [863, 1160], [881, 1297], [885, 1436], [880, 1575], [832, 1680], [705, 1738], [555, 1748], [408, 1760], [285, 1760]], stud, silver, high, .5)
  dots([[916, 523], [1080, 509], [527, 1825], [705, 1822], [882, 1810], [1018, 1815], [1180, 1808]], stud, silver, low, .5)

  // eyelets laced with pink cord at the spine
  const ring = (px, py, h, r = .0042) => { const [a, b] = at(px, py); put(g, new THREE.TorusGeometry(r, .0015, 8, 20), silver, a, h, b, Math.PI / 2); cyl(g, r * .8, r * .8, .0006, plain('#20243f'), a, h - .0006, b) }
  for (const [a, b] of [[[1248, 528], [1250, 592]], [[1310, 1712], [1313, 1792]]]) {
    ring(...a, low + .0008); ring(...b, low + .0008)
    const A = at(...a), B = at(...b)
    tube(g, [[A[0], low, A[1]], [(A[0] + B[0]) / 2 + .002, low + .004, (A[1] + B[1]) / 2], [B[0], low, B[1]]], .0013, pink)
  }
  // elastic band right round the book
  const [ex, ez] = at(300, 1245), [fx, fz] = at(1318, 1190)
  tube(g, [[ex - .004, .001, ez], [ex - .005, .02, ez], [ex + .004, high + .0022, ez], [0, high + .0045, (ez + fz) / 2], [fx - .008, high - .001, fz], [fx + .003, .018, fz], [fx + .003, .001, fz]], .0013, pink)

  // the pink leather fish
  sheet([[588, 1143], [640, 1163], [695, 1215], [748, 1275], [780, 1350], [784, 1430], [776, 1490], [802, 1530], [850, 1550], [884, 1580], [890, 1615], [866, 1650], [830, 1652], [800, 1624], [765, 1622], [745, 1650], [748, 1690], [720, 1716], [680, 1712], [655, 1684], [656, 1650], [690, 1592], [695, 1545], [650, 1490], [606, 1420], [585, 1340], [582, 1240]], .0014, own('#e3ab9c'), high + .0012, true)
  dots([[600, 1168], [637, 1290], [727, 1300], [620, 1352], [752, 1362], [670, 1410], [755, 1417], [735, 1482], [710, 1548]], new THREE.SphereGeometry(.0017, 10, 8), plain('#bd6c62'), high + .0032, .4)
  ring(642, 1238, high + .0036, .0036)
  return g
}

// over-ear headphones lying on the desk, after a photo of the real pair
function headphones(p, x, y, z, turn) {
  const g = group(p, x, y, z, turn), slate = '#454c62', cap = '#292c37'
  const chrome = noOutline(new THREE.MeshPhongMaterial({ color: '#8f9298', specular: '#ffffff', shininess: 70 }))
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
    put(cup, lathe([[0, 0], [.04, 0], [.049, .004], [.053, .012], [.05, .02], [.042, .025], [0, .025]]), toon(slate), 0, 0, 0)
    put(cup, lathe([[.036, .018], [.04, .024], [.041, .033], [.038, .039], [.031, .042], [0, .043]]), toon(cap), s * .002, 0, -.006)
    ball(cup, .0022, chrome, s * -.012, .031, .034)
  }
  return g
}

function chair(p) {
  const g = group(p, -1.15, 0, -1.2, Math.PI - .45), k = '#24242b', steel = '#8d9097'
  box(g, .54, .1, .52, k, 0, .48, 0, .045)
  box(g, .5, .62, .07, k, 0, .92, -.27, .035, -.14)
  for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) box(g, .028, .045, .078, '#4b4b57', -.12 + c * .06, .76 + r * .07, -.247 - r * .0098, .01, -.14)
  for (const s of [-1, 1]) {
    box(g, .07, .045, .34, k, s * .3, .72, 0, .02); box(g, .035, .22, .04, k, s * .3, .6, -.08, .01)
    tube(g, [[s * .24, .44, .2], [s * .25, .3, .26], [s * .25, .03, .24], [s * .25, .02, 0], [s * .25, .02, -.3]], .016, steel)
  }
  tube(g, [[-.25, .02, -.3], [0, .02, -.31], [.25, .02, -.3]], .016, steel)
}

function bits(p) {
  // red plastic stool
  const s = group(p, -.32, 0, -2.08, .12)
  box(s, .3, .05, .3, '#d62f2f', 0, .45, 0)
  for (const x of [-1, 1]) for (const z of [-1, 1]) box(s, .05, .45, .05, '#d62f2f', x * .135, .22, z * .135, .015, z * -.06, 0, x * .06)
  for (const z of [-1, 1]) box(s, .28, .05, .025, '#b82424', 0, .2, z * .155, .01)
  // waste basket
  const b = group(p, -2.45, 0, -2.05)
  cyl(b, .18, .14, .34, '#e6d9bb', 0, .17, 0); cyl(b, .165, .165, .01, '#a98f66', 0, .343, 0)
  put(b, new THREE.TorusGeometry(.18, .014, 8, 32), toon('#f3e9d0'), 0, .34, 0, Math.PI / 2)
  for (let i = 0; i < 3; i++) put(b, new THREE.TorusGeometry(.15 + i * .01, .006, 6, 32), toon('#bfae86'), 0, .08 + i * .08, 0, Math.PI / 2)
  // tan boots by the couch, green slides by the bed
  for (const [x, z, r] of [[1.45, 1.62, -1.9], [1.5, 1.88, -1.6]]) {
    const g = group(p, x, 0, z, r)
    box(g, .115, .03, .29, '#4a2b20', 0, .025, 0, .012); box(g, .11, .1, .28, '#d39a45', 0, .085, 0, .045); box(g, .11, .18, .13, '#d39a45', 0, .18, -.07, .035); box(g, .12, .04, .14, '#5b3a2a', 0, .265, -.07, .018)
    for (let i = 0; i < 3; i++) box(g, .07, .01, .012, '#f2d36b', 0, .15 + i * .032, .012 - i * .008, .004)
  }
  for (const [x, z, r] of [[1.62, -.92, .15], [1.38, -.9, -.12]]) {
    const g = group(p, x, 0, z, r)
    box(g, .11, .04, .28, '#6d8a55', 0, .03, 0, .018); box(g, .125, .05, .11, '#5a7545', 0, .075, .045, .024)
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
    box(g, w + .05, h + .05, .025, '#33211f', 0, 0, .014, .008)
    plane(g, w, h, noOutline(new THREE.MeshBasicMaterial({ color: '#f2efec', map })), 0, 0, .0285)
    g.userData.wall = wall
    out['poster-' + image] = g
  }
  return out
}

function ceilingLamp(p) {
  const g = group(p, .2, H + .1, .1), k = '#26262d', bulbs = []
  cyl(g, .1, .1, .16, k, 0, 0, 0)
  for (let i = 0; i < 3; i++) {
    const t = i * 2.094 + .5, cx = Math.cos(t), cz = Math.sin(t)
    tube(g, [[cx * .05, -.05, cz * .05], [cx * .13, -.3, cz * .13], [cx * .24, -.55, cz * .24]], .01, k)
    const s = group(g, cx * .3, -.58, cz * .3); s.rotation.set(cz * -.45, 0, cx * .45)
    cyl(s, .035, .14, .24, toon(k, { side: THREE.DoubleSide }), 0, -.08, 0); cyl(s, .08, .03, .14, k, 0, .1, 0)
    bulbs.push(put(s, new THREE.SphereGeometry(.085, 20, 12), glow({ color: '#ffe9b8' }), 0, -.17, 0))
    bulbs[i].castShadow = false
  }
  return { g, bulbs }
}

function ledStrip(p) {
  const g = group(p), mat = glow({ color: '#ff3b45' })
  for (const m of [box(g, .025, .03, D * 2 - .2, mat, W - .12, H - .2, 0, .01), box(g, W * 2 - .2, .03, .025, mat, 0, H - .2, -D + .12, .01)]) m.castShadow = false
  return { g, mat }
}

// Living things and hidden things: the cat, the snorkels, the notes on the wall and the bubbles.
import * as THREE from 'three'
import { paint, normals, shades, soft } from './materials.js'
import { noteTexture } from './textures.js'
import { followNotes } from './guestbook.js'

const put = (parent, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; parent.add(m); return m }
const group = (p, x = 0, y = 0, z = 0, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g); return g }
const V = (...a) => new THREE.Vector3(...a)

// a tube whose thickness changes along the way; `color(t, angle)` paints it
function taper(points, radii, color, seg = 90, ring = 28) {
  const c = new THREE.CatmullRomCurve3(points), f = c.computeFrenetFrames(seg), pos = [], col = [], uv = [], idx = [], len = c.getLength(), k = new THREE.Color()
  const r = t => { let i = 0; while (i < radii.length - 2 && t > radii[i + 1][0]) i++; const [a, x] = radii[i], [b, y] = radii[i + 1], q = Math.min(1, Math.max(0, (t - a) / (b - a))), s = q * q * (3 - 2 * q); return x + (y - x) * s }
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, p = c.getPointAt(t)
    for (let j = 0; j <= ring; j++) {
      const a = j / ring * Math.PI * 2, n = f.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(f.binormals[i], Math.sin(a))
      pos.push(p.x + n.x * r(t), p.y + n.y * r(t), p.z + n.z * r(t))
      k.copy(color(t, n.y)); col.push(k.r, k.g, k.b); uv.push(t * len, j / ring * .4)
      if (i < seg && j < ring) { const q = i * (ring + 1) + j; idx.push(q, q + 1, q + ring + 1, q + 1, q + ring + 2, q + ring + 1) }
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals()
  return g
}

// an orange tabby, curled up asleep: nose on tail
export function cat(p, x, y, z, turn) {
  const g = group(p, x, y, z, turn)
  const coat = new THREE.Color('#bb7439'), dark = new THREE.Color('#63351a'), pale = new THREE.Color('#f3e2c4'), pink = '#cf8279', out = new THREE.Color()
  const clamp = t => Math.min(1, Math.max(0, t))
  // stripes: `s` counts along the body, `up` is 1 on the back and -1 on the belly
  const stripe = (s, up, belly = -.45) => { const k = clamp((Math.sin(s + .5 * Math.sin(up * 4 + s)) - .1) * 2.2) * clamp((up + .3) * 1.6) * (.75 + .25 * Math.sin(s * .41)); return out.copy(coat).lerp(dark, k * .85).lerp(pale, clamp((belly - up) * 3)) }
  const fur = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 1, map: shades('plush', .035, .62), normalMap: normals('plush', .035), normalScale: new THREE.Vector2(.9, .9), sheen: .35, sheenRoughness: .5, sheenColor: new THREE.Color('#e8b67c') })
  const at = (a, r, h) => V(Math.cos(a) * r, h, Math.sin(a) * r * .88)
  // a stretched ball with painted fur; fn gets the point on the unit ball
  const blob = (par, sx, sy, sz, fn, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const geo = new THREE.SphereGeometry(1, 44, 30), q = geo.attributes.position, col = [], uv = geo.attributes.uv, c = new THREE.Color()
    for (let i = 0; i < q.count; i++) { c.copy(fn(q.getX(i), q.getY(i), q.getZ(i))); col.push(c.r, c.g, c.b); uv.setXY(i, uv.getX(i) * .3, uv.getY(i) * .15) }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.scale(sx, sy, sz)
    return put(par, geo, fur, x, y, z, rx, ry, rz)
  }

  // back, shoulders and rump; the curl is tight enough that there is no hole in the middle
  const body = group(g)
  put(body, taper(Array.from({ length: 11 }, (_, i) => at(i / 10 * 4.6, .082 + .014 * (i / 10), .07 + .01 * Math.sin(i / 10 * Math.PI))),
    [[0, .002], [.04, .04], [.18, .082], [.42, .086], [.62, .078], [.8, .066], [.93, .05], [1, .03]], (t, up) => stripe(t * 70, up), 130, 36), fur)
  blob(body, .075, .06, .075, () => coat, 0, .055, 0)
  // hind leg folded against the belly, with its foot poking out
  blob(body, .068, .062, .088, (x, y, z) => stripe(z * 9 + 1, y), ...at(.5, .125, .062).toArray(), 0, -.95, .1)
  blob(body, .024, .019, .052, () => pale, ...at(-.05, .175, .02).toArray(), 0, .25, 0)

  // head: +z is the way it faces
  const H = at(4.95, .128, .07), head = group(g, ...H.toArray()); head.rotation.set(-.06, -2.2, .14, 'YXZ'); head.scale.setScalar(1.12)
  const face = (x, y, z) => {
    if (z > .72 && y < .1 && Math.abs(x) < .5) return pale // muzzle
    if (y < -.55) return pale
    if (y > .15) return stripe(x * 17 + 1.57, 1) // the M on the forehead
    return stripe(y * 15, Math.abs(x) > .55 ? 1 : -.3, -9)
  }
  blob(head, .058, .05, .053, face, 0, 0, 0)
  for (const s of [-1, 1]) {
    blob(head, .0185, .014, .015, () => pale, s * .0115, -.0165, .0455) // cheeks
    const ear = new THREE.ConeGeometry(.0235, .044, 24, 6); ear.scale(1, 1, .42); ear.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: ear.attributes.position.count }, () => coat.toArray()).flat(), 3))
    put(head, ear, fur, s * .034, .05, -.004, -.12, s * .25, s * -.32)
    const inner = new THREE.ConeGeometry(.0145, .03, 20); inner.scale(1, 1, .4); put(head, inner, paint(pink, { roughness: .95 }), s * .0337, .0475, .0042, -.12, s * .25, s * -.32)
    put(head, new THREE.TorusGeometry(.0105, .0016, 8, 20, Math.PI * .85), paint('#2c170c'), s * .0245, .009, .0455, -.12, s * .5, Math.PI + .23) // closed eyes
    for (let i = 0; i < 3; i++) put(head, new THREE.CylinderGeometry(.0004, .0002, .05, 4), paint('#fffaf0'), s * .04, -.017 + i * .005, .046, 0, s * -.45, Math.PI / 2 + s * (i - 1) * .17).castShadow = false
  }
  const nose = put(head, new THREE.SphereGeometry(.0062, 16, 12), paint(pink, { roughness: .4 }), 0, -.0055, .0585); nose.scale.set(1.2, .8, .7)
  // front paws under the chin
  blob(g, .025, .02, .046, () => pale, H.x - .062, .021, H.z - .012, 0, -2.2, 0)
  blob(g, .025, .02, .046, () => pale, H.x - .03, .021, H.z - .056, 0, -2.0, 0)
  // tail, wrapped round the outside with its tip by the nose
  const tail = group(g)
  put(tail, taper(Array.from({ length: 11 }, (_, i) => at(.75 - i / 10 * 1.75, .165 + .02 * Math.sin(i / 10 * Math.PI), .032 - .008 * i / 10)), [[0, .012], [.15, .026], [.8, .022], [.95, .016], [1, .002]], (t, up) => t > .84 ? dark : stripe(t * 40, up + .5, -9), 90, 20), fur)

  let wakeUntil = 0
  const isAwake = () => performance.now() < wakeUntil
  return {
    g,
    // petting wakes it for as long as it purrs; petting it again sends it back to sleep. Says whether it's awake now.
    pet(wake = !isAwake()) { wakeUntil = wake ? performance.now() + 6400 : 0; return wake },
    tick(t) {
      const awake = isAwake()
      const breath = Math.sin(t * (awake ? 2.6 : 1.7))
      body.scale.set(1 + breath * .006, 1 + breath * .026, 1 + breath * .008)
      head.position.y = H.y + breath * .0012 + (awake ? .004 : 0)
      const flick = Math.max(0, Math.sin(t * .55)) ** 14
      tail.rotation.y = (awake ? .05 * Math.sin(t * 5) : 0) + flick * .06 * Math.sin(t * 9)
    },
  }
}

// one snorkelling mask, about 16 cm wide
export function snorkel(p, x, y, z, ry = 0, rx = 0, rz = 0) {
  const outer = group(p, x, y, z), g = group(outer); outer.rotation.set(rx, ry, rz, 'YXZ'); g.scale.setScalar(.85) // main.js animates the outer one
  const rubber = paint('#1f7fc0', { roughness: .4 }), orange = paint('#ff7a2f', { roughness: .35 }), glass = paint('#a8e4f0', { roughness: .05, metalness: .3 })
  const frame = new THREE.Shape(); frame.absellipse(0, 0, .062, .036, 0, Math.PI * 2)
  put(g, new THREE.ExtrudeGeometry(frame, { depth: .022, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 4, curveSegments: 30 }), rubber, 0, 0, -.011)
  for (const s of [-1, 1]) { const l = put(g, new THREE.SphereGeometry(1, 24, 14), glass, s * .029, .002, .0165); l.scale.set(.025, .026, .005) }
  put(g, soft(.022, .03, .02, .008), rubber, 0, -.022, .016)
  const pipe = new THREE.CatmullRomCurve3([V(.02, -.052, .012), V(.05, -.05, .005), V(.078, -.02, 0), V(.082, .05, 0), V(.078, .115, 0)])
  put(g, new THREE.TubeGeometry(pipe, 40, .0085, 12), orange); put(g, new THREE.CylinderGeometry(.0095, .0095, .026, 16), rubber, .0785, .108, 0)
  put(g, new THREE.TorusGeometry(.058, .004, 8, 36, Math.PI), paint('#16232e'), 0, 0, -.018, Math.PI / 2, 0, 0).scale.set(1.08, .7, 1)
  return outer
}

// sticky notes: the six newest from the guestbook
export function noteWall(p, x, y, z) {
  const g = group(p, x, y, z), { texture, draw } = noteTexture(), mat = paint('#ffffff', { map: texture, roughness: .9, side: THREE.DoubleSide }), s = .172
  const spots = [[-.2, .1, .05], [.005, .115, -.06], [.205, .095, .03], [-.195, -.1, -.04], [.01, -.09, .05], [.2, -.11, -.07]]
  spots.forEach(([a, b, tilt], i) => {
    const geo = new THREE.PlaneGeometry(s, s, 6, 10), q = geo.attributes.position, uv = geo.attributes.uv
    for (let k = 0; k < q.count; k++) { const t = .5 - q.getY(k) / s; q.setZ(k, .003 + .022 * t ** 3 * (1 + .3 * Math.sin(i * 2 + q.getX(k) * 12))); uv.setXY(k, (i % 3 + uv.getX(k)) / 3, 1 - (Math.floor(i / 3) + 1 - uv.getY(k)) / 2) }
    geo.computeVertexNormals(); put(g, geo, mat, a, b, 0, 0, 0, tilt)
  })
  followNotes(draw)
  return g
}

// bubbles: a burst where a snorkel was found, or a steady stream in deep-sea light
export function bubbles(p) {
  const n = 90, m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), paint('#dff6ff', { transparent: true, opacity: .42, roughness: .03, metalness: .1, depthWrite: false }), n)
  m.frustumCulled = false; m.visible = false; p.add(m)
  const all = Array.from({ length: n }, () => ({ on: false, p: V(), v: 0, r: 0, w: 0 })), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = V()
  let stream = false, wait = 0
  const blow = (x, y, z, spread) => { const b = all.find(b => !b.on); if (!b) return; b.on = true; b.p.set(x + (Math.random() - .5) * spread, y + (Math.random() - .5) * Math.min(spread, .2), z + (Math.random() - .5) * spread); b.v = .35 + Math.random() * .5; b.r = .008 + Math.random() ** 2 * .035; b.w = Math.random() * 6 }
  return {
    burst(q, count = 26) { for (let i = 0; i < count; i++) blow(q.x, q.y, q.z, .22) },
    flood() { for (let i = 0; i < n; i++) blow(0, .8 + Math.random(), 0, 5) },
    set stream(v) { stream = v },
    get busy() { return m.visible },
    tick(t, dt) {
      wait -= dt
      if (stream && wait < 0) { wait = .11; const a = [[-2.4, 2.2], [2, .4], [-.3, -2], [.6, 1.6], [-1.6, .6]][Math.random() * 5 | 0]; blow(a[0], .05, a[1], .35) }
      let any = false
      all.forEach((b, i) => {
        if (b.on) { b.p.y += b.v * dt; b.p.x += Math.sin(t * 3 + b.w) * .05 * dt; if (b.p.y > 2.95) b.on = false }
        if (b.on) any = true
        m.setMatrixAt(i, M.compose(b.p, Q, S.setScalar(b.on ? b.r : 0)))
      })
      m.visible = any; m.instanceMatrix.needsUpdate = true
    },
  }
}

// makes the curtain drift, more at the bottom than at the rail
export function sway(material, height) {
  const time = { value: 0 }
  material.onBeforeCompile = s => {
    s.uniforms.swayTime = time
    s.vertexShader = 'uniform float swayTime;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float hang = .5 - position.y / ${height.toFixed(3)}; hang *= hang;
      transformed.x += hang * (.016 * sin(swayTime * .9) + .007 * sin(swayTime * 1.7 + position.y * 3.));
      transformed.z += hang * (.024 + .03 * sin(swayTime * 1.1 + position.x * 5.));`)
  }
  return time
}

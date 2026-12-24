// Realistic surfaces, all generated in code: noise, cloth, wood, foam, plaster, and the soft shapes that wear them.
import * as THREE from 'three'
import { mergeVertices, mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647

/* ---------- height fields: square, seamless, values 0..1 ---------- */
export function noise(n, cx, cy, octaves, seed, gain = .5) {
  const out = new Float32Array(n * n), r = rng(seed)
  let amp = 1, total = 0
  for (let o = 0; o < octaves; o++, cx *= 2, cy *= 2, amp *= gain) {
    const grid = Float32Array.from({ length: cx * cy }, r)
    total += amp
    for (let y = 0; y < n; y++) {
      const fy = y / n * cy, y0 = fy | 0, ty = fy - y0, sy = ty * ty * (3 - 2 * ty), a = y0 * cx, b = (y0 + 1) % cy * cx
      for (let x = 0; x < n; x++) {
        const fx = x / n * cx, x0 = fx | 0, tx = fx - x0, sx = tx * tx * (3 - 2 * tx), x1 = (x0 + 1) % cx
        const p = grid[a + x0], q = grid[a + x1], s = grid[b + x0], t = grid[b + x1]
        out[y * n + x] += amp * (p + (q - p) * sx + (s + (t - s) * sx - p - (q - p) * sx) * sy)
      }
    }
  }
  for (let i = 0; i < out.length; i++) out[i] /= total
  return out
}
const field = (n, fn) => { const f = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) f[y * n + x] = fn(x / n, y / n, y * n + x); return f }
const S = Math.sin, PI = Math.PI
const make = {
  weave() { // threads going over and under
    const k = 16, f = noise(256, 32, 32, 2, 11)
    return field(256, (u, v, i) => { const a = u * k, b = v * k, over = ((a | 0) + (b | 0)) % 2, s = S(PI * (a % 1)), t = S(PI * (b % 1)); return (over ? s * (.55 + .45 * t) : t * (.55 + .45 * s)) * .8 + f[i] * .3 })
  },
  knit() { // columns of V stitches
    const k = 8, f = noise(256, 64, 64, 1, 5)
    return field(256, (u, v, i) => { const x = u * k % 1, t = (v * k + Math.abs(x - .5) * 1.3) % 1; return Math.pow(S(PI * t), .7) * Math.pow(Math.abs(S(2 * PI * x)), .5) + f[i] * .15 })
  },
  boucle() { const a = noise(512, 64, 64, 2, 21), b = noise(512, 24, 24, 2, 22); return field(512, (u, v, i) => (1 - Math.abs(a[i] * 2 - 1)) * .75 + b[i] * .35) },
  foam() { const a = noise(256, 48, 48, 2, 31); return field(256, (u, v, i) => Math.min(1, Math.abs(a[i] - .5) * 5)) },
  plush() { const a = noise(512, 12, 12, 5, 41, .62); return a },
  plaster() { return noise(512, 6, 6, 6, 51, .6) },
  leather() { const a = noise(256, 28, 28, 2, 61); return field(256, (u, v, i) => 1 - Math.pow(1 - Math.abs(a[i] * 2 - 1), 5)) },
  wood() { // grain runs along v
    const a = noise(512, 5, 1, 3, 71), b = noise(512, 96, 3, 2, 72), c = noise(512, 40, 2, 2, 73)
    return field(512, (u, v, i) => .5 + .22 * S(a[i] * 46) * a[i] + (b[i] - .5) * .55 + (c[i] - .5) * .5)
  },
}
const fields = {}
export const heights = name => fields[name] ??= make[name]()

function dataTex(data, n, tile, srgb) {
  const t = new THREE.DataTexture(data, n, n)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter
  t.generateMipmaps = true; t.anisotropy = 8
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  t.repeat.setScalar(1 / tile); t.needsUpdate = true
  return t
}
const store = new Map()
const once = (key, fn) => { if (!store.has(key)) store.set(key, fn()); return store.get(key) }
// surface bumps; `tile` is how many metres one repeat covers
export const normals = (name, tile) => once(`n ${name} ${tile}`, () => {
  const h = heights(name), n = Math.sqrt(h.length), d = new Uint8Array(n * n * 4), k = n / 64
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x
    const dx = (h[y * n + (x + n - 1) % n] - h[y * n + (x + 1) % n]) * k, dy = (h[(y + n - 1) % n * n + x] - h[(y + 1) % n * n + x]) * k
    const l = 127 / Math.hypot(dx, dy, 1)
    d[i * 4] = 128 + dx * l; d[i * 4 + 1] = 128 + dy * l; d[i * 4 + 2] = 128 + l; d[i * 4 + 3] = 255
  }
  return dataTex(d, n, tile)
})
// the same bumps as light and dark, to tint a colour with; `lo` is how dark the hollows get
export const shades = (name, tile, lo) => once(`s ${name} ${tile} ${lo}`, () => {
  const h = heights(name), n = Math.sqrt(h.length), d = new Uint8Array(n * n * 4)
  for (let i = 0; i < h.length; i++) { const c = 255 * Math.min(1, lo + (1 - lo) * Math.max(0, h[i])); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = c; d[i * 4 + 3] = 255 }
  return dataTex(d, n, tile, true)
})
// noise painted over a canvas picture, for wear and mottling
export function mottle(g, W, H, name, size, alpha, mode = 'soft-light') {
  const h = heights(name), n = Math.sqrt(h.length), c = Object.assign(document.createElement('canvas'), { width: n, height: n }), q = c.getContext('2d'), im = q.createImageData(n, n)
  let lo = 1, hi = 0; for (const v of h) { lo = Math.min(lo, v); hi = Math.max(hi, v) }
  for (let i = 0; i < h.length; i++) { im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = (h[i] - lo) / (hi - lo) * 255; im.data[i * 4 + 3] = 255 }
  q.putImageData(im, 0, 0)
  g.save(); g.globalAlpha = alpha; g.globalCompositeOperation = mode; g.scale(size / n, size / n); g.fillStyle = g.createPattern(c, 'repeat'); g.fillRect(0, 0, W * n / size, H * n / size); g.restore()
}

/* ---------- materials ---------- */
const plain = new Map()
export function paint(color, extra) {
  if (extra) return new THREE.MeshStandardMaterial({ color, roughness: .55, ...extra })
  if (!plain.has(color)) plain.set(color, new THREE.MeshStandardMaterial({ color, roughness: .55 }))
  return plain.get(color)
}
export function cloth(color, { bumps = 'weave', tile = .05, depth = .7, lo = .6, sheen = .5, ...rest } = {}) {
  return new THREE.MeshPhysicalMaterial({
    color, roughness: .95, normalMap: normals(bumps, tile), normalScale: new THREE.Vector2(depth, depth), map: shades(bumps, tile, lo),
    sheen, sheenRoughness: .5, sheenColor: new THREE.Color(color).lerp(new THREE.Color('#fff'), .35), ...rest,
  })
}
export const wood = (color, { tile = .5, depth = .12, lo = .35, roughness = .5, ...rest } = {}) =>
  paint(color, { roughness, map: shades('wood', tile, lo), normalMap: normals('wood', tile), normalScale: new THREE.Vector2(depth, depth), ...rest })
export const metal = (color, roughness = .3) => paint(color, { metalness: 1, roughness })

/* ---------- shapes ---------- */
// Texture coordinates in metres, so a weave is the same size on every object. Grain follows the longest side.
export function worldUV(geo) {
  if (geo.index) geo = geo.toNonIndexed()
  geo.computeBoundingBox()
  const s = geo.boundingBox.getSize(new THREE.Vector3()).toArray(), long = s.indexOf(Math.max(...s))
  const p = geo.attributes.position, uv = new Float32Array(p.count * 2), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3()
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a)
    const m = b.cross(c).toArray().map(Math.abs), face = m.indexOf(Math.max(...m))
    let [u, v] = [0, 1, 2].filter(k => k !== face)
    if (u === long) [u, v] = [v, u]
    for (let k = i; k < i + 3; k++) { uv[k * 2] = p.getComponent(k, u); uv[k * 2 + 1] = p.getComponent(k, v) }
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  return geo
}
const wobble = (x, y, z) => S(x * 13 + z * 7 + S(z * 11) * 1.5) * .5 + S(z * 23 - x * 9 + y * 15) * .3 + S(x * 37 + z * 31 + y * 20) * .2

// An upholstered block: rounded, stuffed (`puff`) and a bit creased (`wrinkle`). `warp` can bend the result.
export function soft(w, h, d, r, { puff = 0, wrinkle = 0, seg = 24, warp } = {}) {
  let g = new THREE.BoxGeometry(2, 2, 2, seg, Math.max(8, seg * .6 | 0), seg)
  g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-5)
  const half = [w / 2, h / 2, d / 2], R = Math.min(r, ...half.map(x => x * .999)), p = g.attributes.position, v = new THREE.Vector3(), dir = new THREE.Vector3(), off = w * 5 + d * 3
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const q = v.toArray().map((x, k) => S(x * PI / 2) * half[k]) // more points near the corners
    const inner = q.map((x, k) => Math.max(-half[k] + R, Math.min(half[k] - R, x)))
    dir.set(q[0] - inner[0], q[1] - inner[1], q[2] - inner[2]).normalize()
    const [fx, fy, fz] = q.map((x, k) => 1 - (x / half[k]) ** 2)
    const n = 1 + wobble(q[0] + off, q[1], q[2]) * wrinkle / Math.max(puff, 1e-4)
    v.set(inner[0] + dir.x * (R + puff * .5 * fy * fz * n), inner[1] + dir.y * (R + puff * fx * fz * n), inner[2] + dir.z * (R + puff * (h > d ? 1 : .5) * fx * fy * n))
    warp?.(v)
    p.setXYZ(i, v.x, v.y, v.z)
  }
  g.computeVertexNormals()
  return worldUV(g)
}
// A pillow standing in the xy plane: fat in the middle, pinched at the seams, corners poking out.
export function pillow(w, h, t, wrinkle = .012) {
  const side = s => {
    const g = new THREE.PlaneGeometry(2, 2, 36, 36), p = g.attributes.position, uv = g.attributes.uv
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i), v = p.getY(i), f = Math.pow(Math.max(0, (1 - u ** 4) * (1 - v ** 4)), .55)
      const edge = (1 - f) * f * 4
      const x = u * w / 2 * (1 - .09 * (1 - v * v) * Math.abs(u)), y = v * h / 2 * (1 - .09 * (1 - u * u) * Math.abs(v))
      p.setXYZ(i, x, y, s * (t / 2 * f + edge * wrinkle * wobble(u * .38 + s, s, v * .38 + w)))
      uv.setXY(i, x, y)
    }
    if (s < 0) { const a = g.index.array; for (let i = 0; i < a.length; i += 3) [a[i], a[i + 1]] = [a[i + 1], a[i]] }
    g.computeVertexNormals()
    return g
  }
  return mergeGeometries([side(1), side(-1)])
}
// A sheet hung along a path of [x, y] points, `depth` wide in z, with folds that grow towards both ends.
export function drape(path, depth, fold = .008) {
  const c = new THREE.CatmullRomCurve3(path.map(([x, y]) => new THREE.Vector3(x, y, 0))), g = new THREE.PlaneGeometry(1, 1, 40, 60), p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + .5, v = .5 - p.getY(i), q = c.getPointAt(v), t = c.getTangentAt(v), k = Math.pow(Math.abs(v - .4) * 1.6, 1.5)
    const o = fold * (.35 + k) * (S(u * 26 + v * 2) + .5 * S(u * 47 + 1)) + fold
    p.setXYZ(i, q.x - t.y * o, q.y + t.x * o, (u - .5) * depth * (1 - k * .05) + S(v * 9) * .006)
  }
  g.computeVertexNormals()
  return g
}
export const lathe = (pts, seg = 40) => new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(...q)), seg)
export class Coil extends THREE.Curve {
  constructor(r, len, turns) { super(); Object.assign(this, { r, len, turns }) }
  getPoint(t, out = new THREE.Vector3()) { const a = t * this.turns * 2 * PI; return out.set(Math.cos(a) * this.r, t * this.len, S(a) * this.r) }
}

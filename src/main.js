import '@fontsource-variable/bricolage-grotesque'
import './style.css'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { site, posters } from './config.js'
import { openPanel, closePanel } from './ui.js'
import { listen } from './music.js'
import { lens, bounceLight } from './render.js'

document.title = site.title
document.querySelector('#hud h1').textContent = site.title
document.querySelector('#hud p').textContent = site.hint
// the screens are painted to canvas, so the font has to be there first
await document.fonts.load('800 80px "Bricolage Grotesque Variable"').catch(() => {})
const { buildRoom } = await import('./room.js')

const canvas = document.querySelector('#scene')
const renderer = new THREE.WebGLRenderer({ canvas, powerPreference: 'high-performance' })
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
renderer.toneMapping = THREE.NeutralToneMapping
renderer.toneMappingExposure = 1.12
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFShadowMap
renderer.shadowMap.autoUpdate = false // nothing in the room moves by itself, so shadows are only redrawn when asked

const scene = new THREE.Scene()
scene.background = new THREE.Color()
const camera = new THREE.PerspectiveCamera(32, 1, .1, 60)
const { items, lamp, led } = buildRoom(scene)
const composer = lens(renderer, scene, camera), bounce = bounceLight(renderer, scene)
// a frame is only drawn when something changed
let dirty = true, relight = true
listen(() => { dirty = true })

/* ---------- light ---------- */
const hemi = new THREE.HemisphereLight('#fff', '#8a5a4a')
const sun = new THREE.DirectionalLight('#fff')
sun.position.set(-4.5, 7, 5)
sun.castShadow = true
sun.shadow.mapSize.set(4096, 4096)
sun.shadow.normalBias = .02
sun.shadow.radius = 5
Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 18 })
const bulb = new THREE.PointLight('#ffe6c8', 0, 12, 2); bulb.position.set(.2, 2.12, .1)
bulb.castShadow = true
bulb.shadow.mapSize.set(1024, 1024); bulb.shadow.normalBias = .03; bulb.shadow.radius = 5; bulb.shadow.camera.near = .1
const ledLights = [[2.1, 2.5, 1.5], [2.1, 2.5, -1], [1.2, 2.5, -1.8], [-1.6, 2.5, -1.8]].map(p => { const l = new THREE.PointLight('#f00', 0, 5, 2); l.position.set(...p); return l })
scene.add(hemi, sun, bulb, ...ledLights)

const moods = {
  evening: { bg: '#46343a', hemi: ['#dfe3f2', '#6a5248', .95], sun: ['#ffeedd', 1.5], bulb: 15, led: .5, lamp: ['#ffdfae', 5], env: .9 },
  day: { bg: '#d9b795', hemi: ['#ffffff', '#b5a596', 1], sun: ['#fff1dc', 2.7], bulb: 0, led: .1, lamp: ['#8b8378', 1], env: .9 },
}
let mood = 'evening'
function setMood(name) {
  mood = name
  const m = moods[name]
  scene.background.set(m.bg)
  document.body.dataset.mood = name
  hemi.color.set(m.hemi[0]); hemi.groundColor.set(m.hemi[1]); hemi.intensity = m.hemi[2]
  sun.color.set(m.sun[0]); sun.intensity = m.sun[1]
  bulb.intensity = m.bulb; ledLights.forEach(l => { l.intensity = m.led })
  lamp.bulbs.forEach(b => b.material.color.set(m.lamp[0]).multiplyScalar(m.lamp[1]))
  led.halo.opacity = m.led * 1.1
  scene.environmentIntensity = m.env
  relight = true
}
const ledColors = ['#ff3b45', '#a55bff', '#3aa0ff', '#3ddc97', '#ffab3d']
let ledIndex = 0
function setLed(i) {
  ledIndex = i % ledColors.length
  const c = ledColors[ledIndex]
  led.mat.color.set(c).multiplyScalar(2.2); led.halo.color.set(c); ledLights.forEach(l => l.color.set(c))
  relight = true
}
setMood('evening'); setLed(0)

/* ---------- camera ---------- */
const controls = new OrbitControls(camera, canvas)
Object.assign(controls, { enableDamping: true, dampingFactor: .07, enablePan: false, minAzimuthAngle: -1.35, maxAzimuthAngle: .12, minPolarAngle: .65, maxPolarAngle: 1.5, rotateSpeed: .6 })
const homeTarget = new THREE.Vector3(.2, .6, 0), homeDir = new THREE.Vector3(-.62, .5, .85).normalize()
const homePos = () => homeTarget.clone().addScaledVector(homeDir, Math.max(12.4, 17 / Math.max(camera.aspect, .5)))
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
let flight = null, focused = null

function fly(pos, target, done) {
  flight = { p0: camera.position.clone(), t0: controls.target.clone(), pos, target, t: calm ? 1 : 0, done }
  controls.enabled = false
}

/* ---------- things you can click ---------- */
const v = (x, y, z) => new THREE.Vector3(x, y, z)
const things = {
  phone: { label: 'My phone', dot: true, lift: .12, view: v(-.35, 1.15, .55), open: () => openPanel('phone') },
  laptop: { label: 'My laptop', dot: true, lift: .42, view: v(-.68, .42, 1.05), wide: 1.75, aim: v(.05, .13, -.13), open: () => openPanel('music') },
  monitor: { label: 'My PC', dot: true, lift: .9, view: v(0, .12, 1.6), aim: v(0, .45, 0), open: () => openPanel('monitor') },
  notebook: { label: 'My notebook', lift: .04, view: v(.018, .56, .18), open: () => openPanel('none') },
  headphones: { label: 'My headphones', lift: .08, view: v(-.02, .5, .3), open: () => openPanel('none') },
  lamp: { label: 'Light switch', at: v(.2, 2.35, .1), act: () => setMood(mood === 'evening' ? 'day' : 'evening') },
  leds: { label: 'LED colour', at: v(2.85, 2.72, 1.6), act: () => setLed(ledIndex + 1) },
}
for (const key of Object.keys(items)) if (key.startsWith('poster-')) {
  const id = posters.find(p => p.image === key.slice(7))?.opens
  things[key] = { label: 'Poster', lift: 0, view: items[key].userData.wall === 'door' ? v(-2.1, 0, .25) : v(.2, 0, 1.6), open: () => openPanel(id ? 'project' : 'none', id) }
}

const markers = document.querySelector('#markers')
for (const [key, t] of Object.entries(things)) {
  t.key = key; t.obj = items[key]; t.scale = 1
  t.obj.traverse(o => { o.userData.thing = t })
  t.at ??= t.obj.getWorldPosition(v(0, 0, 0)).add(v(0, t.lift, 0))
  t.el = document.createElement('button')
  t.el.className = 'marker' + (t.dot ? ' dot' : '')
  t.el.innerHTML = `<span>${t.label}</span>`
  t.el.onclick = () => activate(t)
  t.el.onpointerenter = t.el.onfocus = () => setHover(t)
  t.el.onpointerleave = t.el.onblur = () => setHover(null)
  markers.append(t.el)
}
// invisible hit areas: the phone is small and the lamp is mostly gaps
// (never drawn: the raycaster finds invisible meshes too)
const hitMat = new THREE.MeshBasicMaterial()
for (const [key, w, h, d, y] of [['phone', .4, .16, .6, 0], ['lamp', .9, 1, .9, -.4]]) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), hitMat)
  m.visible = false; m.position.y = y; m.userData.thing = things[key]; items[key].add(m)
}

let hover = null
function setHover(t) {
  if (hover === t) return
  hover?.el.classList.remove('on'); hover = t; t?.el.classList.add('on')
  canvas.style.cursor = t ? 'pointer' : ''
}
function activate(t) {
  if (focused || flight) return
  if (t.act) return t.act()
  focused = t
  setHover(null)
  document.body.classList.add('focused')
  const target = t.obj.getWorldPosition(v(0, 0, 0)).add(t.aim ?? v(0, 0, 0))
  const back = camera.aspect < 1 ? t.wide ?? 1.5 : 1
  fly(target.clone().addScaledVector(t.view, back), target, t.open)
}
function leave() {
  if (!focused || flight) return
  const t = focused
  closePanel()
  fly(homePos(), homeTarget.clone(), () => { focused = null; controls.enabled = true; document.body.classList.remove('focused'); t.el.focus({ preventScroll: true }); setHover(null) })
}
document.addEventListener('room:close', leave)
addEventListener('keydown', e => e.key === 'Escape' && leave())

const ray = new THREE.Raycaster(), ndc = new THREE.Vector2()
const roots = Object.values(items)
function pick(e) {
  ndc.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2)
  ray.setFromCamera(ndc, camera)
  return ray.intersectObjects(roots, true)[0]?.object.userData.thing ?? null
}
let down = null
canvas.addEventListener('pointermove', e => { if (!focused && !e.buttons) setHover(pick(e)) })
canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY] })
canvas.addEventListener('pointerup', e => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return
  if (focused) return leave()
  const t = pick(e); if (t) activate(t)
})

/* ---------- loop ---------- */
function resize() {
  renderer.setSize(innerWidth, innerHeight, false)
  composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(innerWidth, innerHeight)
  dirty = true
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  const far = homePos().distanceTo(homeTarget)
  controls.minDistance = far * .5; controls.maxDistance = far * 1.25
  if (!focused && !flight) { camera.position.copy(homePos()); controls.target.copy(homeTarget); controls.update() }
}
addEventListener('resize', resize)
resize()

const proj = v(0, 0, 0), timer = new THREE.Timer(), seen = new THREE.Matrix4()
let lastDraw = 0
function frame(now) {
  timer.update(now)
  const dt = Math.min(timer.getDelta(), .05)
  if (flight) {
    const f = flight
    f.t = Math.min(1, f.t + dt / 1.1)
    const k = f.t < .5 ? 4 * f.t ** 3 : 1 - (-2 * f.t + 2) ** 3 / 2
    camera.position.lerpVectors(f.p0, f.pos, k)
    controls.target.lerpVectors(f.t0, f.target, k)
    camera.lookAt(controls.target)
    if (f.t === 1) { flight = null; f.done?.() }
  } else if (!focused) controls.update()

  for (const t of Object.values(things)) {
    if (t.key !== 'leds') { const to = hover === t ? 1.07 : 1; if (Math.abs(to - t.scale) > .001) dirty = renderer.shadowMap.needsUpdate = true; t.scale += (to - t.scale) * Math.min(1, dt * 14); t.obj.scale.setScalar(t.scale) }
    proj.copy(t.at).project(camera)
    t.el.style.transform = `translate(${(proj.x + 1) / 2 * innerWidth}px, ${(1 - proj.y) / 2 * innerHeight}px)`
  }
  camera.updateMatrixWorld()
  if (!seen.equals(camera.matrixWorld)) { seen.copy(camera.matrixWorld); dirty = true }
  if (relight) { renderer.shadowMap.needsUpdate = true; bounce(); relight = false; dirty = true }
  if (dirty || now - lastDraw > 1000) { composer.render(); dirty = false; lastDraw = now } // once a second anyway, for the clock
}
renderer.setAnimationLoop(frame)

// #phone, #laptop, #monitor in the address jump straight there
const start = things[location.hash.slice(1)]
if (start) activate(start)
document.body.classList.add('ready')

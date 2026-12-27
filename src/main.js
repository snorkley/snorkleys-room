import '@fontsource-variable/bricolage-grotesque'
import './style.css'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { site, posters } from './config.js'
import { openPanel, closePanel } from './ui.js'
import { listen, startMusic } from './music.js'
import { lens, bounceLight } from './render.js'
import { small } from './device.js'
import { play, hush, muted, setMuted, followSound } from './sound.js'
import { loadNotes, followNotes } from './guestbook.js'

document.title = site.title
document.querySelector('#hud h1').textContent = site.title
document.querySelector('#hud p').textContent = small ? site.hintTouch : site.hint
// the screens are painted to canvas, so the font has to be there first
await document.fonts.load('800 80px "Bricolage Grotesque Variable"').catch(() => {})
const { buildRoom } = await import('./room.js')
const { bubbles } = await import('./extras.js')

const canvas = document.querySelector('#scene')
let renderer
try { renderer = new THREE.WebGLRenderer({ canvas, powerPreference: 'high-performance' }) }
catch (e) { document.querySelector('#loading').textContent = "This browser can't show 3D, so the room won't open here. Try another browser."; throw e }
renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 2 : 1.5))
renderer.toneMapping = THREE.NeutralToneMapping
renderer.toneMappingExposure = 1.12
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFShadowMap
renderer.shadowMap.autoUpdate = false // nothing in the room moves by itself, so shadows are only redrawn when asked

const scene = new THREE.Scene()
scene.background = new THREE.Color()
const camera = new THREE.PerspectiveCamera(32, 1, .1, 60)
const { items, lamp, led, kitty, curtain, room } = buildRoom(scene)
const water = bubbles(room)
const composer = lens(renderer, scene, camera), bounce = bounceLight(renderer, scene)
// a frame is only drawn when something changed
let dirty = true, relight = true
listen(() => { dirty = true })
followNotes(() => { dirty = true })

/* ---------- light ---------- */
const hemi = new THREE.HemisphereLight('#fff', '#8a5a4a')
const sun = new THREE.DirectionalLight('#fff')
sun.position.set(-4.5, 7, 5)
sun.castShadow = true
sun.shadow.mapSize.setScalar(small ? 2048 : 4096)
sun.shadow.normalBias = .02
sun.shadow.radius = 5
Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 18 })
const bulb = new THREE.PointLight('#ffe6c8', 0, 12, 2); bulb.position.set(.2, 2.12, .1)
bulb.castShadow = true
bulb.shadow.mapSize.setScalar(small ? 512 : 1024); bulb.shadow.normalBias = .03; bulb.shadow.radius = 5; bulb.shadow.camera.near = .1
const ledLights = [[2.1, 2.5, 1.5], [2.1, 2.5, -1], [1.2, 2.5, -1.8], [-1.6, 2.5, -1.8]].map(p => { const l = new THREE.PointLight('#f00', 0, 5, 2); l.position.set(...p); return l })
scene.add(hemi, sun, bulb, ...ledLights)

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const moods = {
  evening: { bg: '#46343a', hemi: ['#dfe3f2', '#6a5248', .95], sun: ['#ffeedd', 1.5], bulb: 15, led: .5, lamp: ['#ffdfae', 5], env: .9 },
  day: { bg: '#d9b795', hemi: ['#ffffff', '#b5a596', 1], sun: ['#fff1dc', 2.7], bulb: 0, led: .1, lamp: ['#8b8378', 1], env: .9 },
  sea: { bg: '#0f4a5c', hemi: ['#8fe3f0', '#0d3a52', 1], sun: ['#7fd4ea', 1.5], bulb: 3, led: .5, lamp: ['#a8f0ff', 3], env: .8, bar: '#07303f' }, // the prize for finding every snorkel
}
let mood = 'evening'
function setMood(name) {
  mood = name
  const m = moods[name]
  scene.background.set(m.bg)
  document.body.dataset.mood = name
  document.querySelector('meta[name=theme-color]').content = m.bar ?? (name === 'day' ? '#dcbd9c' : '#371a26') // how the background looks once it's drawn
  hemi.color.set(m.hemi[0]); hemi.groundColor.set(m.hemi[1]); hemi.intensity = m.hemi[2]
  sun.color.set(m.sun[0]); sun.intensity = m.sun[1]
  bulb.intensity = m.bulb; ledLights.forEach(l => { l.intensity = m.led })
  lamp.bulbs.forEach(b => b.material.color.set(m.lamp[0]).multiplyScalar(m.lamp[1]))
  led.halo.opacity = m.led * 1.1
  scene.environmentIntensity = m.env
  water.stream = name === 'sea' && !calm
  relight = true
}
// the room starts with the light outside your own window, and follows it until you touch the switch
const clockMood = () => { const h = new Date().getHours(); return h >= 6 && h < 18 ? 'day' : 'evening' }
let follow = true
setInterval(() => { if (follow && mood !== clockMood()) setMood(clockMood()) }, 30_000)
const ledColors = ['#ff3b45', '#a55bff', '#3aa0ff', '#3ddc97', '#ffab3d']
let ledIndex = 0
function setLed(i) {
  ledIndex = i % ledColors.length
  const c = ledColors[ledIndex]
  led.mat.color.set(c).multiplyScalar(2.2); led.halo.color.set(c); ledLights.forEach(l => l.color.set(c))
  relight = true
}
setMood(clockMood()); setLed(0)

/* ---------- camera ---------- */
const controls = new OrbitControls(camera, canvas)
Object.assign(controls, { enableDamping: true, dampingFactor: .07, enablePan: false, minAzimuthAngle: -1.35, maxAzimuthAngle: .12, minPolarAngle: .65, maxPolarAngle: 1.5, rotateSpeed: .6 })
const homeTarget = new THREE.Vector3(.2, .6, 0), homeDir = new THREE.Vector3(-.62, .5, .85).normalize()
// on an upright phone, look from higher up: the room gets taller and fills more of the screen
const homeDirTall = new THREE.Vector3(-.62, .95, .85).normalize()
const homePos = () => homeTarget.clone().addScaledVector(camera.aspect < .8 ? homeDirTall : homeDir, Math.max(12.4, (camera.aspect < .8 ? 16.2 : 17) / Math.max(camera.aspect, .42)))
let flight = null, focused = null, leaving = false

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
  notebook: { label: 'My CV', dot: true, lift: .04, view: v(.018, .56, .18), open: () => openPanel('notebook') },
  headphones: { label: 'My headphones', lift: .08, view: v(-.02, .5, .3), open: () => openPanel('none') },
  lamp: { label: 'Light switch', at: v(.2, 2.35, .1), act: () => { play('switch'); follow = false; const all = allFound() ? ['evening', 'day', 'sea'] : ['evening', 'day']; setMood(all[(all.indexOf(mood) + 1) % all.length]) } },
  leds: { label: 'LED colour', at: v(2.85, 2.72, 1.6), act: () => { play('led'); setLed(ledIndex + 1) } },
  notes: { label: 'Guestbook', dot: true, lift: 0, view: v(0, 0, 1.15), open: () => openPanel('guestbook') },
  cat: { label: 'Shh, sleeping', lift: .2, act: () => { if (kitty.pet()) play('purr'); else hush() } },
}
for (const key of Object.keys(items)) if (key.startsWith('poster-')) {
  const id = posters.find(p => p.image === key.slice(7))?.opens
  things[key] = { label: 'Poster', lift: 0, view: items[key].userData.wall === 'door' ? v(-2.1, 0, .25) : v(.2, 0, 1.6), open: () => openPanel(id ? 'project' : 'none', id) }
}

// the snorkel hunt: found ones are remembered on this device
const HIDDEN = Object.keys(items).filter(k => k.startsWith('snorkel-'))
let found = new Set()
try { found = new Set(JSON.parse(localStorage.getItem('snorkels') ?? '[]').filter(k => HIDDEN.includes(k))) } catch {}
const allFound = () => found.size === HIDDEN.length
const hunt = document.querySelector('#hunt')
const score = () => { hunt.textContent = allFound() ? `All ${HIDDEN.length} snorkels found! Try the light switch again.` : `Snorkels found: ${found.size} of ${HIDDEN.length}` }
score()
for (const key of HIDDEN) {
  if (found.has(key)) { items[key].visible = false; delete items[key]; continue }
  things[key] = { label: 'A snorkel!', lift: .1, act: () => {
    if (found.has(key)) return
    found.add(key); localStorage.setItem('snorkels', JSON.stringify([...found]))
    const t = things[key]; setHover(null); t.obj.visible = false; t.el.hidden = true; roots.splice(roots.indexOf(t.obj), 1); delete things[key]
    renderer.shadowMap.needsUpdate = dirty = true
    if (!calm) water.burst(t.obj.position)
    score(); play('pop')
    if (allFound()) { play('win'); follow = false; setMood('sea'); if (!calm) water.flood() }
  } }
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
// on small screens the dots sit too close together to tap, so the main things also get a row of buttons
const dock = document.querySelector('#dock')
for (const [key, text] of [['monitor', 'PC'], ['laptop', 'Music'], ['phone', 'Phone'], ['notebook', 'CV'], ['notes', 'Notes'], ['lamp', 'Lights']]) {
  const b = document.createElement('button')
  b.textContent = text; b.onclick = () => activate(things[key]); dock.append(b)
}
// invisible hit areas: the phone is small and the lamp is mostly gaps
// (never drawn: the raycaster finds invisible meshes too)
const hitMat = new THREE.MeshBasicMaterial()
for (const [key, w, h, d, y] of [['phone', .4, .16, .6, 0], ['lamp', .9, 1, .9, -.4], ['notes', .62, .42, .06, 0], ['cat', .4, .2, .36, .1], ...HIDDEN.filter(k => things[k]).map(k => [k, .2, .2, .16, .03])]) {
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
  play('tap')
  focused = t
  if (!history.state?.room) history.pushState({ room: true }, '') // so a phone's back button returns to the room
  setHover(null)
  document.body.classList.add('focused')
  const target = t.obj.getWorldPosition(v(0, 0, 0)).add(t.aim ?? v(0, 0, 0))
  const back = camera.aspect < 1 ? t.wide ?? 1.5 : 1
  fly(target.clone().addScaledVector(t.view, back), target, t.open)
}
function leave() {
  if (!focused || (flight && !flight.soft)) return
  const t = focused
  if (book.to) { book.to = 0; play('shut') }
  leaving = true
  closePanel()
  fly(homePos(), homeTarget.clone(), () => { focused = null; leaving = false; controls.enabled = true; document.body.classList.remove('focused'); t.el.focus({ preventScroll: true }); setHover(null) })
}
// The notebook: click it once to look at it, again to open it (and once more to skip the animation).
const book = { at: 0, to: 0 }
const touches = (e, t) => { ndc.set(e.clientX / width * 2 - 1, 1 - e.clientY / height * 2); ray.setFromCamera(ndc, camera); return ray.intersectObject(t.obj, true).length > 0 }
function openBook() {
  if (focused !== things.notebook || leaving) return
  if (book.to) { book.at = 1; showCv(); return }
  book.to = 1; play('open'); openPanel('none')
  const { position } = camera, target = controls.target.clone() // step back a little: the open book is three times as wide
  fly(target.clone().add(position.clone().sub(target).multiplyScalar(1.3)), target)
  flight.soft = true
}
function showCv() { things.notebook.obj.userData.open(1); renderer.shadowMap.needsUpdate = dirty = true; openPanel('cv') }
document.addEventListener('room:use', openBook)
document.addEventListener('room:beside', ({ detail: e }) => { if (focused === things.notebook && !(book.to && book.at === 1) && touches(e, focused)) openBook(); else leave() })
document.querySelector('#panel').addEventListener('pointermove', e => { if (focused === things.notebook && !(book.to && book.at === 1)) e.currentTarget.style.cursor = touches(e, focused) ? 'pointer' : '' })

document.addEventListener('room:close', leave)
addEventListener('popstate', () => { if (flight && !flight.soft && focused && !leaving) flight.done = leave; else leave() })
addEventListener('keydown', e => e.key === 'Escape' && leave())

const sound = document.querySelector('#sound')
const soundLabel = () => { sound.textContent = muted() ? 'Sound off' : 'Sound on'; sound.ariaPressed = String(!muted()) }
followSound(soundLabel)
sound.onclick = () => { setMuted(!muted()); if (muted()) kitty.pet(false); play('tap') }
soundLabel()

const ray = new THREE.Raycaster(), ndc = new THREE.Vector2()
const roots = Object.values(items)
function pick(e) {
  if (small) { // a finger is wide: the nearest dot wins
    const near = Object.values(things).filter(t => t.dot).map(t => { const r = t.el.getBoundingClientRect(); return [Math.hypot(r.x - e.clientX, r.y - e.clientY), t] }).sort((a, b) => a[0] - b[0])[0]
    if (near[0] < 26) return near[1]
  }
  ndc.set(e.clientX / width * 2 - 1, 1 - e.clientY / height * 2)
  ray.setFromCamera(ndc, camera)
  return ray.intersectObjects(roots, true)[0]?.object.userData.thing ?? null
}
let down = null
canvas.addEventListener('pointermove', e => { if (!focused && !e.buttons) setHover(pick(e)) })
canvas.addEventListener('pointerdown', e => { down = e.isPrimary ? [e.clientX, e.clientY] : null }) // a second finger means pinching, not tapping
canvas.addEventListener('pointerup', e => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > (e.pointerType === 'touch' ? 12 : 6)) return
  if (focused) return leave()
  const t = pick(e); if (t) activate(t)
})

/* ---------- loop ---------- */
let width = 0, height = 0
function resize() {
  const turned = canvas.clientWidth !== width // phones also resize when the address bar slides away: keep the view then
  width = canvas.clientWidth; height = canvas.clientHeight
  if (!width || !height) return
  renderer.setSize(width, height, false)
  composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(width, height)
  dirty = true
  camera.aspect = width / height
  camera.updateProjectionMatrix()
  const far = homePos().distanceTo(homeTarget)
  controls.minDistance = far * .5; controls.maxDistance = far * 1.25
  if (!focused && !flight && (turned || !small)) { camera.position.copy(homePos()); controls.target.copy(homeTarget); controls.update() }
}
addEventListener('resize', resize)
// phones drop the graphics of a page left in the background: relight when they come back
canvas.addEventListener('webglcontextrestored', () => { relight = true })
resize()

const proj = v(0, 0, 0), timer = new THREE.Timer(), seen = new THREE.Matrix4()
let lastDraw = 0
// The cat breathes and the curtain drifts. That means redrawing, so it runs at a low frame rate, and rests
// when a window is open or nobody has touched anything for a minute.
let lastTouch = 0, lastLife = 0, life = 0, living = false
for (const e of ['pointermove', 'pointerdown', 'keydown', 'wheel']) addEventListener(e, () => { lastTouch = performance.now() }, { passive: true })
function alive(now) {
  const bubbling = water.busy || mood === 'sea', gap = now - lastLife
  if (calm || (focused && !flight) || now - lastTouch > 60_000 || gap < (bubbling ? 30 : small ? 80 : 45)) return
  const dt = Math.min(gap / 1000, .1); lastLife = now; life += dt
  curtain.value = life; kitty.tick(life, dt); water.tick(life, dt)
  living = !dirty; dirty = true
}
// if a phone can't keep up while you look around, draw fewer pixels
let slow = 0, counted = 0, lastFrame = 0, drew = false
function pace(now) {
  const ms = now - lastFrame; lastFrame = now
  if (!small || !drew || ms > 250) return
  slow += ms
  if (++counted < 30) return
  const ratio = renderer.getPixelRatio()
  if (slow / counted > 28 && ratio > 1) { renderer.setPixelRatio(Math.max(1, ratio * .8)); resize() }
  slow = counted = 0
}
function frame(now) {
  timer.update(now)
  pace(now)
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
  if (book.at !== book.to) {
    book.at = calm ? book.to : Math.min(1, Math.max(0, book.at + dt * (book.to ? 1 / 2.8 : -1 / .9)))
    if (book.at === 1) showCv()
    else { things.notebook.obj.userData.open(book.at); renderer.shadowMap.needsUpdate = dirty = true }
  }

  for (const t of Object.values(things)) {
    if (t.key !== 'leds') { const to = hover === t ? 1.07 : 1; if (Math.abs(to - t.scale) > .001) dirty = renderer.shadowMap.needsUpdate = true; t.scale += (to - t.scale) * Math.min(1, dt * 14); t.obj.scale.setScalar(t.scale) }
    proj.copy(t.at).project(camera)
    t.el.style.transform = `translate(${(proj.x + 1) / 2 * width}px, ${(1 - proj.y) / 2 * height}px)`
  }
  camera.updateMatrixWorld()
  alive(now)
  if (!seen.equals(camera.matrixWorld)) { seen.copy(camera.matrixWorld); dirty = true }
  if (relight) { renderer.shadowMap.needsUpdate = true; bounce(); relight = false; dirty = true }
  drew = dirty && !living; living = false
  if (dirty || now - lastDraw > 1000) { composer.render(); dirty = false; lastDraw = now } // once a second anyway, for the clock
}
renderer.setAnimationLoop(frame)

// #phone, #laptop, #monitor in the address jump straight there
const start = things[location.hash.slice(1)]
if (start) activate(start)
document.body.classList.add('ready')
startMusic()
loadNotes()
if (import.meta.env.DEV) window.room = { THREE, camera, controls, things, setMood, activate, water, renderer } // for close-ups while developing

// Small sounds, made on the spot, except the cat: that is a real one called Whiskers, recorded by Adam Cuerden
// (public domain, commons.wikimedia.org/wiki/File:Whiskers'_purr_edit.ogg).
// They only play after something is clicked, and can be switched off.
import purrUrl from './assets/purr.mp3'
let ctx, off = localStorage.getItem('sound') === 'off'
export const muted = () => off
const followers = new Set()
export const followSound = fn => followers.add(fn)
export function setMuted(v) { off = v; localStorage.setItem('sound', v ? 'off' : 'on'); if (v) hush(); followers.forEach(fn => fn()) }

function start() {
  if (off) return null
  ctx ??= new (window.AudioContext || window.webkitAudioContext)()
  if (ctx.state === 'suspended') ctx.resume()
  return ctx.currentTime
}
function tone(at, freq, to, len, volume, type = 'sine') {
  const o = ctx.createOscillator(), g = ctx.createGain()
  o.type = type; o.frequency.setValueAtTime(freq, at); o.frequency.exponentialRampToValueAtTime(to, at + len)
  g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(volume, at + .006); g.gain.exponentialRampToValueAtTime(.0001, at + len)
  o.connect(g).connect(ctx.destination); o.start(at); o.stop(at + len + .02)
}
let hiss
function noise(at, len, freq, volume, q = 1) {
  if (!hiss) { hiss = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1 }
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain()
  s.buffer = hiss; s.loop = true; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q
  g.gain.setValueAtTime(volume, at); g.gain.exponentialRampToValueAtTime(.0001, at + len)
  s.connect(f).connect(g).connect(ctx.destination); s.start(at, Math.random()); s.stop(at + len)
  return g
}
let purrFile, purring, wanted = false // `wanted` turns false if the cat is clicked again before the file has loaded
export function hush() {
  wanted = false
  if (!purring) return
  const { s, g } = purring, t = ctx.currentTime; purring = null
  g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, .06); s.stop(t + .4)
}
async function purr() {
  wanted = true
  purrFile ??= fetch(purrUrl).then(r => r.arrayBuffer()).then(b => ctx.decodeAudioData(b))
  const buffer = await purrFile.catch(() => { purrFile = null })
  if (!buffer || !wanted || purring) return
  const s = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime + .02, len = 6.4
  const me = purring = { s, g }
  s.buffer = buffer; s.onended = () => { if (purring === me) purring = null }
  // start where the purring gets going and fade out before it stops
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.45, t + .25); g.gain.setValueAtTime(.45, t + len - .8); g.gain.linearRampToValueAtTime(0, t + len)
  s.connect(g).connect(ctx.destination); s.start(t, 2.2, len)
}
const make = {
  switch(t) { noise(t, .025, 2600, .5); noise(t + .05, .03, 1500, .35); tone(t + .05, 190, 120, .05, .12) },
  led(t) { tone(t, 520, 780, .12, .07, 'triangle') },
  tap(t) { noise(t, .02, 1900, .25); tone(t, 320, 240, .06, .06) },
  pop(t) { for (let i = 0; i < 5; i++) tone(t + i * .055, 380 + i * 90, 900 + i * 160, .08, .11) },
  win(t) { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(t + i * .11, f, f * 1.002, .5, .09, 'triangle')) },
  // the notebook: the band snaps off, then flap, cover and two pages
  open(t) { tone(t + .15, 170, 420, .16, .1, 'triangle'); tone(t + .3, 300, 150, .22, .07, 'triangle'); for (const [at, f, v] of [[.95, 700, .22], [1.4, 520, .26], [1.95, 2600, .2], [2.25, 3000, .2]]) noise(t + at, .28, f, v, .7) },
  shut(t) { noise(t + .1, .25, 2400, .16, .7); noise(t + .75, .09, 240, .6); tone(t + .75, 140, 70, .1, .16) },
  purr,
}
export function play(name) { const t = start(); if (t != null) make[name](t + .01) }

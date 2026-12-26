// Small sounds, made on the spot (no files). They only play after something is clicked, and can be switched off.
let ctx, off = localStorage.getItem('sound') === 'off'
export const muted = () => off
export function setMuted(v) { off = v; localStorage.setItem('sound', v ? 'off' : 'on') }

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
const make = {
  switch(t) { noise(t, .025, 2600, .5); noise(t + .05, .03, 1500, .35); tone(t + .05, 190, 120, .05, .12) },
  led(t) { tone(t, 520, 780, .12, .07, 'triangle') },
  tap(t) { noise(t, .02, 1900, .25); tone(t, 320, 240, .06, .06) },
  pop(t) { for (let i = 0; i < 5; i++) tone(t + i * .055, 380 + i * 90, 900 + i * 160, .08, .11) },
  win(t) { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(t + i * .11, f, f * 1.002, .5, .09, 'triangle')) },
  purr(t) { for (let i = 0; i < 52; i++) noise(t + i * .04, .038, 130 + (i % 26 < 13 ? 30 : 0), .55 * Math.sin(Math.PI * (i + .5) / 52), 1.4) },
}
export function play(name) { const t = start(); if (t != null) make[name](t + .01) }

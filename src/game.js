import { small } from './device.js'

// Bubble Dive: swim the maze, collect every pearl, dodge the jellyfish.
// Grab a big bubble and the jellyfish get scared for a few seconds, so you can catch them.
// # wall   . pearl   o bubble   P you   J jellyfish
const MAZE = [
  '###################',
  '#o.......#.......o#',
  '#.##.###.#.###.##.#',
  '#.................#',
  '#.##.#.#####.#.##.#',
  '#....#...#...#....#',
  '####.###.#.###.####',
  '#......#JJJ#......#',
  '#.##.#.#####.#.##.#',
  '#....#...P...#....#',
  '#.##.###.#.###.##.#',
  '#o..#.........#..o#',
  '##.#.#.#####.#.#.##',
  '#.................#',
  '###################',
]
const W = MAZE[0].length, H = MAZE.length
const DIRS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] }
const JELLY = ['#ff6fa8', '#b58cff', '#ffa24c']
const SCARED = 6

export function bubbleDive() {
  const canvas = document.createElement('canvas')
  canvas.tabIndex = 0
  canvas.className = 'game'
  canvas.ariaLabel = 'Bubble Dive game. Use the arrow keys or WASD to swim, or swipe.'
  const ctx = canvas.getContext('2d')
  const wrap = document.createElement('div')
  wrap.className = 'game-wrap'
  wrap.append(canvas)

  const wall = (x, y) => MAZE[y]?.[x] === '#' || MAZE[y]?.[x] === undefined
  let level, score = 0, best = +localStorage.getItem('bubbleDive.best') || 0, lives, pearls, you, jellies, scared, state, want, chain

  const find = ch => MAZE.flatMap((r, y) => [...r].map((c, x) => c === ch ? [x, y] : null)).filter(Boolean)
  const mob = ([x, y]) => ({ x, y, sx: x, sy: y, dx: 0, dy: 0, t: 0 })
  function resetPositions() {
    you = mob(find('P')[0])
    jellies = find('J').map((p, i) => ({ ...mob(p), color: JELLY[i % JELLY.length], wait: 1 + i * 2.5, dead: false }))
    scared = 0; want = null
  }
  function newLevel() {
    pearls = new Map()
    MAZE.forEach((r, y) => [...r].forEach((c, x) => (c === '.' || c === 'o') && pearls.set(x + ',' + y, c)))
    resetPositions()
  }
  function newGame() { level = 1; score = 0; lives = 3; newLevel(); state = 'ready' }
  newGame()

  // Move a creature `speed` tiles a second along the grid; `turn` picks a direction at each tile.
  function step(m, speed, dt, turn) {
    if (!m.dx && !m.dy) { turn(m); if (!m.dx && !m.dy) return }
    m.t += speed * dt
    while (m.t >= 1) {
      m.x += m.dx; m.y += m.dy; m.t -= 1
      arrive(m)
      const [dx, dy] = [m.dx, m.dy]
      turn(m)
      if (m.dx !== dx || m.dy !== dy) m.t = 0
      if (!m.dx && !m.dy) { m.t = 0; break }
    }
  }
  const open = (m, [dx, dy]) => !wall(m.x + dx, m.y + dy)
  function steerYou(m) {
    if (want && open(m, want)) [m.dx, m.dy] = want
    else if (!open(m, [m.dx, m.dy])) m.dx = m.dy = 0
  }
  function steerJelly(j) {
    const ways = [[0, -1], [-1, 0], [0, 1], [1, 0]].filter(d => open(j, d))
    const ahead = ways.filter(([dx, dy]) => dx !== -j.dx || dy !== -j.dy || (!j.dx && !j.dy))
    const pick = ahead.length ? ahead : ways
    const target = j.dead ? [j.sx, j.sy] : [you.x, you.y]
    const dist = ([dx, dy]) => Math.hypot(j.x + dx - target[0], j.y + dy - target[1])
    let d
    if (!j.dead && (scared > 0 || Math.random() < .2)) d = pick[Math.random() * pick.length | 0]
    else d = pick.reduce((a, b) => dist(a) <= dist(b) ? a : b)
    ;[j.dx, j.dy] = d ?? [0, 0]
  }
  function arrive(m) {
    if (m !== you) { if (m.dead && m.x === m.sx && m.y === m.sy) m.dead = false; return }
    const k = m.x + ',' + m.y, p = pearls.get(k)
    if (!p) return
    pearls.delete(k)
    score += p === 'o' ? 50 : 10
    if (p === 'o') { scared = SCARED; chain = 200 }
    if (!pearls.size) { level++; state = 'level'; setTimeout(() => { newLevel(); state = 'ready' }, 1400) }
  }
  const pos = m => [m.x + m.dx * m.t, m.y + m.dy * m.t]

  function update(dt) {
    if (state !== 'play') return
    const pace = 1 + (level - 1) * .12
    // turn around straight away instead of waiting for the next tile
    if (want && want[0] === -you.dx && want[1] === -you.dy && (you.dx || you.dy)) {
      you.x += you.dx; you.y += you.dy; you.dx = want[0]; you.dy = want[1]; you.t = 1 - you.t
    }
    step(you, 5.2 * pace, dt, steerYou)
    scared = Math.max(0, scared - dt)
    for (const j of jellies) {
      if (j.wait > 0) { j.wait -= dt; continue }
      step(j, (j.dead ? 9 : scared > 0 ? 2.8 : 4.3) * pace, dt, steerJelly)
      const [ax, ay] = pos(you), [bx, by] = pos(j)
      if (j.dead || Math.hypot(ax - bx, ay - by) > .6) continue
      if (scared > 0) { j.dead = true; score += chain; chain *= 2 }
      else if (--lives > 0) { state = 'hit'; setTimeout(() => { resetPositions(); state = 'ready' }, 1200) }
      else { state = 'over' }
      break
    }
    if (score > best) { best = score; localStorage.setItem('bubbleDive.best', best) }
  }

  /* ---------- drawing ---------- */
  let tile = 20, ox = 0, oy = 0, time = 0
  function fit() {
    const r = wrap.getBoundingClientRect(), dpr = Math.min(devicePixelRatio, 2)
    tile = Math.max(8, Math.floor(Math.min(r.width / W, (r.height - 40) / H)))
    canvas.width = W * tile * dpr; canvas.height = (H * tile + 40) * dpr
    canvas.style.width = W * tile + 'px'; canvas.style.height = H * tile + 40 + 'px'
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ox = 0; oy = 40
  }
  const ro = new ResizeObserver(fit); ro.observe(wrap)

  function draw() {
    const T = tile, w = W * T
    ctx.fillStyle = '#062a43'; ctx.fillRect(0, 0, w, H * T + 40)
    // header
    ctx.fillStyle = '#f7ecd8'; ctx.font = `700 ${Math.min(18, T * .8)}px "Bricolage Grotesque Variable", sans-serif`; ctx.textBaseline = 'middle'
    ctx.textAlign = 'left'; ctx.fillText(`Score ${score}`, 10, 20)
    ctx.textAlign = 'center'; ctx.fillText(`Level ${level}  ·  Best ${best}`, w / 2, 20)
    ctx.textAlign = 'right'; ctx.fillText('♥'.repeat(Math.max(lives, 0)), w - 10, 20)
    ctx.save(); ctx.translate(ox, oy)
    // rocks
    ctx.fillStyle = '#1b7b86'
    MAZE.forEach((r, y) => [...r].forEach((c, x) => {
      if (c !== '#') return
      ctx.beginPath(); ctx.roundRect(x * T + 1, y * T + 1, T - 2, T - 2, T * .3); ctx.fill()
    }))
    // pearls and bubbles
    for (const [k, p] of pearls) {
      const [x, y] = k.split(',').map(Number), cx = (x + .5) * T, cy = (y + .5) * T
      ctx.beginPath()
      if (p === '.') { ctx.fillStyle = '#fff6e6'; ctx.arc(cx, cy, T * .1, 0, 7); ctx.fill() }
      else { ctx.strokeStyle = '#bff3ff'; ctx.lineWidth = 2; ctx.arc(cx, cy, T * (.28 + Math.sin(time * 5) * .04), 0, 7); ctx.stroke() }
    }
    // jellyfish
    for (const j of jellies) {
      const [x, y] = pos(j), cx = (x + .5) * T, cy = (y + .45) * T, r = T * .4
      const blink = scared > 0 && scared < 1.5 && Math.floor(time * 8) % 2
      ctx.fillStyle = j.dead ? 'transparent' : scared > 0 ? (blink ? '#ffffff' : '#7fb6ff') : j.color
      ctx.strokeStyle = j.dead ? '#ffffff88' : ctx.fillStyle; ctx.lineWidth = Math.max(1.5, T * .08); ctx.lineCap = 'round'
      if (!j.dead) { ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI, 0); ctx.closePath(); ctx.fill() }
      for (let i = 0; i < 4; i++) {
        const tx = cx - r * .75 + i * r * .5
        ctx.beginPath(); ctx.moveTo(tx, cy)
        ctx.quadraticCurveTo(tx + Math.sin(time * 8 + i) * T * .12, cy + T * .25, tx, cy + T * .45); ctx.stroke()
      }
      ctx.fillStyle = '#062a43'
      ctx.beginPath(); ctx.arc(cx - r * .35, cy - r * .3, T * .06, 0, 7); ctx.arc(cx + r * .35, cy - r * .3, T * .06, 0, 7); ctx.fill()
    }
    // you: a snorkeler
    const [yx, yy] = pos(you), cx = (yx + .5) * T, cy = (yy + .5) * T
    const face = you.dx || you.dy ? Math.atan2(you.dy, you.dx) : 0
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(face)
    ctx.fillStyle = '#ffc45e'; ctx.beginPath(); ctx.arc(0, 0, T * .4, 0, 7); ctx.fill()
    ctx.fillStyle = '#1f6fe0'; ctx.beginPath(); ctx.roundRect(T * .02, -T * .2, T * .3, T * .22, T * .08); ctx.fill()
    ctx.fillStyle = '#bff3ff'; ctx.beginPath(); ctx.roundRect(T * .07, -T * .16, T * .2, T * .14, T * .05); ctx.fill()
    ctx.strokeStyle = '#ff6a3d'; ctx.lineWidth = Math.max(2, T * .09)
    ctx.beginPath(); ctx.moveTo(-T * .05, -T * .3); ctx.lineTo(-T * .05, -T * .55); ctx.stroke()
    ctx.restore()
    ctx.restore()
    // messages
    const msg = { ready: small ? 'Swipe to start' : 'Press an arrow key or swipe to start', hit: 'Ouch!', level: 'Level cleared!', over: small ? 'Game over: tap to retry' : 'Game over: press Space or tap to retry' }[state]
    if (msg) {
      ctx.font = `800 ${Math.min(22, T)}px "Bricolage Grotesque Variable", sans-serif`; ctx.textAlign = 'center'
      const mw = ctx.measureText(msg).width + 32, my = oy + 9.5 * T
      ctx.fillStyle = '#f7ecd8'; ctx.strokeStyle = '#2b161c'; ctx.lineWidth = 3
      ctx.beginPath(); ctx.roundRect(w / 2 - mw / 2, my - T * .9, mw, T * 1.8, 12); ctx.fill(); ctx.stroke()
      ctx.fillStyle = '#2b161c'; ctx.fillText(msg, w / 2, my)
    }
  }

  /* ---------- input ---------- */
  const go = d => { want = d; if (state === 'ready') state = 'play' }
  canvas.addEventListener('keydown', e => {
    const d = DIRS[e.key] ?? DIRS[e.key.toLowerCase()]
    if (d) { e.preventDefault(); go(d) }
    else if ((e.key === ' ' || e.key === 'Enter') && state === 'over') { e.preventDefault(); newGame() }
  })
  let touch = null
  // swipes count while the finger is still moving, anywhere in the window, so one long drag can take several turns
  wrap.addEventListener('pointerdown', e => { if (!e.isPrimary) return; e.preventDefault(); canvas.focus(); touch = [e.clientX, e.clientY]; if (state === 'over') newGame() })
  wrap.addEventListener('pointermove', e => {
    if (!touch || !e.isPrimary) return
    const dx = e.clientX - touch[0], dy = e.clientY - touch[1]
    if (Math.hypot(dx, dy) < 18) return
    touch = [e.clientX, e.clientY]
    go(Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)])
  })
  for (const end of ['pointerup', 'pointercancel']) wrap.addEventListener(end, () => { touch = null })
  wrap.style.touchAction = 'none'

  // Runs while the window is open, and stops by itself once it's gone.
  let last = performance.now()
  requestAnimationFrame(function frame(now) {
    if (!wrap.isConnected && time > 0) { ro.disconnect(); return }
    const dt = Math.min((now - last) / 1000, .05); last = now; time += dt
    update(dt); draw()
    requestAnimationFrame(frame)
  })
  return wrap
}

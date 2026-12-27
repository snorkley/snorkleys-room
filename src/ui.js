import { site, about, work, projects, phoneApps, browser, game } from './config.js'
import { guestbookView } from './guestbook.js'
import { bubbleDive } from './game.js'
import { musicView } from './music.js'
import cvText from './cv.html?raw'

const panel = document.querySelector('#panel')
const close = () => document.dispatchEvent(new Event('room:close'))
const h = (tag, props = {}, ...kids) => {
  const { class: cls, ...rest } = props
  const e = Object.assign(document.createElement(tag), rest)
  if (cls) e.className = cls
  e.append(...kids.filter(Boolean))
  return e
}
const clock = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
const icon = p => {
  if (p.icon) return h('i', { class: 'icon pic' }, h('img', { src: p.icon, alt: '' }))
  const i = h('i', { class: 'icon', textContent: p.glyph }); i.style.background = p.color; return i
}
const link = p => p.url && h('a', { href: p.url, target: '_blank', rel: 'noopener', class: 'open', textContent: 'Open in a new tab' })
// Sites that can't be embedded (yet) show a screenshot that links to the real thing.
const site_ = (p, size) => !p.embed && !p.shots ? card(p) : live(p, size)
const live = (p, size) => !p.embed
  ? h('a', { href: p.url, target: '_blank', rel: 'noopener', class: 'shot' }, h('img', { src: p.shots[size], alt: p.name + ' home page' }), h('b', { textContent: 'Open ' + p.name }))
  : h('iframe', { src: p.url, title: p.name })
const card = p => h('div', { class: 'card' }, icon(p), h('h2', { textContent: p.name }), h('p', { textContent: p.text }), link(p))
// one entry in the Projects window
const entry = p => h('article', { class: 'entry' },
  h('header', {}, icon(p), h('div', {}, h('h2', { textContent: p.name }), h('p', { textContent: p.text }))),
  h('p', { textContent: p.notes.about }), h('h3', { textContent: 'The hard part' }), h('p', { textContent: p.notes.hard }),
  h('ul', { class: 'tools', ariaLabel: 'Made with' }, ...p.notes.tools.map(textContent => h('li', { textContent }))), link(p))
const back = () => h('button', { class: 'back', onclick: close, textContent: 'Back to the room' })

// how wide this browser draws a scrollbar (0 where scrollbars float over the page, like on phones and Macs)
let barWidth
const scrollbarWidth = () => {
  if (barWidth == null) {
    const probe = h('div', { style: 'position:absolute;top:-99px;width:60px;height:60px;overflow:scroll' })
    document.body.append(probe); barWidth = probe.offsetWidth - probe.clientWidth; probe.remove()
  }
  return barWidth
}

const views = {
  phone() {
    const screen = h('div', { class: 'screen' })
    const home = () => screen.replaceChildren(
      h('time', { textContent: clock() }),
      h('div', { class: 'apps' }, ...phoneApps.map(k => { const p = projects[k]; return h('button', { onclick: () => app(p) }, icon(p), p.name) })))
    const app = p => {
      screen.replaceChildren(p.url ? site_(p, 'phone') : card(p), h('button', { class: 'homebar', onclick: home, ariaLabel: 'Phone home screen' }))
      // apps on a phone have no scrollbar: make the site a bit wider than the screen so its scrollbar is cut off
      const frame = screen.querySelector('iframe')
      if (frame) frame.style.width = `calc(100% + ${scrollbarWidth()}px)`
    }
    home()
    return h('div', { class: 'phone' }, screen)
  },
  monitor() {
    const desk = h('div', { class: 'desk' })
    // Each icon opens a window; clicking an icon again brings its window to the front.
    let z = 1
    const wins = new Map() // key -> window element
    const front = w => { w.style.zIndex = ++z }
    const frame = (key, barKids, ...body) => {
      const win = h('div', { class: 'window', onpointerdown: () => front(win) })
      const shut = h('button', { class: 'shut', textContent: '✕', ariaLabel: 'Close this window', onclick: () => { win.remove(); wins.delete(key) } })
      win.append(h('div', { class: 'bar' }, ...barKids, shut), ...body)
      wins.set(key, win)
      return win
    }
    const open = (key, make) => {
      const win = wins.get(key) ?? make()
      if (!win.isConnected) desk.append(win)
      front(win)
      ;(win.querySelector('[role=tab][aria-selected=true], canvas') ?? win.querySelector('.shut')).focus({ preventScroll: true })
    }
    const plain = (key, p, ...body) => frame(key, [h('span', { class: 'title', textContent: p.name })], ...body)

    // The browser: one tab per project in browser.tabs
    const makeBrowser = () => {
      const tabs = new Map() // key -> { tab, label, page, p }
      const strip = h('div', { class: 'tabs', role: 'tablist' })
      const addr = h('div', { class: 'addr' })
      const pages = h('div', { class: 'pages' })
      const win = frame('browser', [strip], addr, pages)
      const pick = key => {
        for (const [k, t] of tabs) { const on = k === key; t.tab.classList.toggle('on', on); t.label.ariaSelected = on; t.page.hidden = !on }
        const { p } = tabs.get(key)
        addr.replaceChildren(h('span', { textContent: p.url ? p.url.replace(/^https?:\/\//, '') : site.title + ' / ' + p.name.toLowerCase() }), link(p) || '')
      }
      const shut = key => {
        const keys = [...tabs.keys()], i = keys.indexOf(key), t = tabs.get(key)
        t.tab.remove(); t.page.remove(); tabs.delete(key)
        if (!tabs.size) { win.remove(); wins.delete('browser'); return }
        if (t.tab.classList.contains('on')) pick(keys[i + 1] ?? keys[i - 1])
      }
      for (const key of browser.tabs) {
        const p = projects[key]
        const label = h('button', { role: 'tab', onclick: () => pick(key) }, icon(p), h('span', { textContent: p.name }))
        const tab = h('div', { class: 'tab' }, label, h('button', { class: 'x', textContent: '✕', ariaLabel: `Close ${p.name} tab`, onclick: () => shut(key) }))
        const page = h('div', { class: 'page' }, p.url ? site_(p, innerWidth < 700 ? 'phone' : 'laptop') : card(p))
        tabs.set(key, { tab, label, page, p })
        strip.append(tab); pages.append(page)
      }
      pick(browser.tabs[0])
      return win
    }

    const app = (p, onclick) => h('button', { onclick }, icon(p), p.name)
    desk.append(h('div', { class: 'icons' },
      app(about, () => open('about', () => plain('about', about, h('div', { class: 'card about' }, h('h2', { textContent: about.name }), ...site.about.map(textContent => h('p', { textContent })))))),
      app(work, () => open('work', () => plain('work', work, h('div', { class: 'card about entries' }, ...work.list.map(k => entry(projects[k])))))),
      app(browser, () => open('browser', makeBrowser)),
      app(game, () => open('game', () => plain('game', game, bubbleDive())))))
    return h('div', { class: 'pc' }, desk, h('div', { class: 'taskbar' }, h('time', { textContent: clock() })))
  },
  music: musicView,
  guestbook: guestbookView,
  // looking at the shut notebook, then the CV inside it
  notebook: () => h('button', { class: 'back', textContent: 'Open my CV', onclick: () => document.dispatchEvent(new Event('room:use')) }),
  cv() {
    const page = h('article', { tabIndex: 0, ariaLabel: 'My CV', innerHTML: cvText })
    page.querySelector('p').after(h('a', { class: 'pdf', href: '/abdullah-ossama-cv.pdf', target: '_blank', textContent: 'Open as a PDF' }))
    return h('div', { class: 'cv' }, page)
  },
  project: id => card(projects[id]),
  none: () => null,
}

export function openPanel(kind, id) {
  panel.dataset.kind = kind
  panel.style.cursor = ''
  const content = views[kind](id)
  const b = back()
  panel.replaceChildren(...[content, b].filter(Boolean))
  panel.hidden = false
  b.focus({ preventScroll: true })
}
export function closePanel() { panel.hidden = true; panel.replaceChildren() }
// main.js decides what a click beside the window hits: usually it just closes
panel.addEventListener('click', e => e.target === panel && document.dispatchEvent(new CustomEvent('room:beside', { detail: e })))

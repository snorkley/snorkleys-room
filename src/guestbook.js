// The guestbook: sticky notes on the wall, and the panel where visitors read them and leave their own.
// api/notes.js stores them; `npm run notes` approves or removes them.
export const NOTE_COLORS = ['#ffe07a', '#ffb3ba', '#b5e3c6', '#b4d6f5']

let notes = null, loading // null until the server has answered
const followers = new Set()
export const followNotes = fn => { followers.add(fn); if (notes) fn(notes) }
export function loadNotes() {
  return loading ??= fetch('/api/notes').then(r => r.ok ? r.json() : Promise.reject()).then(list => {
    notes = Array.isArray(list) ? list : []; followers.forEach(fn => fn(notes)); return notes
  }).catch(() => { loading = null; return null })
}
const mine = [] // left during this visit, still waiting to be read

const h = (tag, props = {}, ...kids) => { const { class: cls, ...rest } = props, e = Object.assign(document.createElement(tag), rest); if (cls) e.className = cls; e.append(...kids.filter(Boolean)); return e }
function sticky(n, i, waiting) {
  const e = h('li', { class: 'sticky' }, h('p', { textContent: n.text, dir: 'auto' }), h('b', { textContent: n.name || 'Someone', dir: 'auto' }), waiting && h('small', { textContent: 'Only you can see this until snorkley reads it' }))
  e.style.background = NOTE_COLORS[n.color] ?? NOTE_COLORS[0]; e.style.rotate = [-1.6, 1.1, -.6, 1.8][i % 4] + 'deg'
  return e
}

export function guestbookView() {
  const wall = h('ul', { class: 'stickies' }), status = h('p', { class: 'wall-status', role: 'status', textContent: 'Fetching the notes…' })
  const show = list => {
    wall.replaceChildren(...mine.map((n, i) => sticky(n, i, true)), ...(list ?? []).map((n, i) => sticky(n, i)))
    status.textContent = list ? (list.length || mine.length ? '' : 'No notes yet. Yours could be the first.') : "The notes couldn't be loaded. Check your connection and try again."
    status.hidden = !status.textContent
  }
  loadNotes().then(show)

  let color = 0
  const text = h('textarea', { id: 'note-text', maxLength: 140, rows: 3, required: true, dir: 'auto' }), name = h('input', { id: 'note-name', maxLength: 24, autocomplete: 'nickname', dir: 'auto' })
  const left = h('small', { textContent: '140 left' }), trap = h('input', { class: 'trap', name: 'website', tabIndex: -1, autocomplete: 'off', ariaHidden: 'true' })
  text.style.background = NOTE_COLORS[0]
  text.oninput = () => { left.textContent = 140 - text.value.length + ' left' }
  const swatches = ['Yellow', 'Pink', 'Green', 'Blue'].map((label, i) => {
    const b = h('button', { type: 'button', class: 'swatch', ariaLabel: label + ' note', ariaPressed: String(!i), onclick: () => { color = i; text.style.background = NOTE_COLORS[i]; swatches.forEach((s, k) => { s.ariaPressed = String(k === i) }) } })
    b.style.background = NOTE_COLORS[i]; return b
  })
  const result = h('p', { class: 'result', role: 'status' }), send = h('button', { class: 'back send', textContent: 'Stick it on the wall' })
  const form = h('form', { class: 'note-form' }, h('label', { htmlFor: 'note-text', textContent: 'Your note' }), text, h('div', { class: 'note-row' }, h('div', { class: 'swatches' }, ...swatches), left),
    h('label', { htmlFor: 'note-name', textContent: 'Your name (optional)' }), name, trap, send, result)
  form.onsubmit = async e => {
    e.preventDefault()
    const note = { text: text.value.trim(), name: name.value.trim(), color }
    if (!note.text) { result.textContent = 'Write something first.'; return }
    send.disabled = true; result.textContent = 'Sending…'
    try {
      const r = await fetch('/api/notes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...note, website: trap.value }) })
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).message)
      mine.unshift(note); show(notes); text.value = ''; text.oninput()
      result.textContent = 'Thanks! It goes on the wall once snorkley has read it.'
    } catch (err) { result.textContent = err.message && !(err instanceof TypeError) ? err.message : "It didn't send. Check your connection and try again." }
    send.disabled = false
  }
  return h('div', { class: 'guestbook' }, h('div', { class: 'wall' }, h('h2', { textContent: 'Notes on my wall' }), status, wall), form)
}

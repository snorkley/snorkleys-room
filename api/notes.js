// The guestbook. GET gives the notes on the wall; POST leaves a new one.
// New notes wait in pending/ until they are approved with `npm run notes`, so nothing shows up unread.
import { get, put } from '@vercel/blob'

const say = (status, message) => Response.json({ message }, { status })

export async function GET() {
  try {
    const file = await get('wall.json', { access: 'private', useCache: false })
    const notes = file ? await new Response(file.stream).json() : []
    return Response.json(notes, { headers: { 'Cache-Control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' } })
  } catch (e) {
    console.error(e)
    return say(503, 'The guestbook is not answering right now.')
  }
}

// at most 3 notes in 10 minutes from one address (kept in memory only, never saved)
const recent = new Map()
function tooMany(ip) {
  const now = Date.now(), mine = (recent.get(ip) ?? []).filter(t => now - t < 600_000)
  if (mine.length >= 3) return true
  if (recent.size > 5000) recent.clear()
  recent.set(ip, [...mine, now])
  return false
}
// one line of plain text: no control or text-direction characters
const clean = s => typeof s === 'string' ? s.replace(/[\p{Cc}\p{Zl}\p{Zp}\u202a-\u202e\u2066-\u2069]+/gu, ' ').replace(/\s+/g, ' ').trim() : ''

export async function POST(request) {
  const origin = request.headers.get('origin')
  let from = ''
  try { from = new URL(origin).host } catch {}
  if (from !== request.headers.get('host') && origin !== 'http://localhost:5173') return say(403, 'Notes can only be left from the room.')

  const raw = await request.text()
  if (raw.length > 2000) return say(413, 'That note is too long.')
  let body
  try { body = JSON.parse(raw) } catch { return say(400, 'That note could not be read.') }
  if (!body || typeof body !== 'object') return say(400, 'That note could not be read.')
  if (body.website) return Response.json({ ok: true }) // a hidden field people never see: only bots fill it in

  const name = clean(body.name), text = clean(body.text), color = Number.isInteger(body.color) && body.color >= 0 && body.color < 4 ? body.color : 0
  if (!text) return say(400, 'Write something first.')
  if ([...text].length > 140 || [...name].length > 24) return say(400, 'That note is too long.')
  if (/https?:|www\.|\b[\w-]+\.(com|net|org|ru|xyz|io|app|shop|site|top)\b/i.test(text + ' ' + name)) return say(400, 'Links are not allowed on notes.')
  if (tooMany(request.headers.get('x-real-ip') ?? 'unknown')) return say(429, 'That is a lot of notes. Try again in a few minutes.')

  try {
    const id = Date.now() + '-' + crypto.randomUUID().slice(0, 8)
    await put(`pending/${id}.json`, JSON.stringify({ id, name, text, color, at: new Date().toISOString() }), { access: 'private', contentType: 'application/json' })
    return Response.json({ ok: true })
  } catch (e) {
    console.error(e)
    return say(503, 'The note could not be saved. Try again later.')
  }
}

// Read new guestbook notes and decide what goes on the wall:  npm run notes
import { createInterface } from 'node:readline/promises'
import { stripVTControlCharacters } from 'node:util'
import { list, get, put, del } from '@vercel/blob'

const read = async path => { const f = await get(path, { access: 'private', useCache: false }); return f ? new Response(f.stream).json() : null }
const save = wall => put('wall.json', JSON.stringify(wall.slice(0, 200)), { access: 'private', contentType: 'application/json', allowOverwrite: true, cacheControlMaxAge: 60 })
const line = n => stripVTControlCharacters(`"${n.text}"  by ${n.name || 'someone'}, ${n.at.slice(0, 10)}`)
const rl = createInterface({ input: process.stdin, output: process.stdout })

let wall = await read('wall.json') ?? []
const { blobs } = await list({ prefix: 'pending/' })
console.log(blobs.length ? `\n${blobs.length} new note(s):` : '\nNo new notes.')
for (const b of blobs) {
  const note = await read(b.pathname)
  if (!note) continue
  console.log('\n  ' + line(note))
  const a = (await rl.question('  Put it on the wall? y = yes, d = delete it, Enter = decide later: ')).trim().toLowerCase()
  if (a === 'y') { if (!wall.some(n => n.id === note.id)) wall = [note, ...wall]; await save(wall); await del(b.pathname) }
  if (a === 'd') await del(b.pathname)
}
while (wall.length) {
  console.log('\nOn the wall now:'); wall.forEach((n, i) => console.log(`  ${i + 1}. ${line(n)}`))
  const k = +(await rl.question('\nType a number to take that note down, or press Enter to finish: '))
  if (!Number.isInteger(k) || !wall[k - 1]) break
  wall.splice(k - 1, 1); await save(wall)
}
rl.close()
console.log('\nDone. The site shows changes within a minute or two.')

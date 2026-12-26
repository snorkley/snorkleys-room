// Everything you'll want to change lives here.
import snorktaskIcon from '../posters/Gemini_Generated_Image_3883d83c433cf8af.jpeg'

export const site = {
  title: "snorkley's room",
  hint: 'Drag to look around. Click my stuff.',
  hintTouch: 'Drag to look around, pinch to zoom. Tap my stuff.',
  // one string per paragraph
  about: [
    "My name is Abdullah. I'm a 21-year-old undergrad at the GIU in Egypt, and I like making stuff on computers, mostly websites.",
    "I made SnorkTask, a task and study planner, and Marsa, a concept clothing store. Then I turned my own room into this site. More coming soon.",
  ],
}

// The Projects window on the PC. Each one shows the project's text and `notes` from the list below.
export const work = { name: 'Projects', color: '#b8651b', glyph: '★', list: ['snorktask', 'marsa', 'room'] }

export const about = { name: 'About me', color: '#8c1f2e', glyph: '☺' }

// To add a site: copy a block, change it, then add its name to browser.tabs and/or phoneApps below.
// `url` opens the real site in a window. Leave it out for a text card.
// `embed: true` runs the live site in the window; the site has to allow being shown inside this one.
// Without it you get a card with a link (or `shots`, screenshots from public/).
export const projects = {
  snorktask: {
    name: 'SnorkTask',
    color: '#1f6fe0',
    glyph: '✓',
    icon: snorktaskIcon, // a picture to show instead of the glyph (import it at the top)
    text: 'Keeps your team\'s projects on one calm board: who is doing what, what is running late, and what is finished.',
    url: 'https://snorktask.vercel.app',
    // SnorkTask only allows addresses listed under frame-ancestors in its vercel.json and securityHeaders.js
    embed: true,
    shots: { phone: 'snorktask-phone.png', laptop: 'snorktask-laptop.png' },
    notes: {
      about: 'It started as a team project for a software testing course at university, and I kept building it into a public site. It has boards, projects, reminders on your phone and a study planner for lectures and exams.',
      hard: 'Keeping data. The database was a file, and the hosting threw files away, so everything people saved could vanish. I moved it to a hosted database that lives outside the site.',
      tools: ['JavaScript', 'Node.js', 'Express', 'Turso', 'Jest', 'Playwright'],
    },
  },
  marsa: {
    name: 'Marsa',
    color: '#11263a',
    glyph: 'M',
    text: 'A concept clothing store with jackets, denim and knitwear for women and men.',
    url: 'https://marsa-store.vercel.app',
    embed: true,
    notes: {
      about: 'You can browse, filter, search, save items and fill a bag. One settings file holds the name, colours, photos and products, so the same store can be re-branded for someone else.',
      hard: 'The opening: a leather jacket that moves in the wind, unzips and opens onto the page. It is drawn by code as it plays, so there is no video to download.',
      tools: ['HTML', 'CSS', 'JavaScript', 'WebGL'],
    },
  },
  // only in the Projects window
  room: {
    name: 'This room',
    color: '#8c1f2e',
    glyph: '⌂',
    text: 'My real bedroom, rebuilt in 3D from photos.',
    notes: {
      about: 'The furniture, fabrics and wood grain are all made by code. The daylight and the lamps follow your clock.',
      hard: 'Making it run on phones. They get lighter shadows and smaller pictures, and the room only redraws when something changes.',
      tools: ['Three.js', 'JavaScript', 'Vite', 'Vercel'],
    },
  },
}

export const phoneApps = ['snorktask', 'marsa']   // icons on the phone
// The PC's main screen has three icons: About me, the Browser and the game.
// Each name in `tabs` opens as a tab in the Browser, in this order.
export const browser = { name: 'Browser', color: '#2f7d5b', glyph: '◍', tabs: ['snorktask', 'marsa'] }
export const game = { name: 'Bubble Dive', color: '#0d7f95', glyph: '●' }
// The laptop shows src/assets/laptop-screen.jpg

// The laptop's music player plays every audio file in the music/ folder.
// List a song here to set its title, artist and cover picture (file names from music/), and the play order.
// Songs left out still play, named after their file; a picture named like the song becomes its cover.
export const playlist = { name: "snorkley's mix", by: 'Abdullah' }
export const songs = [
  { file: 'Tame Impala - Borderline (Official Audio).mp3', title: 'Borderline', artist: 'Tame Impala', cover: 'borderline.jfif' },
  { file: 'Cairokee - Nesena كايروكي - نسينا.mp3', title: 'Nesena', artist: 'Cairokee', cover: 'nesena.jpg' },
  { file: 'TUL8TE, Saint Levant - Nano I تووليت، ساينت ليفانت - نانو (Official Music Video).mp3', title: 'Nano', artist: 'TUL8TE, Saint Levant', cover: 'nano.jfif' },
  { file: 'SHOFT KALAM - MARWAN PABLO x LEGE-CY x HATEM BAS شُفت كلام - مروان بابلو و ليجي-سي و حاتم بس.mp3', title: 'Shoft Kalam', artist: 'Marwan Pablo, Lege-Cy, Hatem Bas', cover: 'shoft kalam.jfif' },
]

// Pictures live in the posters/ folder; `image` is the file name without .jpg.
// Metres: `up` is the height of the middle, `along` slides it along the wall.
// Add `opens: 'snorktask'` to make a poster open one of the projects above.
export const posters = [
  { image: 'snoopy', wall: 'door', along: -1.5, up: 1.93, height: .92, tilt: -.015 },
  { image: 'kirby', wall: 'door', along: -.27, up: 1.9, height: .9 },
  { image: 'monster', wall: 'door', along: .93, up: 1.92, height: .88, tilt: .02 },
  { image: 'domo', wall: 'window', along: -1.82, up: 2.08, height: .64, tilt: -.02 },
]

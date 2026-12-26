// While developing, the guestbook talks to the live site (Vite doesn't run the api folder).
export default { server: { proxy: { '/api': { target: 'https://snorkleys-room.vercel.app', changeOrigin: true } } } }

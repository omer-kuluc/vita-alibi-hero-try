// The two holidays. Each has a page of its own, in the colour its parchment
// turns to beside the mp3 player. Case is deliberate: Cinzel Decorative keeps
// its swash capitals in the uppercase slots.
export const HOLIDAYS = {
  somnium: {
    title: 'Somnium',
    kind: 'a dream',
    text: 'A holiday inside a dream. This universe is still being dreamt up.',
    ground: '#5a3f88',
    // a picture behind the page; its words are then set at the top, in the sky
    image: '/images/somnium.webp',
    // the page is all picture: it is unrolled over the cream of the page it
    // was picked on, with no ground of its own showing on the way
    roll: '#ffe3b3',
  },
  fabula: {
    title: 'Fabula',
    kind: 'a fairy tale',
    text: 'A holiday inside a fairy tale. This story is still being written.',
    ground: '#f1652f',
  },
}

// The ground of the main page, for the way back.
export const HOME_GROUND = '#ffe3b3'

// A page's picture, fetched and decoded before the page is opened. Left to
// load when the page is put in, a large picture arrives after the words do:
// it has to be downloaded and then decoded, and neither starts until the
// page asks for it. Each is kept, so the work is done once.
const pictures = {}

/** Resolves when that holiday's picture is ready to be shown (or it has none). */
export function pictureReady(name) {
  const src = HOLIDAYS[name]?.image
  if (!src) return Promise.resolve()
  if (!pictures[name]) {
    const image = new Image()
    image.src = src
    pictures[name] = { image, ready: image.decode().catch(() => {}) }
  }
  return pictures[name].ready
}

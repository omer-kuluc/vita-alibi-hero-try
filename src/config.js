// Facts about the hero video that layout and animation both depend on.
export const VIDEO = {
  // Still frames of public/images/hero-video.mp4 (npm run video:encode).
  frames: 125,
  frameSrc: (index) => `/images/hero-frames/frame-${String(index + 1).padStart(3, '0')}.webp`,
  width: 576,
  height: 688,
  // Position (0..1 of the frame) of the drop in the final frame that the
  // scrolling drop takes over from.
  drop: { x: 0.412, y: 0.511 },
  // Share of the frame width, at each edge, that is stretched sideways to
  // fill the space beside the video on wide screens.
  edgeStrip: 0.05,
}

// One note per bend of the ribbon, in order.
export const NOTES = [
  'Vita Alibi is a service that offers you a holiday in an alternate universe, one woven from fairy tales and dreams.',
  'Our lives are made of roads we are always compelled to keep moving along.',
  'And the route those roads take is shaped by the choices we make at every crossroads.',
  'And we make all of these choices while our time is swiftly running out.',
]

// The two notes beside the mp3 player. Dreams and fairy tales are two
// separate holidays: the second note offers one or the other.
export const PLAYER_NOTES = [
  "With Vita Alibi you can step away, if only for a little while, from all of life's rush of choices.",
  'Only one choice will remain: a holiday inside a dream or a fairy tale.',
]

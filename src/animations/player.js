import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { scrub } from '../lib/scroll'
import { createNoteTimeline } from './note'

const clamp = gsap.utils.clamp
const mix = (a, b, t) => a + (b - a) * t

// At which point of the scene each note opens.
const NOTE_AT = [0.62, 0.78]
// From here on the player is playing: its display runs.
const PLAYING_AT = 0.555

/**
 * Where the ink of a capital O sits inside its line box, so an earbud can be
 * laid exactly over the letter it grows out of.
 */
function measureO(style) {
  const size = parseFloat(style.fontSize)
  const ctx = document.createElement('canvas').getContext('2d')
  ctx.font = `${style.fontWeight} ${size}px ${style.fontFamily}`
  const m = ctx.measureText('O')
  // line-height is 1: the font's own ascent and descent are centred in it
  const baseline = (size - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent
  return {
    size,
    x: (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2,
    y: baseline - (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2,
    radius: (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) / 2,
  }
}

/**
 * The scene after CHOOSE, driven by scroll. Positions on the timeline are
 * fractions of its whole distance: one screen in which CHOOSE scrolls away,
 * then the scene itself.
 *
 *   0.00  the two Os of CHOOSE stay behind as their screen leaves, and so
 *         does the line that ran down from between them to FRIEND: together
 *         they already have the shape of a pair of earphones
 *   0.03  each O fills in and becomes an earbud, the line thickens into the
 *         cable; the buds rise, part and tilt, and a cable stretches from each
 *         to the top of the line as they go
 *   0.05  the line runs on down, off the screen, to where the player is
 *   0.20  the player rises along the cable, turning to face the viewer
 *   0.47  it wakes: V, I, T, A, then the middle button; the display starts
 *   0.62  the first note opens, 0.78 the second
 *
 * Everything is placed in screen coordinates by render(), from a handful of
 * numbers the timeline moves. The cable is redrawn from wherever its two ends
 * are.
 */
export function createPlayer({ q, reduced }) {
  const overlay = q('.listen')[0]
  const svg = q('.wire')[0]
  const cable = {
    left: q('.wire__cable--left')[0],
    right: q('.wire__cable--right')[0],
    main: q('.wire__cable--main')[0],
  }
  const joint = q('.wire__joint')[0]
  const plug = q('.wire__plug')[0]
  const buds = q('.bud')
  const copies = q('.listen__o')
  const player = q('.player')[0]
  const turn = q('.player__turn')[0]
  const keys = ['v', 'i', 't', 'a'].map((key) => q(`.player__key--${key}`)[0])
  const pause = q('.player__key--pause')[0]

  // The real letters, as SplitText left them (src/animations/watch.js), and
  // the line from CHOOSE to FRIEND: the fifth of the six, in the order the
  // words are listed.
  const word = q('.choose__word')[0]
  const originals = q('.choose__char').filter((char) => char.textContent === 'O')
  const friendLine = q('.choose__line')[4]
  const stems = q('.bud__stem')

  // The line as CHOOSE draws it, and the cable it turns into.
  const ink = gsap.utils.interpolate('rgba(255, 250, 242, 0.85)', '#5a3f88')
  // How far each earbud leans in the end, and how much further mid-flight.
  const TILT = 11
  const SWING = 15

  const notes = q('.notes--listen .note').map((el) => ({
    el,
    tl: createNoteTimeline(el, reduced),
    shown: false,
  }))

  // What the timeline moves.
  const state = { lift: 0, grow: 0, rise: 0, turn: -34, ink: 0, stem: 0, reach: 0, loose: 0 }
  let geo = null
  let active = null
  let playing = null

  gsap.set([...buds, ...q('.bud__wave'), joint, plug], { svgOrigin: '0 0' })
  // each stem grows from where it meets the earbud
  gsap.set(stems, { svgOrigin: '0 0.55' })

  function layout() {
    const W = overlay.clientWidth
    const H = overlay.clientHeight
    if (!W || !H || originals.length < 2) return
    // Landscape screens have room for a note on either side of the player
    // (the same query sizes the notes in Player.css).
    const wide = window.matchMedia('(min-width: 900px) and (min-aspect-ratio: 11 / 10)').matches
    const cx = W / 2

    svg.setAttribute('viewBox', `0 0 ${W} ${H}`)

    // --- the letters the earbuds grow out of --------------------------
    const style = getComputedStyle(originals[0])
    const o = measureO(style)
    // The word is centred on its `top` by a transform, which offsetTop ignores.
    const wordTop = word.offsetTop - word.offsetHeight / 2
    const boxes = originals.map((char) => ({
      x: word.offsetLeft + char.offsetLeft,
      y: wordTop + char.offsetTop,
    }))
    gsap.set(copies, { fontSize: o.size, fontFamily: style.fontFamily })

    // --- earbuds --------------------------------------------------------
    const radius = wide ? clamp(22, 30, W * 0.018) : clamp(15, 22, W * 0.045)
    const budY = Math.max(radius + 16, H * (wide ? 0.115 : 0.08))
    const spread = radius * (wide ? 2.5 : 2.1)

    // --- player and notes -------------------------------------------------
    let height
    let centreY
    let jointY
    const stemEnd = budY + radius * 2.7
    const tops = []
    if (wide) {
      // The player on the axis, a note on either side of it: it is as wide as
      // the columns the notes leave free allow.
      const free = W - 2 * (notes[0].el.offsetLeft + notes[0].el.offsetWidth) - 2 * 24
      height = Math.min(H * 0.54, 544, free * 1.5)
      centreY = H * 0.6
      tops.push(H * 0.4, H * 0.72)
    } else {
      // No room beside it: the first note above, the second below, each to
      // its own side. The player takes what height is left between them.
      // The two cables meet above the first note, where that can be seen; the
      // single cable then runs on behind the note to the player.
      jointY = stemEnd + Math.max(26, H * 0.045)
      const gap = H * 0.02 + 6
      const margin = 16
      const from = jointY + 18
      const [first, second] = notes.map((note) => note.el.offsetHeight)
      height = clamp(H * 0.24, H * 0.4, H - margin - from - first - second - gap * 2)
      const start = from + Math.max(0, (H - margin - from - (first + second + height + gap * 2)) / 2)
      tops.push(start + first / 2, start + first + gap + height + gap + second / 2)
      centreY = start + first + gap + height / 2
    }
    const width = (height * 2) / 3
    const plugHeight = width * 0.075
    // With the notes at its sides, the cables meet a little past halfway
    // between the earbuds' stems and the plug.
    if (wide) jointY = mix(stemEnd, centreY - height / 2 - plugHeight, 0.55)
    const wire = clamp(2, 3.2, width * 0.011)
    player.style.setProperty('--pw', `${width}px`)
    overlay.style.setProperty('--wire-w', `${wire}px`)
    notes.forEach((note, i) => {
      note.el.style.top = `${tops[i]}px`
    })

    geo = {
      H,
      cx,
      o,
      from: boxes.map((box) => ({ x: box.x + o.x, y: box.y + o.y })),
      bud: { y: budY, radius, x: [cx - spread, cx + spread] },
      // The line to FRIEND, where watch.js laid it out: in the scene's own
      // coordinates, which are the screen's at the moment it lets go.
      line: {
        top: { x: +friendLine.getAttribute('x1'), y: +friendLine.getAttribute('y1') },
        bottom: { x: +friendLine.getAttribute('x2'), y: +friendLine.getAttribute('y2') },
      },
      wire,
      jointY,
      player: { y: centreY, height, plug: plugHeight },
      sway: clamp(14, 46, W * 0.03),
    }
    render()
  }

  function render() {
    const progress = tl.progress()

    // Handover: the copies take over from the letters the moment CHOOSE lets
    // go, and give them back the moment it is pinned again.
    const now = progress > 0
    if (now !== active) {
      active = now
      overlay.style.visibility = now ? 'visible' : 'hidden'
      ;[...originals, friendLine].forEach((el) => {
        el.style.visibility = now ? 'hidden' : ''
      })
    }
    const play = progress >= PLAYING_AT
    if (play !== playing) {
      playing = play
      overlay.classList.toggle('is-playing', play)
    }
    notes.forEach((note, i) => {
      const show = progress >= NOTE_AT[i]
      if (show === note.shown) return
      note.shown = show
      // Roll back up faster than it unrolled.
      if (show) note.tl.timeScale(1).play()
      else note.tl.timeScale(2.2).reverse()
    })

    if (!geo) return
    const { cx, o, bud } = geo

    // --- earbuds, and the letters fading out over them ------------------
    // They do not come straight: each leans outwards as it goes, further in
    // mid-flight than where it settles, so its stem ends up pointing in
    // towards the other one.
    const radius = mix(o.radius, bud.radius, state.grow)
    const stem = 0.55 + 2.15 * state.stem // length from the bud's centre, in radii
    const ends = geo.from.map((from, i) => {
      const x = mix(from.x, bud.x[i], state.lift)
      const y = mix(from.y, bud.y, state.lift)
      const angle = (i ? 1 : -1) * (TILT * state.lift + SWING * Math.sin(Math.PI * state.lift))
      gsap.set(buds[i], { x, y, scale: radius, rotation: angle })
      gsap.set(stems[i], { scaleY: state.stem })
      gsap.set(copies[i], { x: x - o.x, y: y - o.y })
      // where the cable leaves the stem, and which way the stem points
      const turned = (angle * Math.PI) / 180
      const along = { x: -Math.sin(turned), y: Math.cos(turned) }
      return { x: x + along.x * radius * stem, y: y + along.y * radius * stem, along }
    })

    // --- player -------------------------------------------------------
    const p = geo.player
    const y = mix(geo.H + p.height * 0.62, p.y, state.rise)
    gsap.set(player, { x: cx, y })
    gsap.set(turn, { rotationY: state.turn })
    const top = y - p.height / 2
    gsap.set(plug, { x: cx, y: top, scale: p.plug })

    // --- cable ----------------------------------------------------------
    // The cable is whole from the first moment: the single run is the line
    // to FRIEND, and its top end, between the two Os, is where the two short
    // runs join it. Nothing is drawn on or meets up later; the short runs
    // simply lengthen as the earbuds move away from that point.
    const { line } = geo
    const jointX = mix(line.top.x, cx, state.lift)
    const jointY = mix(line.top.y, geo.jointY, state.lift)
    gsap.set(joint, { x: jointX, y: jointY })
    ends.forEach((end, i) => {
      const reach = Math.max(3, Math.hypot(jointX - end.x, jointY - end.y) * 0.5)
      cable[i ? 'right' : 'left'].setAttribute(
        'd',
        `M${end.x.toFixed(1)},${end.y.toFixed(1)}C${(end.x + end.along.x * reach).toFixed(1)},${(end.y + end.along.y * reach).toFixed(1)} ${jointX.toFixed(1)},${(jointY - reach).toFixed(1)} ${jointX.toFixed(1)},${jointY.toFixed(1)}`,
      )
    })

    // The single run starts as the straight line, then reaches down to the
    // plug and slackens into one loose S, which tightens again as the player
    // comes up and takes it in.
    const endX = mix(line.bottom.x, cx, state.reach)
    const endY = mix(line.bottom.y, top - p.plug, state.reach)
    const length = endY - jointY
    const sway = geo.sway * (0.3 + 0.7 * (1 - state.rise)) * state.loose
    cable.main.setAttribute(
      'd',
      `M${jointX.toFixed(1)},${jointY.toFixed(1)}C${(jointX + sway).toFixed(1)},${(jointY + length * 0.34).toFixed(1)} ${(endX - sway).toFixed(1)},${(jointY + length * 0.68).toFixed(1)} ${endX.toFixed(1)},${endY.toFixed(1)}`,
    )
    cable.main.style.stroke = ink(state.ink)
    cable.main.style.strokeWidth = `${mix(1, geo.wire, state.ink)}px`
  }

  const tl = gsap.timeline({ defaults: { ease: 'none' }, paused: true, onUpdate: render })

  // --- the Os become earbuds -----------------------------------------
  // They start from rest, so the letters around them are seen to leave them.
  tl.to(state, { lift: 1, duration: 0.24, ease: 'sine.inOut' }, 0)
    .to(state, { grow: 1, duration: 0.17, ease: 'power1.out' }, 0.03)
    .fromTo(q('.bud__body'), { opacity: 0 }, { opacity: 1, duration: 0.04 }, 0.03)
    .fromTo(copies, { opacity: 1 }, { opacity: 0, duration: 0.05 }, 0.04)
    .fromTo(stems, { opacity: 0 }, { opacity: 1, duration: 0.03 }, 0.045)
    .to(state, { stem: 1, duration: 0.12, ease: 'power1.out' }, 0.045)

  // --- the cable ---------------------------------------------------------
  // The line takes the cable's colour and weight while it is still the line;
  // the two short runs fade in with the earbuds they hang from.
  tl.to(state, { ink: 1, duration: 0.08, ease: 'power1.inOut' }, 0.02)
    .fromTo([cable.left, cable.right], { opacity: 0 }, { opacity: 1, duration: 0.045 }, 0.035)
    .to(state, { reach: 1, duration: 0.17, ease: 'power1.inOut' }, 0.05)
    .to(state, { loose: 1, duration: 0.18, ease: 'power1.inOut' }, 0.06)
    .fromTo(joint, { opacity: 0 }, { opacity: 1, duration: 0.04 }, 0.1)

  // --- the player ---------------------------------------------------------
  // It comes up turned away and swings round to face the viewer; from then on
  // it keeps turning, slowly, for as long as the scene is scrolled.
  tl.to(state, { rise: 1, duration: 0.26, ease: 'power2.out' }, 0.2)
    .fromTo(state, { turn: -34 }, { turn: -11, duration: 0.26, ease: 'power2.out' }, 0.2)
    .to(state, { turn: 10, duration: 0.54, ease: 'sine.inOut' }, 0.46)

  // --- it wakes -----------------------------------------------------------
  // One press each, in the order that spells the name; each letter stays lit.
  const lettering = q('.player__letter, .player__word, .player__bars')
  gsap.set(lettering, { opacity: 0.4 })
  const press = (key, lit, at) => {
    tl.fromTo(key, { '--press': 0 }, { '--press': 1, duration: 0.008, ease: 'power2.in' }, at)
      .to(key, { '--press': 0, duration: 0.022, ease: 'back.out(2.5)' }, at + 0.008)
      .fromTo(lit, { opacity: 0.4 }, { opacity: 1, duration: 0.014 }, at)
  }
  keys.forEach((key, i) => press(key, key.querySelector('.player__letter'), 0.47 + i * 0.02))
  press(pause, q('.player__word, .player__bars'), 0.55)

  tl.fromTo(q('.player__display'), { opacity: 0 }, { opacity: 1, duration: 0.03 }, PLAYING_AT)

  // Two rings of sound from each earbud, the second a beat behind the first.
  // Each starts from nothing, so none is left showing on the way back up.
  const waves = q('.bud__wave')
  ;[
    [waves[0], waves[2]],
    [waves[1], waves[3]],
  ].forEach((pair, i) => {
    const at = 0.565 + i * 0.04
    tl.fromTo(pair, { scale: 1, opacity: 0 }, { opacity: 0.55, duration: 0.008 }, at).to(
      pair,
      { scale: 2.5, opacity: 0, duration: 0.1, ease: 'power1.out' },
      at + 0.008,
    )
  })

  // hold the finished scene for the last stretch of scroll
  tl.set({}, {}, 1)

  // From the moment CHOOSE's track ends to the end of this one.
  const unscrub = scrub(tl, { trigger: q('.player-track')[0], start: 'top bottom', end: 'bottom bottom' })

  layout()
  ScrollTrigger.addEventListener('refresh', layout)
  // The measurement of the O needs the display face.
  document.fonts?.ready.then(layout)

  return () => {
    unscrub()
    ScrollTrigger.removeEventListener('refresh', layout)
    notes.forEach((note) => note.tl.kill())
    ;[...originals, friendLine].forEach((el) => {
      el.style.visibility = ''
    })
  }
}

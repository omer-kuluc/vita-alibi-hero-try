import gsap from 'gsap'
import { scrub } from '../lib/scroll'

const clamp = gsap.utils.clamp
const inOut = gsap.parseEase('sine.inOut')
const out = gsap.parseEase('power2.out')

/** How far `p` has got from `from` to `to`, 0..1, eased. */
const span = (p, from, to, ease = inOut) => ease(clamp(0, 1, (p - from) / (to - from)))

// The two holidays, left parchment and right. Case is deliberate: Cinzel
// Decorative keeps its swash capitals in the uppercase slots.
const NAMES = [
  { title: 'Somnium', kind: 'a dream' },
  { title: 'Fabula', kind: 'a fairy tale' },
]

// The colour each parchment turns to as it takes its holiday's name: the
// deeper purple for the dream, the page's orange for the tale. Each as the
// paper's colour and the darker one of its edges and rolls (Trail.css).
const PAPERS = [
  { from: ['#8262ad', '#5a3f88'], to: ['#5a3f88', '#3d2a63'] },
  { from: ['#8262ad', '#5a3f88'], to: ['#f1652f', '#c94f22'] },
]

// What the player's four lettered buttons become: the controls of an
// ordinary player. Drawn in a 24-unit box.
const CONTROLS = {
  a: 'M11 5v14L2 12zM21 5v14l-9-7z', // back
  i: 'M13 5v14l9-7zM3 5v14l9-7z', // forward
  v: 'M10.5 4h3v6.5H20v3h-6.5V20h-3v-6.5H4v-3h6.5z', // louder
  t: 'M4 10.5h16v3H4z', // quieter
}

// Everything changes together, over this stretch of the scroll distance: the
// display, both parchments and the buttons.
const CHANGE = [0.12, 0.62]
const T = { label: CHANGE, names: CHANGE, controls: CHANGE }
// From here the two parchments can be picked.
const PICKABLE = 0.6
// Where each parchment leads.
const PATHS = ['/somnium', '/fabula']

/**
 * The player's last beat: ESCAPE on its display turns to PICK, the two
 * parchments let go of their sentences for the names of the two holidays and
 * take on a colour each, and the player's lettered buttons turn into the
 * controls of an ordinary player.
 *
 * Every frame is worked out from the scroll position alone, so it reads the
 * same forwards and backwards. The new words are added to the player's
 * display and parchments here and taken out again on teardown; at the top of
 * this stretch everything of the player's is exactly as its own scene left it.
 */
export function createPick({ q, onPick }) {
  const display = q('.player__display')[0]
  const marquee = q('.player__marquee')[0]

  // The new title runs across the display as the old one does, notes and
  // all: a copy of the player's own running title with the words changed.
  const label = document.createElement('div')
  label.className = 'pick-label'
  const running = marquee.cloneNode(true)
  running.classList.add('pick-label__run')
  running.querySelectorAll('b').forEach((word) => {
    word.textContent = 'pick a vacation world'
  })
  label.appendChild(running)
  display.appendChild(label)

  const notes = q('.notes--listen .note').map((note, i) => {
    const sheet = note.querySelector('.note__sheet')
    // a link, so the choice can be made from the keyboard too
    const name = document.createElement('a')
    name.className = 'pick-name'
    name.href = PATHS[i]
    name.tabIndex = -1
    const pick = (event) => {
      event.preventDefault()
      onPick?.(PATHS[i])
    }
    note.addEventListener('click', pick)
    const title = document.createElement('span')
    title.className = 'pick-name__title'
    title.textContent = NAMES[i].title
    const kind = document.createElement('span')
    kind.className = 'pick-name__kind'
    kind.textContent = NAMES[i].kind
    name.append(title, kind)
    sheet.appendChild(name)
    const paper = PAPERS[i].from.map((from, k) => gsap.utils.interpolate(from, PAPERS[i].to[k]))
    return {
      el: note,
      text: note.querySelector('.note__text'),
      index: note.querySelector('.note__index'),
      name,
      title,
      kind,
      paper,
      pick,
    }
  })

  // The player's buttons. Their letters and the two words beside the pause
  // mark are faded with a filter, not with opacity: the player's own scene
  // animates their opacity, and that is left alone.
  const words = q('.player__word')
  const keys = Object.entries(CONTROLS).map(([key, d]) => {
    const el = q(`.player__key--${key}`)[0]
    const icon = document.createElement('span')
    icon.className = 'pick-icon'
    icon.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`
    el.appendChild(icon)
    return { letter: el.querySelector('.player__letter'), icon }
  })
  const dim = (el, t) => {
    const gone = span(t, 0, 0.55)
    el.style.filter = gone ? `opacity(${(1 - gone).toFixed(3)})` : ''
  }

  // One thing going out and another coming in over the same stretch: the
  // old one lifts away and fades in the first half, the new one rises into
  // place and clears in the second, so the two are never both readable.
  const leave = (el, t, lift) => {
    const gone = span(t, 0, 0.55)
    // left exactly as it was until this stretch needs it
    el.style.opacity = gone ? 1 - gone : ''
    // (the running title is moved by its own animation: it only fades)
    if (lift) el.style.transform = gone ? `translate3d(0, ${(-lift * gone).toFixed(2)}px, 0)` : ''
  }
  const arrive = (el, t, drop) => {
    const here = span(t, 0.45, 1, out)
    el.style.opacity = here
    el.style.transform = `translate3d(0, ${(drop * (1 - here)).toFixed(2)}px, 0)`
  }

  let pickable = false

  function render() {
    const p = driver.progress

    const named = span(p, T.label[0], T.label[1], (t) => t)
    // One running title fades straight into the other, so there are notes
    // on the display the whole way through.
    marquee.style.opacity = named ? 1 - named : ''
    label.style.opacity = named

    // both parchments at once: the sentence out, the name in, and the paper
    // changing colour underneath
    const [from, to] = T.names
    const t = span(p, from, to, (x) => x)
    const dyed = span(p, from, to)
    notes.forEach((note) => {
      leave(note.text, t, 10)
      // its numeral goes with the sentence: a choice is not a numbered note
      dim(note.index, t)
      arrive(note.title, t, 12)
      // the line under the name follows a little behind it
      arrive(note.kind, span(p, from + 0.05, to + 0.05, (x) => x), 12)
      if (dyed) {
        note.el.style.setProperty('--parchment', note.paper[0](dyed))
        note.el.style.setProperty('--parchment-deep', note.paper[1](dyed))
      } else {
        note.el.style.removeProperty('--parchment')
        note.el.style.removeProperty('--parchment-deep')
      }
    })

    // the player puts on an ordinary player's face: its four letters become
    // back, forward, louder and quieter, and A and BI leave the pause mark
    // on its own
    const plain = span(p, T.controls[0], T.controls[1], (x) => x)
    keys.forEach((key) => {
      dim(key.letter, plain)
      arrive(key.icon, plain, 0)
    })
    words.forEach((word) => dim(word, plain))

    const open = p >= PICKABLE
    if (open !== pickable) {
      pickable = open
      notes.forEach((note) => {
        note.el.classList.toggle('is-pickable', open)
        note.name.tabIndex = open ? 0 : -1
      })
    }
  }

  const driver = { progress: 0 }
  const tl = gsap.timeline({ defaults: { ease: 'none' }, paused: true, onUpdate: render })
  tl.to(driver, { progress: 1, duration: 1 })
  // from where the player's own track ends to the end of this one
  const unscrub = scrub(tl, { trigger: q('.pick-track')[0], start: 'top bottom', end: 'bottom bottom' })
  render()

  return () => {
    unscrub()
    label.remove()
    marquee.style.opacity = ''
    notes.forEach((note) => {
      note.name.remove()
      note.el.removeEventListener('click', note.pick)
      note.el.classList.remove('is-pickable')
      note.index.style.filter = ''
      note.text.style.opacity = ''
      note.text.style.transform = ''
      note.el.style.removeProperty('--parchment')
      note.el.style.removeProperty('--parchment-deep')
    })
    keys.forEach((key) => {
      key.icon.remove()
      key.letter.style.filter = ''
    })
    words.forEach((word) => {
      word.style.filter = ''
    })
  }
}

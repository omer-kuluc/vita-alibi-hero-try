import gsap from 'gsap'
import './pageRoll.css'

// The change of page, told the way the parchments are: the page is rolled up
// from the bottom like a sheet of paper, and the next one is unrolled from
// the top.
//
// What is seen is a roll, the width of the screen, travelling up, in the
// colour of the page being left: that is the paper being rolled. When it
// reaches the top the route is changed underneath and the roll takes the
// colour of the page being opened; it comes back down in that colour,
// uncovering the new page as it goes.

let navigate = null
let busy = false

/** Called once by the router shell, which is where `navigate` lives. */
export function setNavigate(fn) {
  navigate = fn
}

/**
 * Roll the page up, go to `path`, and unroll it. `from` is the ground of the
 * page being left and `to` that of the page being opened. If `ready` (a
 * promise) is given, the roll waits at the top for it, for a couple of
 * seconds at most, so the page is not unrolled before its picture is there.
 */
export function rollTo(path, { from, to, ready }) {
  if (busy || !navigate) return
  busy = true

  const layer = document.createElement('div')
  layer.className = 'page-roll'
  layer.style.setProperty('--ground', from)
  layer.innerHTML =
    '<div class="page-roll__sheet"><i class="page-roll__lift"></i><i class="page-roll__shade"></i><i class="page-roll__roll"></i></div>'
  document.body.appendChild(layer)
  const sheet = layer.firstChild

  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const time = still ? 0.01 : 1.35
  // The roll is thin when it starts at the foot of the page and thick by the
  // time it has taken the whole page up; unrolling, it pays the paper out
  // again and is thin when it leaves.
  const thin = 22
  const thick = Math.max(64, window.innerHeight * 0.09)

  const tl = gsap.timeline({
    onComplete: () => {
      layer.remove()
      busy = false
    },
  })
  tl
    // up: the roll climbs, the ground follows it
    .fromTo(sheet, { yPercent: 100 }, { yPercent: 0, duration: time, ease: 'power2.inOut' })
    .fromTo(sheet, { '--thick': thin }, { '--thick': thick, duration: time, ease: 'power1.in' }, 0)
    .add(() => {
      navigate(path)
      layer.style.setProperty('--ground', to)
      if (!ready) return
      tl.pause()
      Promise.race([ready, new Promise((done) => setTimeout(done, 2000))]).then(() => tl.resume())
    })
    // a breath for the new page to be laid out under the ground
    .to({}, { duration: 0.18 })
    .addLabel('down')
    // down: the roll descends and the new page is left behind it
    .to(sheet, { yPercent: 100, duration: time, ease: 'power2.inOut' }, 'down')
    .to(sheet, { '--thick': thin, duration: time, ease: 'power1.out' }, 'down')
}

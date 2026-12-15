import gsap from 'gsap'
import './pageRoll.css'

// The change of page, told the way the parchments are: the page is rolled up
// from the bottom like a sheet of paper, and the next one is unrolled from
// the top.
//
// What is seen is a roll, the width of the screen, travelling up; below it
// is the bare ground of the page being opened (its colour is passed in).
// When the roll reaches the top the route is changed underneath, and the
// roll comes back down, uncovering the new page as it goes.

let navigate = null
let busy = false

/** Called once by the router shell, which is where `navigate` lives. */
export function setNavigate(fn) {
  navigate = fn
}

/** Roll the page up, go to `path`, and unroll it. `colour` is that page's ground. */
export function rollTo(path, colour) {
  if (busy || !navigate) return
  busy = true

  const layer = document.createElement('div')
  layer.className = 'page-roll'
  layer.style.setProperty('--ground', colour)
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

  gsap
    .timeline({
      onComplete: () => {
        layer.remove()
        busy = false
      },
    })
    // up: the roll climbs, the ground follows it
    .fromTo(sheet, { yPercent: 100 }, { yPercent: 0, duration: time, ease: 'power2.inOut' })
    .fromTo(sheet, { '--thick': thin }, { '--thick': thick, duration: time, ease: 'power1.in' }, 0)
    .add(() => navigate(path))
    // a breath for the new page to be laid out under the ground
    .to({}, { duration: 0.18 })
    .addLabel('down')
    // down: the roll descends and the new page is left behind it
    .to(sheet, { yPercent: 100, duration: time, ease: 'power2.inOut' }, 'down')
    .to(sheet, { '--thick': thin, duration: time, ease: 'power1.out' }, 'down')
}

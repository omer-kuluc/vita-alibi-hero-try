import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { SplitText } from 'gsap/SplitText'
import { HOLIDAYS, HOME_GROUND } from '../holidays'
import { rollTo } from '../lib/pageRoll'
import './Holiday.css'

/**
 * A holiday's own page, at /somnium or /fabula: its name and a line.
 *
 * A holiday with a picture (holidays.js) has the picture behind the whole
 * page and its words at the top, which arrive as the page is unrolled.
 */
export default function Holiday() {
  const holiday = HOLIDAYS[useLocation().pathname.slice(1)]
  const page = useRef(null)

  // This page lies over the main one, which stays as it is underneath. While
  // it is up the main page must not scroll (Holiday.css), and the strip kept
  // free for the scrollbar, which is painted in the document's own colour,
  // takes this page's ground.
  useEffect(() => {
    const root = document.documentElement
    root.classList.add('is-away')
    root.style.background = holiday.ground
    return () => {
      root.classList.remove('is-away')
      root.style.background = ''
    }
  }, [holiday.ground])

  // The words of a pictured page, top to bottom, as the roll uncovers them:
  // the small line fades up, the name rises letter by letter from behind its
  // own lower edge while its spacing closes, the sentence rises line by line.
  useGSAP(
    () => {
      if (!holiday.image) return
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      const q = gsap.utils.selector(page)
      const letters = q('.holiday__letter')
      const middle = (letters.length - 1) / 2
      const lines = SplitText.create(q('.holiday__text'), { type: 'lines', mask: 'lines' }).lines

      gsap
        // the roll is still at the top of the screen when the page is put in
        .timeline({ delay: 0.35, defaults: { ease: 'power3.out' } })
        .from(q('.holiday__kind'), { opacity: 0, y: 14, duration: 0.7 }, 0)
        .from(q('.holiday__letter > span'), { yPercent: 115, duration: 0.95, stagger: 0.05 }, 0.1)
        .from(letters, { xPercent: (i) => (i - middle) * 26, duration: 1.5, ease: 'power2.out' }, 0.1)
        .from(lines, { yPercent: 110, duration: 0.8, stagger: 0.12 }, 0.75)
        .from(q('.holiday__back'), { opacity: 0, y: 10, duration: 0.7 }, 1.2)
    },
    { scope: page, dependencies: [holiday.image] },
  )

  return (
    // data-lenis-prevent: the smooth scroll of the page underneath leaves
    // wheel and touch inside this one alone
    <div
      className={holiday.image ? 'holiday holiday--pictured' : 'holiday'}
      style={{ '--ground': holiday.ground }}
      data-lenis-prevent
      ref={page}
    >
      {holiday.image && <img className="holiday__picture" src={holiday.image} alt="" decoding="sync" />}
      <div className="holiday__inner grid">
        <p className="holiday__kind">{holiday.kind}</p>
        {holiday.image ? (
          // each letter in a box of its own, to rise from behind its lower edge
          <h1 className="holiday__title" aria-label={holiday.title}>
            {[...holiday.title].map((letter, i) => (
              <span className="holiday__letter" aria-hidden="true" key={i}>
                <span>{letter}</span>
              </span>
            ))}
          </h1>
        ) : (
          <h1 className="holiday__title">{holiday.title}</h1>
        )}
        <p className="holiday__text">{holiday.text}</p>
        <a
          className="holiday__back"
          href="/"
          onClick={(event) => {
            event.preventDefault()
            rollTo('/', { from: holiday.roll ?? holiday.ground, to: HOME_GROUND })
          }}
        >
          back to vita alibi
        </a>
      </div>
    </div>
  )
}

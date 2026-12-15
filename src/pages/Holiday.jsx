import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { HOLIDAYS, HOME_GROUND } from '../holidays'
import { rollTo } from '../lib/pageRoll'
import './Holiday.css'

/** A holiday's own page, at /somnium or /fabula. For now: its name and a line. */
export default function Holiday() {
  const holiday = HOLIDAYS[useLocation().pathname.slice(1)]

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
  return (
    // data-lenis-prevent: the smooth scroll of the page underneath leaves
    // wheel and touch inside this one alone
    <div className="holiday" style={{ '--ground': holiday.ground }} data-lenis-prevent>
      <div className="holiday__inner grid">
        <p className="holiday__kind">{holiday.kind}</p>
        <h1 className="holiday__title">{holiday.title}</h1>
        <p className="holiday__text">{holiday.text}</p>
        <a
          className="holiday__back"
          href="/"
          onClick={(event) => {
            event.preventDefault()
            rollTo('/', HOME_GROUND)
          }}
        >
          back to vita alibi
        </a>
      </div>
    </div>
  )
}

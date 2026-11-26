import { PLAYER_NOTES } from '../config'
import { deckle } from '../lib/deckle'
import sprites from '../player-sprites.json'
import './Player.css'

// Case is deliberate throughout: Cinzel Decorative keeps its plain capitals
// in the lowercase slots.
const KEYS = ['v', 'i', 't', 'a'] // clockwise from the top: they spell the name
const NUMERALS = ['v', 'vi'] // the notes carry on from the four along the ribbon
const SIDES = ['left', 'right']
// The notes that drift across the screen: true for a beamed pair. Where each
// one floats is set in Player.css.
const TUNES = [false, true, false, false, true, false, true, false, false, true]
const SHEETS = PLAYER_NOTES.map((_, i) => deckle(113 + i * 29))

const percent = (value) => `${value * 100}%`

// A sprite's place on the body, as the render script measured it.
const place = (sprite) => ({
  left: percent(sprite.left),
  top: percent(sprite.top),
  width: percent(sprite.width),
  height: percent(sprite.height),
  '--raise': sprite.raise,
})

// The sprites are cropped with a margin of 0.6% of the body's width (see
// scripts/render-player.py). Inside it the model's buttons are 16-sided, so
// each is trimmed to the circle that fits inside those sides.
const disc = (sprite) => {
  const size = sprite.width * sprites.width
  return `circle(${(((size - 0.012 * sprites.width) / size) * 0.985 * 50).toFixed(2)}%)`
}

const Quaver = () => (
  <svg className="player__note" viewBox="0 0 12 16" aria-hidden="true">
    <ellipse cx="4" cy="13" rx="3.3" ry="2.4" transform="rotate(-20 4 13)" />
    <rect x="6.1" y="2" width="1.2" height="11" />
    <path d="M7.3 2C8.2 5 11.6 5.6 11 9.4 10.5 7.4 9 6.5 7.3 6.2Z" />
  </svg>
)

const Quavers = () => (
  <svg className="player__note player__note--pair" viewBox="0 0 18 16" aria-hidden="true">
    <ellipse cx="4" cy="13" rx="3.3" ry="2.4" transform="rotate(-20 4 13)" />
    <ellipse cx="13.2" cy="11.6" rx="3.3" ry="2.4" transform="rotate(-20 13.2 11.6)" />
    <rect x="6.1" y="3.4" width="1.2" height="9.6" />
    <rect x="15.3" y="2" width="1.2" height="9.6" />
    <path d="M6.1 3.4 16.5 2V4.9L6.1 6.3Z" />
  </svg>
)

/**
 * The scene after CHOOSE. The two Os of the word stay behind as its screen
 * leaves, turn into a pair of earbuds, and their cable leads down to an mp3
 * player. Two more notes open beside it.
 *
 * The player is the Blender model, rendered as a stack of layers (see
 * scripts/render-player.py) and set up as a box in CSS, so it can turn. Its
 * lettering is live text. Geometry and motion live in src/animations/player.js.
 */
export default function Player() {
  return (
    <>
      {/* Only the scroll distance: everything on screen is in the layer below. */}
      <div className="player-track" />

      <section className="listen">
        <svg className="wire" aria-hidden="true">
          <defs>
            <pattern id="bud-grille" width="0.22" height="0.22" patternUnits="userSpaceOnUse">
              <circle cx="0.11" cy="0.11" r="0.045" />
            </pattern>
          </defs>

          <path className="wire__cable wire__cable--left" />
          <path className="wire__cable wire__cable--right" />
          <path className="wire__cable wire__cable--main" />
          <rect className="wire__joint" x="-4.5" y="-9" width="9" height="18" rx="4.5" />
          {/* Drawn one unit tall, standing on the top edge of the player. */}
          <g className="wire__plug">
            <rect className="wire__pin" x="-0.1" y="-0.2" width="0.2" height="0.7" />
            <rect className="wire__barrel" x="-0.3" y="-1" width="0.6" height="0.9" rx="0.16" />
          </g>

          {/* Each earbud is drawn one unit in radius and scaled into place. */}
          {SIDES.map((side) => (
            <g className={`bud bud--${side}`} key={side}>
              <circle className="bud__wave" r="1" />
              <circle className="bud__wave" r="1" />
              <rect className="bud__stem" x="-0.27" y="0.55" width="0.54" height="2.15" rx="0.27" />
              <g className="bud__body">
                <circle className="bud__shell" r="1" />
                <circle className="bud__face" r="0.8" />
                <circle className="bud__grille" r="0.56" fill="url(#bud-grille)" />
              </g>
            </g>
          ))}
        </svg>

        {/* Notes adrift across the screen for as long as the player plays.
            Behind the player and the parchments, so they never cross the text. */}
        <div className="tunes" aria-hidden="true">
          {TUNES.map((paired, i) => (
            <span className="tune" key={i}>
              {paired ? <Quavers /> : <Quaver />}
            </span>
          ))}
        </div>

        {/* Copies of the two Os of CHOOSE: they take over from the real ones. */}
        <span className="listen__o" aria-hidden="true">
          O
        </span>
        <span className="listen__o" aria-hidden="true">
          O
        </span>

        <div className="player" aria-hidden="true" style={{ '--thickness': sprites.thickness }}>
          <i className="player__shadow" />
          <div className="player__turn">
            <i className="player__back" />
            <i className="player__edge player__edge--left" />
            <i className="player__edge player__edge--right">
              <i className="player__volume" />
            </i>
            <i className="player__edge player__edge--top" />
            <img
              className="player__face"
              src="/images/player/body.webp"
              width={sprites.width}
              height={sprites.height}
              alt=""
              decoding="async"
            />

            <div className="player__screen" style={place(sprites.screen)}>
              <img src="/images/player/screen.webp" alt="" decoding="async" />
              <div className="player__display">
                {/* The same run twice, so the loop has no seam. */}
                <div className="player__marquee">
                  {[0, 1].map((i) => (
                    <span className="player__tune" key={i}>
                      <Quaver />
                      <b>escape</b>
                      <Quavers />
                      <b>escape</b>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {KEYS.map((key) => (
              <div className={`player__key player__key--${key}`} key={key} style={place(sprites[key])}>
                <img src={`/images/player/${key}.webp`} alt="" decoding="async" style={{ clipPath: disc(sprites[key]) }} />
                <span className="player__letter">{key}</span>
              </div>
            ))}

            {/* A ‖ BI: the pause button stands in for the middle of ALIBI. */}
            <span className="player__word player__word--a">a</span>
            <div className="player__key player__key--pause" style={place(sprites.pause)}>
              <img src="/images/player/pause.webp" alt="" decoding="async" style={{ clipPath: disc(sprites.pause) }} />
              <i className="player__bars" />
            </div>
            <span className="player__word player__word--bi">bi</span>
          </div>
        </div>

        <div className="notes notes--listen">
          {PLAYER_NOTES.map((text, i) => (
            <article className={`note is-${SIDES[i]}`} key={i}>
              <div className="note__body">
                <i className="note__shadow" />
                <div className="note__unroll">
                  <div className="note__sheet">
                    <i className="note__paper" style={{ clipPath: SHEETS[i] }} />
                    <span className="note__index" aria-hidden="true">
                      {NUMERALS[i]}
                    </span>
                    <p className="note__text">{text}</p>
                  </div>
                </div>
                <i className="note__roll note__roll--top" />
                <div className="note__rail">
                  <i className="note__roll note__roll--bottom" />
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </>
  )
}

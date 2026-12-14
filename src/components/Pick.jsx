import './Pick.css'

/**
 * The last beat of the player's scene: scrolled on, the title on its display
 * turns from ESCAPE to PICK, and the two parchments beside it stop explaining
 * and name the two holidays, Somnium and Fabula.
 *
 * Nothing new is drawn. This is only the scroll distance for it; the words
 * are swapped on the player's own display and parchments from
 * src/animations/pick.js.
 */
export default function Pick() {
  return <div className="pick-track" />
}

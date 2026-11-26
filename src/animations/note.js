import gsap from 'gsap'
import { SplitText } from 'gsap/SplitText'

/**
 * The timeline that opens one parchment note: it unrolls like a scroll, then
 * its words settle in. Paused; play it to open the note, reverse it to roll
 * the note back up.
 */
export function createNoteTimeline(note, reduced) {
  const find = gsap.utils.selector(note)
  const split = SplitText.create(find('.note__text'), { type: 'words', wordsClass: 'note__word' })
  const tl = gsap.timeline({ paused: true })

  if (reduced) {
    tl.set(note, { autoAlpha: 1 })
  } else {
    // Transforms and opacity only (see Trail.css): the window and the rail
    // come down, the sheet goes up inside the window by the same amount.
    const unroll = { duration: 1, ease: 'power3.out', force3D: true }
    tl.set(note, { autoAlpha: 1 })
      .fromTo(find('.note__unroll'), { yPercent: -100 }, { yPercent: 0, ...unroll }, 0)
      .fromTo(find('.note__sheet'), { yPercent: 100 }, { yPercent: 0, ...unroll }, 0)
      .fromTo(find('.note__rail'), { yPercent: -100 }, { yPercent: 0, ...unroll }, 0)
      .fromTo(find('.note__shadow'), { scaleY: 0 }, { scaleY: 1, ...unroll }, 0)
      .from(find('.note__index'), { opacity: 0, duration: 0.5 }, 0.3)
      .from(
        split.words,
        { opacity: 0, y: 10, duration: 0.6, stagger: 0.03, ease: 'power2.out', force3D: true },
        0.35,
      )
  }
  return tl
}

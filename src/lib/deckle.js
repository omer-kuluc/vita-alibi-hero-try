// Deckled left and right edges for a parchment sheet, as a clip-path polygon.
// Seeded, so every sheet is torn differently but identically on each load.
export function deckle(seed) {
  let a = seed
  const rand = () => {
    a = (a * 1664525 + 1013904223) % 4294967296
    return a / 4294967296
  }
  const steps = 36
  const right = []
  const left = []
  for (let i = 0; i <= steps; i++) {
    const y = ((i / steps) * 100).toFixed(1)
    right.push(`${(100 - rand() * 1.5).toFixed(2)}% ${y}%`)
    left.push(`${(rand() * 1.5).toFixed(2)}% ${y}%`)
  }
  return `polygon(${[...right, ...left.reverse()].join(',')})`
}

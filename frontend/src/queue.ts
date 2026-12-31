// The playing order. With shuffle on, the chosen song comes first and every other song follows once.
export function makeOrder(ids: number[], first: number | undefined, shuffle: boolean, random = Math.random): number[] {
  if (!shuffle) return ids
  const rest = ids.filter(id => id !== first)
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[rest[i], rest[j]] = [rest[j], rest[i]]
  }
  return first !== undefined && ids.includes(first) ? [first, ...rest] : rest
}

// The song to play next (1) or previously (-1). Undefined means stop.
export function neighbour(order: number[], current: number | undefined, d: 1 | -1, stopAtEnd: boolean): number | undefined {
  const i = order.indexOf(current!) + d
  if (stopAtEnd && i >= order.length) return undefined
  return order[(i + order.length) % order.length]
}

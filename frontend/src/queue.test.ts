import { expect, test } from 'vitest'
import { makeOrder, neighbour } from './queue'

const ids = [1, 2, 3, 4, 5]

test('shuffle plays every song once, starting with the chosen one', () => {
  const order = makeOrder(ids, 3, true)
  expect(order[0]).toBe(3)
  expect([...order].sort()).toEqual(ids)
})

test('shuffle off keeps the list order', () => {
  expect(makeOrder(ids, 3, false)).toEqual(ids)
})

test('previous returns to the song just played', () => {
  const order = makeOrder(ids, 1, true)
  const second = neighbour(order, 1, 1, false)!
  expect(neighbour(order, second, -1, false)).toBe(1)
})

test('stops at the end with repeat off, wraps otherwise', () => {
  expect(neighbour(ids, 5, 1, true)).toBeUndefined()
  expect(neighbour(ids, 5, 1, false)).toBe(1)
  expect(neighbour([], undefined, 1, false)).toBeUndefined()
})

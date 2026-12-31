import { expect, test } from 'vitest'
import { time } from './time'

test('formats playback time', () => {
  expect(time(0)).toBe('0:00')
  expect(time(65.9)).toBe('1:05')
  expect(time(NaN)).toBe('0:00')
})

import { it, expect } from 'vitest'
import { next } from '../src/core/random'

it('повторяет последовательность, не зацикливаясь на нуле', () => {
  expect(next(next(1))).toBe(67634689)
  expect(next(0)).not.toBe(0)
})

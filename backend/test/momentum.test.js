import test from 'node:test'
import assert from 'node:assert/strict'
import { calcMomentum } from '../services/github.js'

const repo = (daysAgo) => ({ pushed_at: new Date(Date.now() - daysAgo * 86400000).toISOString() })

test('no repositories means no momentum', () => assert.equal(calcMomentum([]), 0))
test('recent work scores higher than old work', () => {
  assert.ok(calcMomentum([repo(1)]) > calcMomentum([repo(50)]))
  assert.ok(calcMomentum([repo(50)]) > calcMomentum([repo(400)]))
})
test('the score never passes 100', () => assert.equal(calcMomentum(Array.from({ length: 80 }, () => repo(0))), 100))

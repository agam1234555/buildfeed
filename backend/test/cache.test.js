import { afterEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { cachedJson, closeCache } from '../lib/cache.js'
import { allRows } from '../lib/pages.js'

afterEach(closeCache)

test('many requests at once load the data only once', async () => {
  let loads = 0
  const load = async () => {
    loads++
    await new Promise((ok) => setTimeout(ok, 20))
    return { n: loads }
  }
  const all = await Promise.all(Array.from({ length: 50 }, () => cachedJson('same', 60, load)))
  assert.deepEqual(new Set(all), new Set(['{"n":1}']))
  assert.equal(await cachedJson('same', 60, load), '{"n":1}')
  assert.equal(loads, 1)
})

test('an entry is loaded again after its time is up', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 1_000_000 })
  let loads = 0
  const load = async () => ++loads
  assert.equal(await cachedJson('old', 60, load), '1')
  t.mock.timers.tick(59_000)
  assert.equal(await cachedJson('old', 60, load), '1')
  t.mock.timers.tick(1_000)
  assert.equal(await cachedJson('old', 60, load), '2')
})

test('an error is passed on and never stored', async () => {
  await assert.rejects(cachedJson('bad', 60, async () => { throw new Error('database down') }), /database down/)
  assert.equal(await cachedJson('bad', 60, async () => 'fine'), '"fine"')
})

test('allRows reads past the 1,000 row limit and passes errors on', async () => {
  const table = Array.from({ length: 2500 }, (_, id) => ({ id }))
  const capped = () => ({ range: async (from, to) => ({ data: table.slice(from, Math.min(to + 1, from + 1000)), error: null }) })
  assert.deepEqual(await allRows(capped), table)
  await assert.rejects(allRows(() => ({ range: async () => ({ data: null, error: new Error('no access') }) })), /no access/)
})

// In its own file, because the cache reads REDIS_URL once, when it is first imported.
import { after, test } from 'node:test'
import assert from 'node:assert/strict'

process.env.REDIS_URL = 'redis://127.0.0.1:1' // nothing listens here
const { cachedJson, closeCache } = await import('../lib/cache.js')
after(closeCache)

test('requests are still answered, and quickly, when Redis is down', async () => {
  let loads = 0
  const start = Date.now()
  for (let i = 1; i <= 3; i++) assert.equal(await cachedJson('key', 60, async () => ++loads), String(i))
  assert.equal(loads, 3)
  assert.ok(Date.now() - start < 1000)
})

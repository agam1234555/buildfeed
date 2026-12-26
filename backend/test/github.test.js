import { test } from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import axios from 'axios'
import { rateLimitWaitMs } from '../services/github.js'

const limited = headers => ({ response: { status: 403, headers } })

test('waits until the rate limit resets', () => {
  assert.equal(rateLimitWaitMs(limited({ 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '100' }), 90_000), 11_000)
  assert.equal(rateLimitWaitMs(limited({ 'retry-after': '5' })), 5000)
})

test('other errors are not treated as rate limits', () => {
  assert.equal(rateLimitWaitMs(limited({ 'x-ratelimit-remaining': '12' })), null)
  assert.equal(rateLimitWaitMs({ response: { status: 404, headers: {} } }), null)
  assert.equal(rateLimitWaitMs({}), null)
})

test('reads the headers of a real 403 reply', async t => {
  const server = http.createServer((req, res) => {
    res.writeHead(403, { 'X-RateLimit-Remaining': '0', 'X-RateLimit-Reset': '1' }).end()
  }).listen(0)
  t.after(() => server.close())
  const err = await axios.get(`http://127.0.0.1:${server.address().port}`, { proxy: false }).catch(e => e)
  assert.equal(rateLimitWaitMs(err), 1000)
})

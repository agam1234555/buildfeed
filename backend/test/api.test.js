// Runs the real Express app against a stand-in for Supabase, so no keys or network are needed.
import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const ROW = {
  id: 'u1', github_username: 'sample-user', name: 'Sample', momentum_score: 71, stack: ['Go'], is_claimed: true,
  personal_email: 'private@example.com', reg_no: 'RA000', email: 'private2@example.com', github_id: '1',
  projects: [{ id: 1, status: 'shipped' }, { id: 2, status: 'active' }],
}
const seen = []
let fake, api, base

const listen = (server) => new Promise((ok) => server.listen(0, '127.0.0.1', () => ok(`http://127.0.0.1:${server.address().port}`)))

before(async () => {
  fake = http.createServer((req, res) => {
    seen.push(decodeURIComponent(req.url.replaceAll('+', ' ')))
    const one = req.headers.accept?.includes('vnd.pgrst.object')
    res.writeHead(200, { 'Content-Type': 'application/json', 'Content-Range': '0-0/1' })
    res.end(JSON.stringify(one ? ROW : [ROW]))
  })
  process.env.SUPABASE_URL = await listen(fake)
  process.env.SUPABASE_SERVICE_KEY = 'test'
  const { app } = await import('../app.js')
  api = http.createServer(app)
  base = await listen(api)
})
after(() => { fake.close(); api.close(); fake.closeAllConnections(); api.closeAllConnections() })

test('a public profile never contains private fields', async () => {
  const body = await (await fetch(`${base}/users/sample-user`)).json()
  assert.equal(body.name, 'Sample')
  assert.deepEqual(body.projects.map((p) => p.status), ['active', 'shipped'])
  assert.doesNotMatch(JSON.stringify(body), /private|RA000|email|reg_no|github_id/)
})

test('a username cannot carry a command, a query string or a path', async () => {
  const marker = path.join(os.tmpdir(), `buildfeed-${process.pid}`)
  for (const name of [`octocat?x=$(touch ${marker})`, 'a;id', '../../x', 'a b', '-rf', '']) {
    const res = await fetch(`${base}/users/${encodeURIComponent(name)}/sync`, { method: 'POST' })
    assert.ok([400, 404].includes(res.status), `${name}: ${res.status}`)
  }
  assert.equal(fs.existsSync(marker), false)
})

test('sync is limited to 5 calls an hour', async () => {
  const res = await fetch(`${base}/users/a;b/sync`, { method: 'POST' })
  assert.equal(res.status, 429) // the test above already used the allowance
})

test('nobody can change another profile without signing in', async () => {
  const res = await fetch(`${base}/users/sample-user/claim`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"personal_email":"x@example.com"}' })
  assert.equal(res.status, 404)
})

test('search text cannot add its own filters', async () => {
  seen.length = 0
  await fetch(`${base}/feed?search=${encodeURIComponent('x%,is_claimed.eq.true)')}`)
  assert.match(seen[0], /ilike\.%x +is_claimed eq true%/)
  assert.doesNotMatch(seen[0], /,is_claimed\.eq/)
})

test('odd paging values fall back to sensible ones', async () => {
  const body = await (await fetch(`${base}/feed?page=-3&limit=abc`)).json()
  assert.deepEqual([body.page, body.limit, body.hasMore], [1, 20, false])
})

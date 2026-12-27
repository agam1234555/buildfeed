// Short-lived cache for public reads. Uses Redis when REDIS_URL is set, and this process's memory otherwise.
import { createClient } from 'redis'

const MAX_MEMORY_ENTRIES = 200
const memory = new Map()
const inFlight = new Map()

let redis = null
if (process.env.REDIS_URL) {
  redis = createClient({
    url: process.env.REDIS_URL,
    disableOfflineQueue: true, // fail at once while disconnected, so requests never wait for Redis
    socket: { reconnectStrategy: (tries) => Math.min(tries * 200, 5000) },
  })
  redis.on('error', (err) => console.error('[cache] Redis:', err.code || err.message))
  redis.connect().catch(() => {}) // already reported by the error handler
}

async function read(key) {
  if (redis) {
    if (!redis.isReady) return null
    try { return await redis.get(key) } catch { return null }
  }
  const hit = memory.get(key)
  if (!hit) return null
  if (hit.expires > Date.now()) return hit.text
  memory.delete(key)
  return null
}

async function write(key, text, seconds) {
  if (redis) {
    if (redis.isReady) await redis.set(key, text, { EX: seconds }).catch(() => {})
    return
  }
  if (memory.size >= MAX_MEMORY_ENTRIES) memory.delete(memory.keys().next().value) // oldest entry
  memory.set(key, { text, expires: Date.now() + seconds * 1000 })
}

/**
 * JSON text for `key`, from the cache or from `load()`. When many requests miss at the same moment, one runs
 * `load()` and the rest wait for its answer. Errors are passed on and never stored. A Redis failure only means a miss.
 */
export async function cachedJson(key, seconds, load) {
  if (inFlight.has(key)) return inFlight.get(key)
  const work = (async () => {
    const hit = await read(key)
    if (hit !== null) return hit
    const text = JSON.stringify(await load())
    await write(key, text, seconds)
    return text
  })()
  inFlight.set(key, work)
  try { return await work } finally { inFlight.delete(key) }
}

export async function closeCache() {
  memory.clear()
  if (redis?.isOpen) redis.destroy()
}

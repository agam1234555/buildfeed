import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import cron from 'node-cron'
import 'dotenv/config'

import authRoutes from './routes/auth.js'
import feedRoutes from './routes/feed.js'
import userRoutes from './routes/users.js'
import { recalculateAllScores } from './services/momentum.js'
import { syncAllUsers } from './services/sync.js'

const app = express()
app.set('trust proxy', 1) // Trust Railway reverse proxy for rate limiting
const PORT = process.env.PORT || 3001

// ─── Security ─────────────────────────────────────────────────────────────
app.use(helmet())
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}))

// ─── Rate limiting ────────────────────────────────────────────────────────
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 min
  max: 10000, // Increased for dev
  message: { error: 'Too many requests, slow down.' }
})
app.use(limiter)

// Stricter limit for sync endpoint
const syncLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5,
  message: { error: 'Sync rate limit exceeded. Try again later.' }
})

// ─── Body parsing ─────────────────────────────────────────────────────────
app.use(express.json())

// ─── Routes ───────────────────────────────────────────────────────────────
app.use('/auth', authRoutes)
app.use('/feed', feedRoutes)
app.use('/users', userRoutes)
app.use('/users/:username/sync', syncLimiter)

// ─── Health check ─────────────────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// ─── 404 ──────────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' })
})

// ─── Error handler ────────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('[error]', err.message)
  res.status(500).json({ error: 'Internal server error' })
})

// ─── Cron: recalculate momentum scores every 6 hours ─────────────────────
cron.schedule('0 */6 * * *', async () => {
  console.log('[cron] Recalculating momentum scores...')
  try {
    const results = await recalculateAllScores()
    console.log(`[cron] Updated ${results.length} users`)
  } catch (err) {
    console.error('[cron] Failed:', err.message)
  }
})

// ─── Cron: sync all GitHub data once a day at midnight ───────────────────
cron.schedule('0 0 * * *', async () => {
  console.log('[cron] Syncing all GitHub users...')
  try {
    await syncAllUsers()
    console.log('[cron] Finished syncing all users')
  } catch (err) {
    console.error('[cron] Failed GitHub sync:', err.message)
  }
})

app.listen(PORT, () => {
  console.log(`
  ┌─────────────────────────────────┐
  │  BuildFeed API running          │
  │  http://localhost:${PORT}           │
  └─────────────────────────────────┘
  `)
})

// services/email.js
// Resend email notifications for BuildFeed
// npm install resend

import { Resend } from 'resend'
import 'dotenv/config'

// Emails are optional: without a key the server still runs and just skips them.
const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null
async function send(message) {
  if (!resend) return console.log('[email] RESEND_API_KEY is not set, skipped:', message.subject)
  await resend.emails.send(message)
}

const FROM_EMAIL  = process.env.EMAIL_FROM  || 'BuildFeed <noreply@buildfeed.dev>'
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'your@email.com'
const APP_URL     = process.env.FRONTEND_URL || 'http://localhost:4000'

// ── Admin notification: new user claimed ──────────────────────────────────────
export async function sendAdminClaimNotification(user) {
  const { github_username, name, bio, location, momentum_score, is_claimed } = user

  await send({
    from:    FROM_EMAIL,
    to:      ADMIN_EMAIL,
    subject: `🔥 New builder joined BuildFeed: @${github_username}`,
    html: `
      <div style="font-family:monospace;background:#0a0a0a;color:#f0f0f0;padding:24px;border-radius:8px;max-width:480px">
        <div style="margin-bottom:16px">
          <span style="color:#00e676;font-size:18px;font-weight:700">Build</span>
          <span style="color:#f0f0f0;font-size:18px;font-weight:700">Feed</span>
        </div>

        <p style="color:#888;font-size:12px;margin-bottom:16px">New builder signed up</p>

        <div style="background:#111;border:1px solid #2a2a2a;border-radius:8px;padding:16px;margin-bottom:16px">
          <p style="color:#f0f0f0;font-size:14px;font-weight:600;margin:0 0 4px">@${github_username}</p>
          ${name ? `<p style="color:#888;font-size:12px;margin:0 0 4px">${name}</p>` : ''}
          ${bio  ? `<p style="color:#888;font-size:12px;margin:0 0 8px">${bio}</p>`  : ''}
          <div style="display:flex;gap:12px;flex-wrap:wrap">
            ${location       ? `<span style="color:#555;font-size:11px">📍 ${location}</span>`           : ''}
            <span style="color:#00e676;font-size:11px">⚡ ${momentum_score} momentum</span>
            <span style="color:#555;font-size:11px">${is_claimed ? '✓ Self-verified' : 'Pipeline match'}</span>
          </div>
        </div>

        <a href="${APP_URL}/profile/${github_username}"
           style="display:inline-block;background:#00e676;color:#0a0a0a;padding:8px 16px;
                  border-radius:6px;text-decoration:none;font-size:12px;font-weight:700">
          View profile →
        </a>
      </div>
    `,
  })
}

// ── Welcome email to new user ─────────────────────────────────────────────────
export async function sendWelcomeEmail(user, githubEmail) {
  if (!githubEmail) return  // GitHub email may be private

  const { github_username, name, momentum_score } = user

  await send({
    from:    FROM_EMAIL,
    to:      githubEmail,
    subject: `Welcome to BuildFeed, @${github_username} 🔥`,
    html: `
      <div style="font-family:monospace;background:#0a0a0a;color:#f0f0f0;padding:24px;border-radius:8px;max-width:480px">
        <div style="margin-bottom:20px">
          <span style="color:#00e676;font-size:20px;font-weight:700">Build</span>
          <span style="color:#f0f0f0;font-size:20px;font-weight:700">Feed</span>
        </div>

        <p style="color:#f0f0f0;font-size:16px;font-weight:600;margin:0 0 8px">
          Hey ${name || github_username} 👋
        </p>

        <p style="color:#888;font-size:13px;line-height:1.6;margin:0 0 20px">
          Your profile is live on BuildFeed — the SRM student builder directory
          ranked by what you ship, not what you post.
        </p>

        <div style="background:#111;border:1px solid #2a2a2a;border-radius:8px;padding:16px;margin-bottom:20px">
          <p style="color:#888;font-size:11px;margin:0 0 4px">Your momentum score</p>
          <p style="color:#00e676;font-size:28px;font-weight:700;margin:0">${momentum_score}<span style="color:#555;font-size:14px">/100</span></p>
          <p style="color:#555;font-size:11px;margin:4px 0 0">Updates automatically as you commit</p>
        </div>

        <p style="color:#888;font-size:12px;margin:0 0 16px">
          Your profile syncs with GitHub automatically. Keep shipping and your score will rise.
        </p>

        <a href="${APP_URL}/profile/${github_username}"
           style="display:inline-block;background:#00e676;color:#0a0a0a;padding:10px 20px;
                  border-radius:6px;text-decoration:none;font-size:13px;font-weight:700;margin-bottom:16px">
          View your profile →
        </a>

        <p style="color:#333;font-size:11px;margin:16px 0 0">
          BuildFeed · SRM KTR Builder Directory
        </p>
      </div>
    `,
  })
}

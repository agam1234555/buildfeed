# BuildFeed

[![Test and deploy](https://github.com/agam1234555/buildfeed/actions/workflows/pages.yml/badge.svg)](https://github.com/agam1234555/buildfeed/actions/workflows/pages.yml)

A leaderboard for student developers that ranks people by what they build, not by followers. BuildFeed reads public GitHub activity, turns it into a momentum score from 0 to 100, and gives every builder a profile with their projects, stack and commit heatmap.

**[Open the live demo](https://agam1234555.github.io/buildfeed/)**. It runs in the browser with ten made-up builders, so it needs no login and shows nobody's real data.

![Feed ranked by momentum](docs/feed.png)

**Stack:** Next.js 16, React 19, TypeScript, Tailwind CSS 4, SWR, Express 5, Supabase (PostgreSQL), GitHub OAuth, node-cron, Redis (optional)

**Checks:** 17 backend tests run against a stand-in database on every push.

## Contents

1. [Features](#1-features)
2. [Screenshots](#2-screenshots)
3. [How it works](#3-how-it-works)
4. [Run the demo locally](#4-run-the-demo-locally)
5. [Run the full app](#5-run-the-full-app)
6. [Bugs found and fixed](#6-bugs-found-and-fixed)
7. [Security](#7-security)
8. [Known limits](#8-known-limits)
9. [Interview cheat sheet](#9-interview-cheat-sheet)

## 1. Features

- **Feed:** builders sorted by momentum, latest activity or number of repositories, with more loading as you go.
- **Discover:** search by name, username or bio, and filter by one or more technologies.
- **Profiles:** projects grouped as building, shipped or abandoned, with a 12-month commit heatmap.
- **Claiming:** a student signs in with GitHub to mark their profile as verified.
- **Automatic updates:** GitHub data syncs once a day and scores are recalculated every six hours.

## 2. Screenshots

| Builder profile | Search by stack |
| --- | --- |
| ![Profile with score and heatmap](docs/profile.png) | ![Discover page filtered to Python](docs/discover.png) |

## 3. How it works

```mermaid
graph TD
    %% Define Node Colors
    classDef frontend fill:#0a0a0a,stroke:#00e676,stroke-width:2px,color:#fff;
    classDef backend fill:#1f2937,stroke:#60a5fa,stroke-width:2px,color:#fff;
    classDef db fill:#064e3b,stroke:#10b981,stroke-width:2px,color:#fff;
    classDef external fill:#4b5563,stroke:#9ca3af,stroke-width:2px,color:#fff;

    %% Nodes
    Client((Client Browser)):::external
    NextJS[Next.js Frontend\nReact / Tailwind]:::frontend
    Express[Express Backend API\nNode.js]:::backend
    Supabase[(Supabase DB\nPostgreSQL)]:::db
    Workers[Background Sync Workers\nCron Jobs]:::backend
    GitHubAPI[GitHub REST API]:::external

    %% Connections
    Client <--> |HTTPS| NextJS
    NextJS <--> |REST / JSON| Express
    Express <--> |queries| Supabase
    Workers --> |Upsert Data| Supabase
    Workers <--> |Fetch Repos & Commits| GitHubAPI
    Express <--> |OAuth Token Exchange| GitHubAPI
```

| Folder | What is in it |
| --- | --- |
| `frontend/app` | Feed, discover, profile and sign-in pages |
| `frontend/services` | API client, and the sample data used by the demo |
| `backend/routes` | Feed, user and GitHub sign-in endpoints |
| `backend/services` | GitHub fetching, scoring, syncing and email |
| `backend/lib/validate.js` | Input checks and the list of fields that may be public |
| `backend/test` | API and scoring tests |

## 4. Run the demo locally

You need Node.js 20.9 or newer. No keys are needed.

```bash
git clone https://github.com/agam1234555/buildfeed.git
cd buildfeed/frontend
npm install
npm run dev:demo
```

Open http://localhost:4000. In Windows PowerShell, use `$env:NEXT_PUBLIC_DEMO=1; npm run dev` as the last command.

## 5. Run the full app

You need a Supabase project, a GitHub OAuth app and a GitHub access token.

Create `backend/.env`:

```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_KEY=your_service_role_key
GITHUB_CLIENT_ID=your_oauth_client_id
GITHUB_CLIENT_SECRET=your_oauth_client_secret
GITHUB_TOKEN=your_access_token
FRONTEND_URL=http://localhost:4000
BACKEND_URL=http://localhost:3001
# Optional. Without it, the cache lives in the server's memory.
REDIS_URL=
# Optional. Without it, no emails are sent.
RESEND_API_KEY=
```

Create `frontend/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:3001
```

Then start each part in its own terminal:

```bash
cd backend && npm install && npm start
cd frontend && npm install && npm run dev
```

Run the tests with `npm test` inside `backend`.

## 6. Bugs found and fixed

| Bug | Cause | Fix |
|---|---|---|
| The site had almost no spacing | A CSS reset outside a layer overrode every Tailwind padding and margin | Removed it (`globals.css`) |
| Loading more replaced the feed | Each new page overwrote the last one | Pages are added together |
| The server would not start without an email key | The email client was always created | Email is optional |
| The sync limit never applied | It was added after the routes | Added before them (`app.js`) |
| The totals would have stopped at 1,000 builders | Supabase returns at most 1,000 rows by default | Counted in the database (`feed.js`) |
| Scoring and the nightly sync would have skipped builders past the first 1,000 | The same row limit | Read page by page (`pages.js`) |

### Feed speed

Public reads are cached for 60 seconds (feed) and 5 minutes (counts), in Redis when `REDIS_URL` is set and in the server's memory otherwise. When many requests miss at once, only one asks the database. If Redis stops, requests go to the database.

Local test on a 4-core machine: 7,409 made-up builders with 59,272 projects in PostgreSQL behind PostgREST, 50 connections for 5 seconds on the first feed page.

| Version | Requests per second | Slowest 1% | Database calls |
|---|---:|---:|---:|
| Before, no index on the score | 11 | 4,678 ms | one per request |
| With the index in `backend/db/002_feed_indexes.sql` | 757 | 117 ms | one per request |
| Index and Redis cache | 5,420 | 16 ms | 1 in total |

These are local numbers, not measurements of the live site. Later pages are slower, because the database steps over every earlier builder.

## 7. Security

- Usernames are checked against GitHub's rules before use, and syncing no longer goes through a shell command.
- The API returns a fixed list of public fields. Email addresses and registration numbers are never sent.
- Search text is cleaned before it reaches a database filter.
- Syncing is rate limited.

The tests cover these rules.

## 8. Known limits

- Sign-in keeps only a user ID in the browser. It needs a signed session before any page that edits private data is added.
- `backend/db` holds the profile-claiming change only. The full database schema is not in this repository yet.
- Momentum measures public GitHub activity, so private work does not count.
- The Discover page loads at most 1,000 builders and searches only those.

## 9. Interview cheat sheet

**How is momentum calculated?** Up to 30 points for repositories updated in the last month, 20 for the last quarter, 15 for the year, 20 for a recent push and 15 for the number of repositories.

**How do you stop private data from leaking?** The API builds each reply from a list of allowed fields, so a new database column stays private by default.

**How are the tests run without a database?** A small stand-in server answers in place of Supabase, while the real Express app runs.

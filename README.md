# BuildFeed

A leaderboard for student developers that ranks people by what they build, not by followers. BuildFeed reads public GitHub activity, turns it into a momentum score from 0 to 100, and gives every builder a profile with their projects, stack and commit heatmap.

**[Open the live demo](https://agam1234555.github.io/buildfeed/)**. It runs in the browser with ten made-up builders, so it needs no login and shows nobody's real data.

![Feed ranked by momentum](docs/feed.png)

**Stack:** Next.js 16, React 19, TypeScript, Tailwind CSS 4, SWR, Express 5, Supabase (PostgreSQL), GitHub OAuth, node-cron

**Checks:** 9 backend tests run against a stand-in database on every push.

## Contents

- [Features](#features)
- [Screenshots](#screenshots)
- [How it works](#how-it-works)
- [Run the demo locally](#run-the-demo-locally)
- [Run the full app](#run-the-full-app)
- [Security](#security)
- [Known limits](#known-limits)

## Features

- **Feed:** builders sorted by momentum, latest activity or number of repositories, with more loading as you go.
- **Discover:** search by name, username or bio, and filter by one or more technologies.
- **Profiles:** projects grouped as building, shipped or abandoned, with a 12-month commit heatmap.
- **Claiming:** a student signs in with GitHub to mark their profile as verified.
- **Automatic updates:** GitHub data syncs once a day and scores are recalculated every six hours.

## Screenshots

| Builder profile | Search by stack |
| --- | --- |
| ![Profile with score and heatmap](docs/profile.png) | ![Discover page filtered to Python](docs/discover.png) |

## How it works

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

## Run the demo locally

You need Node.js 20.9 or newer. No keys are needed.

```bash
git clone https://github.com/agam1234555/buildfeed.git
cd buildfeed/frontend
npm install
npm run dev:demo
```

Open http://localhost:4000. In Windows PowerShell, use `$env:NEXT_PUBLIC_DEMO=1; npm run dev` as the last command.

## Run the full app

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

## Security

- Usernames are checked against GitHub's rules before use, and syncing no longer goes through a shell command.
- The API returns a fixed list of public fields. Email addresses and registration numbers are never sent.
- Search text is cleaned before it reaches a database filter.
- Syncing is rate limited.

The tests cover these rules.

## Known limits

- Sign-in keeps only a user ID in the browser. It needs a signed session before any page that edits private data is added.
- `backend/db` holds the profile-claiming change only. The full database schema is not in this repository yet.
- Momentum measures public GitHub activity, so private work does not count.

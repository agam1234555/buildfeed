<div align="center">
  <img src="https://raw.githubusercontent.com/github/explore/80688e429a7d4ef2fca1e82350fe8e3517d3494d/topics/terminal/terminal.png" width="80" alt="Terminal Icon" />
  <h1>BuildFeed</h1>
  <p><em>No followers. No influencers. Just builders.</em></p>
  <p>An automated, commit-driven leaderboard and portfolio network specifically designed for university students to showcase what they actually ship.</p>
</div>

---

## ⚡ What is BuildFeed?

BuildFeed is a live platform that tracks, ranks, and visualizes student developers based on a proprietary **Momentum Score**. Instead of relying on social metrics like followers or stars, BuildFeed connects directly to a student's GitHub account and continuously monitors their commit activity, shipped repositories, and consistency over time.

- **Automated Sync**: Background workers fetch repository data and commit histories.
- **Dynamic Leaderboards**: Ranks builders by Momentum, Recent Activity, and Shipped Projects.
- **Instant Portfolios**: Automatically generates stunning developer profiles with activity heatmaps and stack badges.
- **Claim & Verify**: Students can claim their pre-enriched profiles using GitHub OAuth.

## 🏗️ Architecture

BuildFeed is built on a modern, decoupled architecture designed for speed and real-time background processing.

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
    Express <--> |pg_stat / API| Supabase
    Workers --> |Upsert Data| Supabase
    Workers <--> |Fetch Repos & Commits| GitHubAPI
    Express <--> |OAuth Token Exchange| GitHubAPI
```

## 🔄 Core Workflows

### 1. Data Ingestion & Scoring Pipeline
The backend runs scheduled cron jobs that automatically parse student GitHub activity to calculate the Momentum Score.

```mermaid
sequenceDiagram
    participant Cron as Sync Worker
    participant API as GitHub API
    participant DB as Supabase
    
    Cron->>DB: Fetch list of users (last_synced > 24h)
    loop Every User
        Cron->>API: Fetch Top 100 Repositories
        API-->>Cron: Repo JSON Data
        Cron->>Cron: Calculate Momentum Score based on Recency
        Cron->>Cron: Analyze Repo Languages (Tech Stack)
        Cron->>Cron: Categorize Projects (Shipped / WIP)
        Cron->>DB: Upsert updated User & Projects
    end
```

### 2. Authentication & Profile Claiming
When a student logs in, the system checks if they exist in the pre-enriched university CSV database. If they don't, it creates a fresh profile instantly.

```mermaid
flowchart TD
    A[User clicks 'Login with GitHub'] --> B[GitHub OAuth Authorization]
    B --> C{User exists in DB?}
    C -->|Yes| D[Mark profile as `is_claimed: true`]
    C -->|No| E[Create new profile with `momentum: 0`]
    E --> F[Trigger Background Sync Asynchronously]
    D --> G[Redirect to Frontend Profile Page]
    F --> G
```

## 🛠️ Tech Stack

### Frontend
- **Framework**: [Next.js](https://nextjs.org/) (App Router, Server Components)
- **Styling**: Tailwind CSS (Custom Dark/Neon aesthetic)
- **Icons**: Lucide React & Tabler Icons
- **Data Fetching**: Native Fetch (Server side) & SWR (Client side)

### Backend
- **Server**: Node.js with [Express](https://expressjs.com/)
- **Database**: [Supabase](https://supabase.com/) (PostgreSQL)
- **Authentication**: Custom GitHub OAuth Implementation
- **Workers**: Node.js scripts (`sync_github_data.js`, `sync_commit_activity.js`)

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- A Supabase Project
- A GitHub OAuth App (for Client ID / Secret)
- A GitHub Personal Access Token (for API limit extensions)

### 1. Clone & Install
```bash
git clone https://github.com/yourusername/buildfeed.git
cd buildfeed

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 2. Environment Variables
Create a `.env` file in the `backend` directory:
```env
# Backend / backend/.env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_KEY=your_service_role_key

GITHUB_CLIENT_ID=your_oauth_client_id
GITHUB_CLIENT_SECRET=your_oauth_client_secret
GITHUB_TOKEN=your_personal_access_token

FRONTEND_URL=http://localhost:4000
BACKEND_URL=http://localhost:3001
PORT=3001
```

Create a `.env.local` file in the `frontend` directory:
```env
# Frontend / frontend/.env.local
NEXT_PUBLIC_API_URL=http://localhost:3001
```

### 3. Database Setup
1. Run the schema SQL found in `backend/auth/schema_patch_v2.sql` (if applicable) in your Supabase SQL Editor to create the `users` and `projects` tables.
2. (Optional) Run the ingestion script to populate data from a CSV:
   ```bash
   cd backend
   node scripts/import_srm_data.js SRM_V4_HIGH.csv
   ```

### 4. Run Locally
Start the backend API (Runs on Port 3001):
```bash
cd backend
npm run dev
```

Start the Next.js Frontend (Runs on Port 4000):
```bash
cd frontend
npm run dev
```

Visit `http://localhost:4000` to view the application!

## 📜 License
MIT License. Created by [Yashvardhan / Agam] and the BuildFeed team.

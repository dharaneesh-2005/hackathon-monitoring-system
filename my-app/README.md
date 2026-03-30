# AI Hackathon Monitor

A real-time hackathon monitoring system that tracks team progress through periodic screenshots and AI-powered analysis.

## Features

- **Screenshot Analysis**: Every minute, team member screens are analyzed using Groq's llama-4-scout model
- **AI Detection**: Detects if teams are using AI to build their projects vs using it as assistance
- **Progress Tracking**: 15-minute summaries with dual-model assessment (GPT OSS 120B + Llama 70B)
- **Real-time Dashboard**: Live team progress with AI flag indicators
- **Sequential Processing**: Queue-based system ensures one analysis at a time

## Architecture

```
Electron App → POST /api/capture → Queue → Groq Vision API → PostgreSQL
                                                              ↓ (every 15th)
                                                    Parallel GPT + Llama → Mean Score → Dashboard
```

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Database**: PostgreSQL (Neon) with Prisma ORM
- **AI Models**: Groq API (llama-4-scout, GPT OSS 120B, llama-3.3-70b)
- **Queue**: In-memory singleton with sequential processing
- **UI**: React + Tailwind CSS

## Setup

### 1. Clone and Install

```bash
cd my-app
npm install
```

### 2. Environment Variables

Copy `.env.example` to `.env` and fill in:

```env
# Database (Neon PostgreSQL)
DATABASE_URL="postgresql://user:password@ep-xxx.neon.tech/dbname?sslmode=require"

# Groq API - Get from https://console.groq.com
GROQ_API_KEY="gsk_your_api_key_here"

# App Configuration
NEXT_PUBLIC_APP_URL="http://localhost:3000"
NODE_ENV="development"
```

### 3. Database Setup

```bash
# Run migrations
npx prisma migrate dev --name init

# Generate Prisma client
npx prisma generate
```

### 4. Run Development Server

```bash
npm run dev
```

Visit http://localhost:3000

## API Endpoints

### POST /api/capture
Receive screenshot data from Electron applications.

**Request Body:**
```json
{
  "userId": "uuid",
  "teamId": "uuid",
  "timestamp": "2026-03-30T04:33:41.309Z",
  "image": "base64encodedstring...",
  "countCycle": 1
}
```

### GET /api/teams
List all teams with current progress.

### GET /api/queue/status
Check queue health and processing status.

## How It Works

1. **Electron apps** send screenshots every minute to `/api/capture`
2. **Queue system** processes one image at a time (sequential)
3. **Groq llama-4-scout** analyzes the image for activity and AI usage
4. Every **15th minute**, the last 15 analyses are sent to:
   - GPT OSS 120B for progress assessment
   - Llama 70B for independent evaluation
5. **Mean score** is calculated from both models
6. **Dashboard** updates every 30 seconds with latest data

## AI Detection Philosophy

The system uses a **conservative approach** to AI detection:

- **Flagged**: Copy-pasting large AI code blocks, AI writing core architecture
- **Not Flagged**: Using AI for debugging, explanations, research

This ensures teams aren't falsely accused while still catching genuine AI dependency.

## Project Structure

```
my-app/
├── app/
│   ├── api/
│   │   ├── capture/route.ts      # Main entry point
│   │   ├── teams/route.ts        # Team management
│   │   └── queue/status/route.ts # Queue monitoring
│   ├── dashboard/                # Dashboard UI
│   └── page.tsx                  # Landing page
├── lib/
│   ├── db.ts                     # Prisma client
│   ├── queue.ts                  # Sequential queue
│   ├── groq.ts                   # Groq API client
│   ├── prompts.ts                # System prompts
│   └── services/summary.ts       # Summary generation
├── prisma/schema.prisma          # Database schema
└── types/index.ts                # TypeScript types
```

## Deployment

### Vercel (Recommended)

1. Push to GitHub
2. Connect to Vercel
3. Add environment variables in Vercel dashboard
4. Deploy

### Database (Neon)

1. Create project at https://neon.tech
2. Get connection string
3. Add to `DATABASE_URL` environment variable

## License

MIT

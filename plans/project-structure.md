# Project Structure - AI Hackathon Monitor

## Directory Layout

```
my-app/
├── app/                          # Next.js App Router
│   ├── api/                      # API Routes
│   │   ├── capture/              # POST /api/capture
│   │   │   └── route.ts
│   │   ├── teams/                # Team endpoints
│   │   │   ├── route.ts          # GET /api/teams, POST /api/teams
│   │   │   └── [teamId]/
│   │   │       ├── route.ts      # GET /api/teams/[teamId]
│   │   │       ├── summaries/
│   │   │       │   └── route.ts  # GET /api/teams/[teamId]/summaries
│   │   │       └── activities/
│   │   │           └── route.ts  # GET /api/teams/[teamId]/activities
│   │   └── queue/
│   │       └── status/
│   │           └── route.ts      # GET /api/queue/status
│   ├── dashboard/                # Dashboard UI
│   │   ├── page.tsx              # Main dashboard
│   │   ├── layout.tsx            # Dashboard layout
│   │   └── components/
│   │       ├── TeamCard.tsx
│   │       ├── ProgressChart.tsx
│   │       ├── ActivityFeed.tsx
│   │       └── AIFlagIndicator.tsx
│   ├── layout.tsx                # Root layout
│   └── page.tsx                  # Landing page
├── lib/                          # Core utilities
│   ├── db.ts                     # Prisma client singleton
│   ├── queue.ts                  # In-memory queue system
│   ├── groq.ts                   # Groq API client
│   ├── prompts.ts                # System prompts
│   └── utils.ts                  # Helper functions
├── services/                     # Business logic
│   ├── analysis.ts               # Image analysis service
│   ├── summary.ts                # Progress summary service
│   └── socket.ts                 # WebSocket handler
├── prisma/
│   └── schema.prisma             # Database schema
├── types/
│   └── index.ts                  # TypeScript types
├── public/                       # Static assets
├── .env                          # Environment variables
├── .env.example                  # Environment template
├── next.config.js                # Next.js config
├── tailwind.config.ts            # Tailwind config
├── tsconfig.json                 # TypeScript config
└── package.json
```

## Key Files Description

### Core Application

| File | Purpose |
|------|---------|
| `app/api/capture/route.ts` | Main entry point for Electron app data |
| `lib/queue.ts` | Sequential processing queue implementation |
| `lib/groq.ts` | Groq API integration with retry logic |
| `services/analysis.ts` | Image analysis orchestration |
| `services/summary.ts` | 15-minute summary generation |

### Database

| File | Purpose |
|------|---------|
| `prisma/schema.prisma` | Full database schema definition |
| `lib/db.ts` | Prisma client singleton |

### Configuration

| File | Purpose |
|------|---------|
| `.env` | Environment variables (not committed) |
| `.env.example` | Template for environment setup |
| `next.config.js` | Next.js configuration |

## Dependencies

### Production
```json
{
  "next": "^14.x",
  "react": "^18.x",
  "@prisma/client": "^5.x",
  "groq-sdk": "^0.x",
  "socket.io": "^4.x",
  "socket.io-client": "^4.x",
  "zod": "^3.x"
}
```

### Development
```json
{
  "prisma": "^5.x",
  "typescript": "^5.x",
  "tailwindcss": "^3.x",
  "@types/node": "^20.x",
  "@types/react": "^18.x"
}
```

## Environment Variables

```bash
# Database (Neon PostgreSQL)
DATABASE_URL="postgresql://user:password@ep-xxx.neon.tech/dbname?sslmode=require"

# Groq API
GROQ_API_KEY="gsk_your_api_key_here"

# App Configuration
NEXT_PUBLIC_APP_URL="http://localhost:3000"
NODE_ENV="development"

# Queue Settings
QUEUE_RETRY_ATTEMPTS=3
QUEUE_RETRY_DELAY_MS=1000
ANALYSIS_TIMEOUT_MS=30000

# WebSocket (optional - for real-time)
SOCKET_IO_ENABLED=true
```

## Database Schema Summary

### Tables
1. **Team** - Hackathon teams
2. **User** - Team members
3. **ImageCapture** - Raw screenshot data from Electron
4. **ImageAnalysis** - Groq analysis results
5. **ProgressSummary** - 15-minute aggregated summaries

### Relationships
```
Team 1:N User
Team 1:N ProgressSummary
User 1:N ImageCapture
User 1:N ImageAnalysis
ImageCapture 1:1 ImageAnalysis
```

## Processing Flow

```
Electron App → POST /api/capture
                    ↓
            Validation (Zod)
                    ↓
            Add to Queue
                    ↓
            Sequential Processing
                    ↓
            Groq Vision API Call
                    ↓
            Store Analysis Result
                    ↓
            Check countCycle === 15?
                    ↓
            Yes → Trigger Summary
                    ↓
            Parallel GPT + Llama Calls
                    ↓
            Calculate Mean Score
                    ↓
            Store Summary
                    ↓
            Emit WebSocket Event
```

## Queue Implementation

The queue is implemented as an in-memory singleton with:
- Sequential processing (one at a time)
- Automatic retry on failure (3 attempts)
- Dead letter queue for failed items
- WebSocket notifications for status

## WebSocket Events

| Event | Direction | Description |
|-------|-----------|-------------|
| `analysis:complete` | Server → Client | New image analyzed |
| `summary:complete` | Server → Client | 15-min summary ready |
| `queue:update` | Server → Client | Queue status changed |
| `subscribe:team` | Client → Server | Subscribe to team updates |

## Security Considerations

1. **API Key Protection**: Groq key only on server
2. **Image Size Limits**: Max 5MB per image
3. **Rate Limiting**: 60 req/min per team
4. **Input Validation**: Zod schema validation
5. **CORS**: Restrict to known origins
6. **Data Retention**: Auto-delete images after 24h

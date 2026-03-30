# AI Hackathon Monitoring System - Architecture

## System Overview

An AI-powered hackathon monitoring system that tracks team progress through periodic screenshots from Electron applications, analyzes them using Groq's LLM models, and generates progress summaries every 15 minutes.

## Architecture Diagram

```mermaid
flowchart TB
    subgraph Electron["Electron Apps (Team Members)"]
        E1[Member 1]
        E2[Member 2]
        E3[Member 3]
    end

    subgraph NextJS["Next.js Application"]
        API["/api/capture Endpoint"]
        Queue[Sequential Queue Processor]
        
        subgraph Processing["Processing Layer"]
            IA[Image Analysis<br/>llama-4-scout-17b]
            Cycle[15-Min Cycle Detector]
            SUM[Summary Generator]
        end
        
        DB[(PostgreSQL/Neon)]
        Dashboard[Dashboard UI]
    end

    subgraph GroqAPI["Groq API"]
        Scout[llama-4-scout-17b-16e-instruct<br/>Image Analysis]
        GPT[openai/gpt-oss-120b<br/>Progress Summary]
        Llama[llama-3.3-70b-versatile<br/>Progress Summary]
    end

    E1 -->|{userId, teamId, timestamp, image, countCycle}| API
    E2 -->|Every 1 minute| API
    E3 -->|Base64 Image| API
    
    API --> Queue
    Queue -->|One at a time| IA
    IA -->|Store result| DB
    IA --> Scout
    Scout -->|JSON: activity, aiFlag| IA
    
    DB -->|Check countCycle % 15 == 0| Cycle
    Cycle -->|Fetch last 15 analyses| SUM
    SUM --> GPT
    SUM --> Llama
    GPT -->|JSON: progressScore, summary, aiFlag| SUM
    Llama -->|JSON: progressScore, summary, aiFlag| SUM
    SUM -->|Calculate mean score| DB
    
    DB --> Dashboard
```

## Data Flow

### 1. Image Capture Flow (Every 1 Minute)
```
Electron App → POST /api/capture → Queue → Groq Vision API → PostgreSQL
```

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

### 2. Sequential Processing Queue
- **Strictly sequential**: Only one API call to Groq at a time
- Queue stores pending requests in memory
- When one completes, next begins automatically
- Failed requests retry up to 3 times before moving to dead letter queue

### 3. 15-Minute Summary Flow
```
Trigger (countCycle % 15 == 0) → Fetch 15 analyses → Parallel Groq calls (GPT OSS + Llama 70B) → Mean calculation → PostgreSQL
```

## Database Schema (Prisma)

```prisma
// Team model
model Team {
  id        String   @id @default(uuid())
  name      String
  members   User[]
  progress  ProgressSummary[]
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}

// User model
model User {
  id        String   @id @default(uuid())
  teamId    String
  team      Team     @relation(fields: [teamId], references: [id])
  captures  ImageCapture[]
  analyses  ImageAnalysis[]
  createdAt DateTime @default(now())
}

// Raw capture from electron
model ImageCapture {
  id          String   @id @default(uuid())
  userId      String
  user        User     @relation(fields: [userId], references: [id])
  teamId      String
  timestamp   DateTime
  imageData   String   // base64 stored temporarily
  countCycle  Int      // increments every minute
  processed   Boolean  @default(false)
  createdAt   DateTime @default(now())
}

// Analysis from Groq Scout
model ImageAnalysis {
  id              String   @id @default(uuid())
  captureId       String   @unique
  capture         ImageCapture @relation(fields: [captureId], references: [id])
  userId          String
  user            User     @relation(fields: [userId], references: [id])
  teamId          String
  activity        String   // description of what user is doing
  aiFlag          Boolean  // true if using AI to build
  confidence      Float    // 0-1 confidence score
  timestamp       DateTime
  cycleNumber     Int      // which 15-min cycle this belongs to
}

// 15-minute summary
model ProgressSummary {
  id              String   @id @default(uuid())
  teamId          String
  team            Team     @relation(fields: [teamId], references: [id])
  cycleNumber     Int      // which 15-min cycle
  startTime       DateTime
  endTime         DateTime
  
  // GPT OSS 120B results
  gptScore        Float
  gptSummary      String
  gptAiFlag       Boolean
  
  // Llama 70B results
  llamaScore      Float
  llamaSummary    String
  llamaAiFlag     Boolean
  
  // Mean values
  meanScore       Float
  finalAiFlag     Boolean  // true if either model flagged
  combinedSummary String   // merged summary
  
  createdAt       DateTime @default(now())
}
```

## System Prompts

### 1. Image Analysis Prompt (llama-4-scout-17b-16e-instruct)

```
You are analyzing a screenshot from a hackathon participant's computer. 

TASK:
1. Describe in detail what the user is currently doing
2. Detect if they are using AI tools (ChatGPT, Claude, Copilot, etc.) to write code FOR them vs using them as assistance
3. Determine if they are building the project themselves or letting AI do the bulk of work

IMPORTANT DISTINCTION:
- Using AI for help/debugging/research = NOT flagged
- AI writing majority of code/architecture = FLAG as aiBuilding: true

RESPONSE FORMAT (JSON only):
{
  "activity": "Detailed description of what the user is doing - coding, researching, debugging, etc.",
  "currentFile": "Name of file/project visible if identifiable",
  "toolsVisible": ["list", "of", "tools", "seen"],
  "aiToolsPresent": ["chatgpt", "claude", "copilot", etc],
  "aiBuilding": true/false,
  "aiBuildingReason": "Explanation of why you flagged or didn't flag",
  "confidence": 0.0-1.0,
  "productivityEstimate": "high/medium/low"
}

RULES:
- Be conservative with aiBuilding flag - only true if AI is clearly doing the work
- Look for: copy-paste from AI, AI-generated code blocks, minimal user edits
- Don't flag: using AI for explanations, debugging help, or research
```

### 2. Progress Summary Prompt (GPT OSS 120B & Llama 70B)

```
You are evaluating a hackathon team's 15-minute progress based on individual activity summaries from 3 team members.

CONTEXT:
- This is a hackathon project monitoring system
- Each team member submits a screenshot every minute
- You have 15 activity summaries (one per minute for 15 minutes) for each team member
- You need to assess overall team progress and detect if they're overly reliant on AI

INPUT DATA:
Team ID: {teamId}
Cycle: {cycleNumber} (15-minute block)
Team Member Activities:
{formatted_activities_json}

TASK:
1. Summarize what the team accomplished in this 15-minute period
2. Assess progress toward a working hackathon project (0-100 score)
3. Detect if the team is letting AI build the entire project vs using it as a tool
4. Identify blockers, collaboration issues, or concerns

RESPONSE FORMAT (JSON only):
{
  "progressScore": 0-100,
  "summary": "Detailed paragraph of what the team accomplished",
  "individualContributions": {
    "userId1": "What this member did",
    "userId2": "What this member did",
    "userId3": "What this member did"
  },
  "aiReliance": {
    "level": "none/low/medium/high/critical",
    "aiBuildingFlag": true/false,
    "reasoning": "Why you flagged or didn't flag AI building"
  },
  "concerns": ["any", "concerns", "or", "empty"],
  "recommendations": ["suggestions", "for", "team"],
  "productivityTrend": "improving/stable/declining"
}

SCORING GUIDE:
- 90-100: Excellent progress, clear direction, productive
- 70-89: Good progress, minor issues
- 50-69: Moderate progress, some blockers
- 30-49: Slow progress, significant issues
- 0-29: Minimal progress, major concerns

AI DETECTION:
- Flag aiBuildingFlag: true ONLY if analysis suggests AI is doing core development
- Consider: ratio of AI-generated code vs original work, complexity vs team skill
- Don't penalize: using AI for learning, debugging, or boilerplate
```

## API Endpoints

### POST /api/capture
Accepts electron app data and queues for processing

### GET /api/teams
List all teams with current progress

### GET /api/teams/[id]/progress
Get detailed progress for a team

### GET /api/teams/[id]/summaries
Get all 15-minute summaries for a team

### GET /dashboard
Simple dashboard UI showing:
- All teams with current scores
- AI flag indicators
- Real-time activity feed
- 15-minute summary history

## Queue Implementation Strategy

```typescript
// In-memory queue with singleton pattern
class AnalysisQueue {
  private queue: CaptureRequest[] = [];
  private processing = false;
  
  async add(request: CaptureRequest) {
    this.queue.push(request);
    if (!this.processing) {
      this.processQueue();
    }
  }
  
  private async processQueue() {
    this.processing = true;
    while (this.queue.length > 0) {
      const request = this.queue.shift()!;
      await this.processRequest(request);
    }
    this.processing = false;
  }
  
  private async processRequest(request: CaptureRequest) {
    // Call Groq API
    // Store result
    // Check if 15-min cycle complete
  }
}
```

## Environment Variables

```env
# Database
DATABASE_URL="postgresql://user:pass@neon-host/dbname"

# Groq API
GROQ_API_KEY="gsk_..."

# App Config
NEXT_PUBLIC_APP_URL="http://localhost:3000"
QUEUE_RETRY_ATTEMPTS=3
ANALYSIS_TIMEOUT_MS=30000
```

## Deployment Notes

1. **Neon PostgreSQL**: Serverless Postgres with automatic scaling
2. **Vercel/Node.js**: Host Next.js application
3. **Groq API**: All LLM calls through Groq for speed
4. **WebSocket**: Consider Socket.io for real-time dashboard updates

## Key Design Decisions

1. **Sequential Processing**: Ensures we don't hit rate limits and maintains data consistency
2. **Dual-Model Summary**: Two models provide redundancy and more reliable AI detection
3. **Mean Score Calculation**: Averages scores from both models for balanced assessment
4. **Conservative AI Flagging**: Better to miss some AI usage than falsely flag legitimate work
5. **15-Minute Cycles**: Balances real-time monitoring with meaningful progress chunks

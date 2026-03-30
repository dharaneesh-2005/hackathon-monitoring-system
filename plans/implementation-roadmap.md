# Implementation Roadmap - AI Hackathon Monitor

## Phase 1: Project Setup & Database (Steps 1-3)

### Step 1: Initialize Next.js Project
```bash
npx create-next-app@latest my-app --typescript --tailwind --eslint --app --src-dir=false --import-alias="@/*"
cd my-app
```

### Step 2: Install Dependencies
```bash
# Core dependencies
npm install @prisma/client groq-sdk zod socket.io socket.io-client

# Development dependencies
npm install -D prisma @types/node
```

### Step 3: Database Setup
1. Create Neon PostgreSQL database
2. Initialize Prisma:
   ```bash
   npx prisma init
   ```
3. Define schema in [`prisma/schema.prisma`](prisma/schema.prisma:1)
4. Run migrations:
   ```bash
   npx prisma migrate dev --name init
   npx prisma generate
   ```

## Phase 2: Core Infrastructure (Steps 4-6)

### Step 4: Queue System
Create [`lib/queue.ts`](lib/queue.ts:1) with:
- Singleton pattern for in-memory queue
- Sequential processing logic
- Retry mechanism (3 attempts)
- Dead letter queue for failures

### Step 5: Groq API Client
Create [`lib/groq.ts`](lib/groq.ts:1) with:
- Groq SDK initialization
- Error handling and retries
- Timeout configuration
- Rate limit handling

### Step 6: Capture Endpoint
Create [`app/api/capture/route.ts`](app/api/capture/route.ts:1) with:
- Zod validation for request body
- Queue integration
- Immediate 202 response
- Error handling

## Phase 3: AI Processing (Steps 7-11)

### Step 7: Image Analysis Service
Create [`services/analysis.ts`](services/analysis.ts:1) with:
- System prompt from [`plans/system-prompts.md`](plans/system-prompts.md:10)
- Base64 image handling
- JSON response parsing
- Database storage of results

### Step 8: 15-Minute Cycle Detection
Implement in queue processor:
- Check `countCycle === 15`
- Fetch last 15 analyses for user
- Trigger summary generation
- Reset cycle counter

### Step 9: Dual-Model Summary
Create [`services/summary.ts`](services/summary.ts:1) with:
- Parallel calls to GPT OSS 120B and Llama 70B
- System prompts from [`plans/system-prompts.md`](plans/system-prompts.md:50)
- Error handling for partial failures

### Step 10: Mean Calculation
Implement scoring logic:
```typescript
meanScore = (gptScore + llamaScore) / 2
finalAiFlag = gptAiFlag || llamaAiFlag  // Conservative approach
aiLevel = max(gptLevel, llamaLevel)
```

### Step 11: Prompt Refinement
Test and adjust prompts based on:
- False positive rate for AI detection
- Quality of activity descriptions
- Accuracy of progress scores

## Phase 4: Dashboard & Real-time (Steps 12-13)

### Step 12: Dashboard UI
Create pages:
- [`app/dashboard/page.tsx`](app/dashboard/page.tsx:1) - Main view
- [`app/dashboard/components/TeamCard.tsx`](app/dashboard/components/TeamCard.tsx:1)
- [`app/dashboard/components/ProgressChart.tsx`](app/dashboard/components/ProgressChart.tsx:1)
- [`app/dashboard/components/AIFlagIndicator.tsx`](app/dashboard/components/AIFlagIndicator.tsx:1)

Features:
- Team list with scores
- AI flag warnings
- Activity timeline
- Summary history

### Step 13: Real-time Updates
Implement WebSocket:
- [`services/socket.ts`](services/socket.ts:1) - Socket.io setup
- Emit events on analysis/summary completion
- Client-side subscription handling
- Fallback to polling if needed

## Phase 5: Deployment (Step 14)

### Step 14: Production Setup
1. Environment configuration:
   - Copy [`.env.example`](.env.example:1) to `.env`
   - Add production database URL
   - Add Groq API key

2. Build and deploy:
   ```bash
   npm run build
   # Deploy to Vercel/Railway/etc
   ```

3. Database:
   - Run production migrations
   - Verify Neon connection

## Testing Strategy

### Unit Tests
- Queue processing logic
- Groq API error handling
- Score calculation

### Integration Tests
- Full capture → analysis → summary flow
- Database operations
- WebSocket events

### Manual Testing
1. Send test capture requests:
   ```bash
   curl -X POST http://localhost:3000/api/capture \
     -H "Content-Type: application/json" \
     -d '{"userId":"...","teamId":"...","timestamp":"...","image":"...","countCycle":1}'
   ```

2. Verify queue processing
3. Check database entries
4. View dashboard updates
5. Test 15-minute summary trigger

## Critical Implementation Notes

### 1. Sequential Processing Guarantee
The queue MUST process one request at a time:
```typescript
private async processQueue() {
  this.processing = true;
  while (this.queue.length > 0) {
    const request = this.queue.shift()!;
    await this.processRequest(request);  // Await ensures sequential
  }
  this.processing = false;
}
```

### 2. 15-Minute Cycle Logic
- `countCycle` increments 1-15
- When `countCycle === 15`, trigger summary AFTER storing analysis
- Summary uses last 15 analyses for that user
- Reset to 1 for next cycle

### 3. AI Detection Philosophy
- Conservative approach: Better to miss AI usage than falsely accuse
- Flag only when strong evidence exists
- Multiple indicators required for high confidence

### 4. Error Recovery
- Failed analyses retry 3 times
- After 3 failures, log and continue
- Summary generation continues even if one model fails
- Queue never blocks on permanent failures

## File Dependencies

```
prisma/schema.prisma
    ↓
lib/db.ts
    ↓
lib/queue.ts → services/analysis.ts → lib/groq.ts
    ↓
services/summary.ts → lib/groq.ts
    ↓
app/api/capture/route.ts
    ↓
services/socket.ts → dashboard components
```

## Next Steps

Ready to switch to **Code mode** to begin implementation. The plan is:

1. Start with Phase 1 (project setup)
2. Complete Phase 2 (core infrastructure)
3. Implement Phase 3 (AI processing)
4. Build Phase 4 (dashboard)
5. Finish Phase 5 (deployment)

All specifications are documented in:
- [`plans/architecture.md`](plans/architecture.md:1) - System design
- [`plans/system-prompts.md`](plans/system-prompts.md:1) - AI prompts
- [`plans/api-specification.md`](plans/api-specification.md:1) - API contracts
- [`plans/project-structure.md`](plans/project-structure.md:1) - File organization

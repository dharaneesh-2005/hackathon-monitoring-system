# API Specification - AI Hackathon Monitor

## Base URL
```
Development: http://localhost:3000/api
Production: https://your-domain.com/api
```

---

## Endpoints

### 1. POST /capture
**Purpose:** Receive screenshot data from Electron applications

**Request Headers:**
```
Content-Type: application/json
```

**Request Body:**
```json
{
  "userId": "550e8400-e29b-41d4-a716-446655440000",
  "teamId": "550e8400-e29b-41d4-a716-446655440001",
  "timestamp": "2026-03-30T04:33:41.309Z",
  "image": "/9j/4AAQSkZJRgABAQAAAQ...",  // base64 encoded image (JPEG/PNG)
  "countCycle": 1  // increments every minute, resets every 15
}
```

**Validation Rules:**
- `userId`: Valid UUID format
- `teamId`: Valid UUID format
- `timestamp`: ISO 8601 format
- `image`: Base64 string, max 5MB decoded
- `countCycle`: Integer 1-15

**Response (202 Accepted):**
```json
{
  "success": true,
  "message": "Capture queued for processing",
  "captureId": "550e8400-e29b-41d4-a716-446655440002",
  "queuePosition": 3
}
```

**Response (400 Bad Request):**
```json
{
  "success": false,
  "error": "Invalid request body",
  "details": ["image exceeds maximum size of 5MB"]
}
```

**Notes:**
- Returns immediately after queueing (doesn't wait for processing)
- Actual processing happens sequentially via queue
- If countCycle === 15, triggers summary generation after analysis

---

### 2. GET /teams
**Purpose:** List all teams with current status

**Response (200 OK):**
```json
{
  "success": true,
  "teams": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440001",
      "name": "Code Warriors",
      "memberCount": 3,
      "currentCycle": 2,
      "lastSummary": {
        "meanScore": 78.5,
        "aiFlag": false,
        "timestamp": "2026-03-30T04:30:00.000Z"
      },
      "progress": "stable"
    }
  ],
  "total": 1
}
```

---

### 3. GET /teams/[teamId]
**Purpose:** Get detailed team information

**Response (200 OK):**
```json
{
  "success": true,
  "team": {
    "id": "550e8400-e29b-41d4-a716-446655440001",
    "name": "Code Warriors",
    "createdAt": "2026-03-30T04:00:00.000Z",
    "members": [
      {
        "id": "550e8400-e29b-41d4-a716-446655440000",
        "lastActivity": "Coding API endpoints",
        "lastSeen": "2026-03-30T04:33:41.309Z"
      }
    ],
    "currentCycle": 2,
    "totalCycles": 2
  }
}
```

---

### 4. GET /teams/[teamId]/summaries
**Purpose:** Get all 15-minute summaries for a team

**Query Parameters:**
- `limit`: Number of summaries to return (default: 10, max: 50)
- `offset`: Pagination offset (default: 0)

**Response (200 OK):**
```json
{
  "success": true,
  "summaries": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440003",
      "cycleNumber": 1,
      "startTime": "2026-03-30T04:00:00.000Z",
      "endTime": "2026-03-30T04:15:00.000Z",
      "meanScore": 78.5,
      "finalAiFlag": false,
      "aiRelianceLevel": "low",
      "combinedSummary": "Team made solid progress...",
      "individualContributions": {
        "550e8400-e29b-41d4-a716-446655440000": "Built database models...",
        "550e8400-e29b-41d4-a716-446655440004": "Created React components...",
        "550e8400-e29b-41d4-a716-446655440005": "Researched third-party APIs..."
      },
      "gptResult": {
        "score": 80,
        "aiFlag": false
      },
      "llamaResult": {
        "score": 77,
        "aiFlag": false
      }
    }
  ],
  "pagination": {
    "total": 2,
    "limit": 10,
    "offset": 0
  }
}
```

---

### 5. GET /teams/[teamId]/activities
**Purpose:** Get recent per-minute activities (for debugging/monitoring)

**Query Parameters:**
- `userId`: Filter by specific user (optional)
- `cycle`: Filter by specific cycle number (optional)
- `limit`: Max results (default: 50, max: 100)

**Response (200 OK):**
```json
{
  "success": true,
  "activities": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440006",
      "userId": "550e8400-e29b-41d4-a716-446655440000",
      "timestamp": "2026-03-30T04:33:41.309Z",
      "cycleNumber": 2,
      "countCycle": 3,
      "activity": "Debugging authentication middleware",
      "aiFlag": false,
      "confidence": 0.92
    }
  ]
}
```

---

### 6. GET /queue/status
**Purpose:** Check queue health and processing status

**Response (200 OK):**
```json
{
  "success": true,
  "queue": {
    "pending": 5,
    "processing": true,
    "lastProcessed": "2026-03-30T04:33:45.000Z",
    "averageProcessingTime": "2.3s",
    "totalProcessed": 147
  }
}
```

---

### 7. POST /teams (Admin)
**Purpose:** Create a new team

**Request Body:**
```json
{
  "name": "Team Name",
  "members": [
    { "id": "uuid-1", "name": "Member 1" },
    { "id": "uuid-2", "name": "Member 2" },
    { "id": "uuid-3", "name": "Member 3" }
  ]
}
```

**Response (201 Created):**
```json
{
  "success": true,
  "team": {
    "id": "550e8400-e29b-41d4-a716-446655440001",
    "name": "Team Name",
    "members": [...],
    "createdAt": "2026-03-30T04:00:00.000Z"
  }
}
```

---

## Error Responses

### 404 Not Found
```json
{
  "success": false,
  "error": "Team not found",
  "code": "TEAM_NOT_FOUND"
}
```

### 429 Rate Limit
```json
{
  "success": false,
  "error": "Rate limit exceeded",
  "code": "RATE_LIMIT",
  "retryAfter": 60
}
```

### 500 Server Error
```json
{
  "success": false,
  "error": "Internal server error",
  "code": "INTERNAL_ERROR",
  "referenceId": "err-550e8400"
}
```

---

## WebSocket Events (Real-time Dashboard)

### Connection
```
ws://localhost:3000/socket.io/
```

### Events

**Client → Server:**
- `subscribe:team` - Subscribe to team updates
- `unsubscribe:team` - Unsubscribe from team updates

**Server → Client:**
- `analysis:complete` - New analysis completed
  ```json
  {
    "teamId": "...",
    "userId": "...",
    "cycleNumber": 2,
    "activity": "...",
    "timestamp": "..."
  }
  ```

- `summary:complete` - 15-minute summary generated
  ```json
  {
    "teamId": "...",
    "cycleNumber": 1,
    "meanScore": 78.5,
    "aiFlag": false,
    "timestamp": "..."
  }
  ```

- `queue:update` - Queue status changed
  ```json
  {
    "pending": 3,
    "processing": true
  }
  ```

---

## Rate Limits

- `/capture`: 60 requests/minute per team (matches 1/minute per member × 3 members)
- Other endpoints: 100 requests/minute per IP
- WebSocket: Max 10 concurrent connections per client

---

## Data Retention

- Image captures: Deleted after 24 hours (only analysis kept)
- Image analyses: Kept for 30 days
- Progress summaries: Kept indefinitely
- Queue logs: Kept for 7 days

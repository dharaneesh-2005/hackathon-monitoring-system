import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { analysisQueue } from '@/lib/queue';

const captureSchema = z.object({
  userId: z.string().uuid(),
  teamId: z.string().uuid(),
  timestamp: z.string().datetime(),
  image: z.string().min(1, 'Image is required'),
  countCycle: z.number().int().min(1).max(15),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Validate request body
    const validation = captureSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid request body',
          details: validation.error.message,
        },
        { status: 400 }
      );
    }

    const { userId, teamId, timestamp, image, countCycle } = validation.data;

    // Check image size (base64 string length check - roughly 5MB limit)
    const base64Size = Buffer.byteLength(image, 'base64');
    if (base64Size > 5 * 1024 * 1024) {
      return NextResponse.json(
        {
          success: false,
          error: 'Image exceeds maximum size of 5MB',
        },
        { status: 400 }
      );
    }

    // Add to queue for processing
    const captureId = await analysisQueue.add({
      userId,
      teamId,
      timestamp,
      image,
      countCycle,
    });

    const queueStatus = analysisQueue.getStatus();

    return NextResponse.json(
      {
        success: true,
        message: 'Capture queued for processing',
        captureId,
        queuePosition: queueStatus.pending,
      },
      { status: 202 }
    );
  } catch (error) {
    console.error('Error in capture endpoint:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Internal server error',
        code: 'INTERNAL_ERROR',
      },
      { status: 500 }
    );
  }
}

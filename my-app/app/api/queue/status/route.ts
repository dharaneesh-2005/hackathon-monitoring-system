import { NextResponse } from 'next/server';
import { analysisQueue } from '@/lib/queue';

export async function GET() {
  try {
    const status = analysisQueue.getStatus();

    return NextResponse.json({
      success: true,
      queue: {
        ...status,
        lastProcessed: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error('Error fetching queue status:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch queue status',
      },
      { status: 500 }
    );
  }
}

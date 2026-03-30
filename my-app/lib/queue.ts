import { prisma } from './db';
import { analyzeImageWithGroq } from './groq';
import { IMAGE_ANALYSIS_PROMPT } from './prompts';
import { generateProgressSummary } from './services/summary';
import type { CaptureRequest, QueueItem, ImageAnalysisResult } from '@/types';

class AnalysisQueue {
  private queue: QueueItem[] = [];
  private processing = false;
  private deadLetterQueue: QueueItem[] = [];

  async add(request: CaptureRequest): Promise<string> {
    // Create capture record in database
    const capture = await prisma.imageCapture.create({
      data: {
        userId: request.userId,
        teamId: request.teamId,
        timestamp: new Date(request.timestamp),
        imageData: request.image,
        countCycle: request.countCycle,
        processed: false,
      },
    });

    // Add to processing queue
    const queueItem: QueueItem = {
      captureId: capture.id,
      request,
      retryCount: 0,
    };

    this.queue.push(queueItem);
    console.log(`Added capture ${capture.id} to queue. Queue length: ${this.queue.length}`);

    // Start processing if not already running
    if (!this.processing) {
      this.processQueue();
    }

    return capture.id;
  }

  getStatus() {
    return {
      pending: this.queue.length,
      processing: this.processing,
      deadLetter: this.deadLetterQueue.length,
    };
  }

  private async processQueue() {
    if (this.processing) return;
    this.processing = true;

    console.log('Starting queue processing...');

    while (this.queue.length > 0) {
      const item = this.queue.shift()!;
      
      try {
        await this.processItem(item);
      } catch (error) {
        console.error(`Failed to process capture ${item.captureId}:`, error);
        
        if (item.retryCount < 3) {
          item.retryCount++;
          console.log(`Retrying capture ${item.captureId} (attempt ${item.retryCount})`);
          this.queue.unshift(item); // Put back at front for retry
          await new Promise(resolve => setTimeout(resolve, 1000 * item.retryCount));
        } else {
          console.error(`Capture ${item.captureId} failed after 3 retries, moving to dead letter queue`);
          this.deadLetterQueue.push(item);
          
          // Mark as processed to avoid blocking
          await prisma.imageCapture.update({
            where: { id: item.captureId },
            data: { processed: true },
          });
        }
      }
    }

    this.processing = false;
    console.log('Queue processing complete');
  }

  private async processItem(item: QueueItem) {
    const { captureId, request } = item;
    const { userId, teamId, countCycle } = request;

    console.log(`Processing capture ${captureId} for user ${userId}, cycle ${countCycle}`);

    // Calculate cycle number (which 15-minute block we're in)
    const cycleNumber = Math.ceil(countCycle / 15);

    // Analyze image with Groq
    const analysisJson = await analyzeImageWithGroq(
      request.image,
      IMAGE_ANALYSIS_PROMPT
    );

    let analysisResult: ImageAnalysisResult;
    try {
      analysisResult = JSON.parse(analysisJson);
    } catch (error) {
      console.error('Failed to parse analysis result:', error);
      throw new Error('Invalid JSON from Groq API');
    }

    // Store analysis result
    await prisma.imageAnalysis.create({
      data: {
        captureId,
        userId,
        teamId,
        activity: analysisResult.activity,
        currentContext: analysisResult.currentContext,
        toolsVisible: analysisResult.toolsVisible || [],
        aiToolsPresent: analysisResult.aiToolsPresent || [],
        aiBuilding: analysisResult.aiBuilding,
        aiBuildingReason: analysisResult.aiBuildingReason,
        confidence: analysisResult.confidence,
        productivityLevel: analysisResult.productivityLevel,
        timestamp: new Date(request.timestamp),
        cycleNumber,
      },
    });

    // Mark capture as processed
    await prisma.imageCapture.update({
      where: { id: captureId },
      data: { processed: true },
    });

    console.log(`Analysis complete for capture ${captureId}. AI Building: ${analysisResult.aiBuilding}`);

    // Check if this is the 15th minute (countCycle === 15)
    if (countCycle === 15) {
      console.log(`Triggering summary generation for team ${teamId}, cycle ${cycleNumber}`);
      await this.triggerSummaryGeneration(teamId, cycleNumber);
    }
  }

  private async triggerSummaryGeneration(teamId: string, cycleNumber: number) {
    try {
      await generateProgressSummary(teamId, cycleNumber);
      console.log(`Summary generation complete for team ${teamId}, cycle ${cycleNumber}`);
    } catch (error) {
      console.error(`Summary generation failed for team ${teamId}, cycle ${cycleNumber}:`, error);
    }
  }
}

// Export singleton instance
export const analysisQueue = new AnalysisQueue();
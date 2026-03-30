import { prisma } from '../db';
import { generateSummaryWithGroq } from '../groq';
import { PROGRESS_SUMMARY_PROMPT_GPT, PROGRESS_SUMMARY_PROMPT_LLAMA } from '../prompts';
import type { ProgressSummaryResult, AiRelianceLevel } from '@/types';
import { compareAiLevels } from '@/types';

export async function generateProgressSummary(teamId: string, cycleNumber: number): Promise<void> {
  // Get team info
  const team = await prisma.team.findUnique({
    where: { id: teamId },
    include: { members: true },
  });

  if (!team) {
    throw new Error(`Team ${teamId} not found`);
  }

  // Get all analyses for this team and cycle
  const analyses = await prisma.imageAnalysis.findMany({
    where: {
      teamId,
      cycleNumber,
    },
    orderBy: {
      timestamp: 'asc',
    },
  });

  if (analyses.length === 0) {
    console.log(`No analyses found for team ${teamId}, cycle ${cycleNumber}`);
    return;
  }

  // Group analyses by user
  const analysesByUser: Record<string, typeof analyses> = {};
  for (const analysis of analyses) {
    if (!analysesByUser[analysis.userId]) {
      analysesByUser[analysis.userId] = [];
    }
    analysesByUser[analysis.userId].push(analysis);
  }

  // Build the prompt input
  const startTime = analyses[0].timestamp;
  const endTime = analyses[analyses.length - 1].timestamp;

  let promptInput = `Team: ${team.name} (ID: ${teamId})\n`;
  promptInput += `Cycle: ${cycleNumber} of the hackathon\n`;
  promptInput += `Time Range: ${startTime.toISOString()} to ${endTime.toISOString()}\n\n`;

  for (const [userId, userAnalyses] of Object.entries(analysesByUser)) {
    promptInput += `Team Member (${userId}):\n`;
    userAnalyses.forEach((analysis: typeof analyses[0], index: number) => {
      promptInput += `- Minute ${index + 1}: ${analysis.activity}\n`;
    });
    promptInput += '\n';
  }

  // Generate prompts with the input data
  const gptPrompt = PROGRESS_SUMMARY_PROMPT_GPT.replace(
    /Team: \{teamName\} \(ID: \{teamId\}\)[\s\S]*?Team Member 3 \(\{userId3\}\):\n- Minute 1: \{activity_description\}\n\.\.\. \(15 entries\)/,
    promptInput.trim()
  );

  const llamaPrompt = PROGRESS_SUMMARY_PROMPT_LLAMA.replace(
    /You will receive:[\s\S]*?- Each activity describes what the member was doing at that minute/,
    `Here is the activity data:\n\n${promptInput.trim()}`
  );

  // Call both models in parallel
  console.log(`Generating summaries for team ${teamId}, cycle ${cycleNumber}...`);

  const [gptResult, llamaResult] = await Promise.allSettled([
    generateSummaryWithGroq(gptPrompt, 'openai/gpt-oss-120b'),
    generateSummaryWithGroq(llamaPrompt, 'llama-3.3-70b-versatile'),
  ]);

  // Parse results
  let gptSummary: ProgressSummaryResult | null = null;
  let llamaSummary: ProgressSummaryResult | null = null;

  if (gptResult.status === 'fulfilled') {
    try {
      gptSummary = JSON.parse(gptResult.value);
      console.log(`GPT summary generated for team ${teamId}`);
    } catch (error) {
      console.error('Failed to parse GPT summary:', error);
    }
  } else {
    console.error('GPT summary failed:', gptResult.reason);
  }

  if (llamaResult.status === 'fulfilled') {
    try {
      llamaSummary = JSON.parse(llamaResult.value);
      console.log(`Llama summary generated for team ${teamId}`);
    } catch (error) {
      console.error('Failed to parse Llama summary:', error);
    }
  } else {
    console.error('Llama summary failed:', llamaResult.reason);
  }

  // Calculate mean values
  if (!gptSummary && !llamaSummary) {
    throw new Error('Both models failed to generate summaries');
  }

  const gptScore = gptSummary?.progressScore ?? 0;
  const llamaScore = llamaSummary?.progressScore ?? 0;

  let meanScore: number;
  if (gptSummary && llamaSummary) {
    meanScore = (gptScore + llamaScore) / 2;
  } else if (gptSummary) {
    meanScore = gptScore;
  } else {
    meanScore = llamaScore;
  }

  // AI flag - true if either model flags (conservative)
  const gptAiFlag = gptSummary?.aiReliance?.aiBuildingFlag ?? false;
  const llamaAiFlag = llamaSummary?.aiReliance?.aiBuildingFlag ?? false;
  const finalAiFlag = gptAiFlag || llamaAiFlag;

  // AI level - take the higher of the two
  const gptAiLevel = (gptSummary?.aiReliance?.level ?? 'none') as AiRelianceLevel;
  const llamaAiLevel = (llamaSummary?.aiReliance?.level ?? 'none') as AiRelianceLevel;
  const finalAiLevel = compareAiLevels(gptAiLevel, llamaAiLevel);

  // Merge summaries
  const combinedSummary = mergeSummaries(
    gptSummary?.summary ?? '',
    llamaSummary?.summary ?? ''
  );

  // Merge individual contributions
  const contributions: Record<string, string> = {};
  const gptContributions = gptSummary?.individualContributions ?? {};
  const llamaContributions = llamaSummary?.individualContributions ?? {};

  for (const userId of Object.keys({ ...gptContributions, ...llamaContributions })) {
    const gpt = gptContributions[userId];
    const llama = llamaContributions[userId];
    if (gpt && llama) {
      contributions[userId] = `${gpt} | ${llama}`;
    } else {
      contributions[userId] = gpt || llama || 'No data';
    }
  }

  // Merge concerns and recommendations
  const concerns = [
    ...(gptSummary?.concerns ?? []),
    ...(llamaSummary?.concerns ?? []),
  ];
  const recommendations = [
    ...(gptSummary?.recommendations ?? []),
    ...(llamaSummary?.recommendations ?? []),
  ];

  // Determine productivity trend
  const gptTrend = gptSummary?.productivityTrend ?? 'stable';
  const llamaTrend = llamaSummary?.productivityTrend ?? 'stable';
  const productivityTrend = gptTrend === llamaTrend ? gptTrend : 'stable';

  // Calculate collaboration score
  const gptCollab = gptSummary?.collaborationScore ?? 5;
  const llamaCollab = llamaSummary?.collaborationScore ?? 5;
  const collaborationScore = Math.round((gptCollab + llamaCollab) / 2);

  // Store summary in database
  await prisma.progressSummary.create({
    data: {
      teamId,
      cycleNumber,
      startTime,
      endTime,
      gptScore,
      gptSummary: gptSummary?.summary ?? '',
      gptAiFlag,
      gptAiLevel,
      llamaScore,
      llamaSummary: llamaSummary?.summary ?? '',
      llamaAiFlag,
      llamaAiLevel,
      meanScore,
      finalAiFlag,
      finalAiLevel,
      combinedSummary,
      contributions: JSON.stringify(contributions),
      concerns: [...new Set(concerns)],
      recommendations: [...new Set(recommendations)],
      productivityTrend,
      collaborationScore,
    },
  });

  console.log(`Progress summary stored for team ${teamId}, cycle ${cycleNumber}. Score: ${meanScore}, AI Flag: ${finalAiFlag}`);
}

function mergeSummaries(gptSummary: string, llamaSummary: string): string {
  if (!gptSummary) return llamaSummary;
  if (!llamaSummary) return gptSummary;

  // Simple merge - could be enhanced with another LLM call
  return `Assessment 1: ${gptSummary}\n\nAssessment 2: ${llamaSummary}`;
}
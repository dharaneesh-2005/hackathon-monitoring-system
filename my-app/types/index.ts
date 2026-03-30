export interface CaptureRequest {
  userId: string;
  teamId: string;
  timestamp: string;
  image: string;
  countCycle: number;
}

export interface ImageAnalysisResult {
  activity: string;
  currentContext?: string;
  toolsVisible: string[];
  aiToolsPresent: string[];
  aiBuilding: boolean;
  aiBuildingReason: string;
  confidence: number;
  productivityLevel: 'high' | 'medium' | 'low';
}

export interface ProgressSummaryResult {
  progressScore: number;
  summary: string;
  individualContributions: Record<string, string>;
  aiReliance: {
    level: 'none' | 'low' | 'medium' | 'high' | 'critical';
    aiBuildingFlag: boolean;
    reasoning: string;
  };
  concerns: string[];
  recommendations: string[];
  productivityTrend: 'improving' | 'stable' | 'declining';
  collaborationScore?: number;
  technicalDepth?: 'shallow' | 'moderate' | 'good' | 'excellent';
}

export interface QueueItem {
  captureId: string;
  request: CaptureRequest;
  retryCount: number;
}

export interface TeamWithProgress {
  id: string;
  name: string;
  memberCount: number;
  currentCycle: number;
  lastSummary?: {
    meanScore: number;
    aiFlag: boolean;
    timestamp: Date;
  } | null;
  progress: 'improving' | 'stable' | 'declining' | 'no-data';
}

export type AiRelianceLevel = 'none' | 'low' | 'medium' | 'high' | 'critical';

export function compareAiLevels(a: AiRelianceLevel, b: AiRelianceLevel): AiRelianceLevel {
  const levels: AiRelianceLevel[] = ['none', 'low', 'medium', 'high', 'critical'];
  const indexA = levels.indexOf(a);
  const indexB = levels.indexOf(b);
  return levels[Math.max(indexA, indexB)];
}
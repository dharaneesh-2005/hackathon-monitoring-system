'use client';

import { AIFlagIndicator } from './AIFlagIndicator';
import { ProgressChart } from './ProgressChart';

interface TeamCardProps {
  team: {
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
  };
}

export function TeamCard({ team }: TeamCardProps) {
  const score = team.lastSummary?.meanScore ?? 0;
  const aiFlag = team.lastSummary?.aiFlag ?? false;

  return (
    <div className="bg-white rounded-lg shadow-md p-6 border border-gray-200">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-xl font-bold text-gray-900">{team.name}</h3>
          <p className="text-sm text-gray-500">
            {team.memberCount} members • Cycle {team.currentCycle}
          </p>
        </div>
        <AIFlagIndicator flagged={aiFlag} />
      </div>

      <div className="mb-4">
        <ProgressChart score={score} />
      </div>

      <div className="flex items-center justify-between text-sm">
        <span className="text-gray-600">
          Progress: <span className={`font-medium ${
            team.progress === 'improving' ? 'text-green-600' :
            team.progress === 'declining' ? 'text-red-600' :
            'text-yellow-600'
          }`}>
            {team.progress === 'no-data' ? 'No data' : team.progress}
          </span>
        </span>
        {team.lastSummary && (
          <span className="text-gray-400">
            Updated: {new Date(team.lastSummary.timestamp).toLocaleTimeString()}
          </span>
        )}
      </div>
    </div>
  );
}

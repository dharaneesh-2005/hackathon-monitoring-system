'use client';

interface ProgressChartProps {
  score: number;
}

export function ProgressChart({ score }: ProgressChartProps) {
  const circumference = 2 * Math.PI * 40;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  const getColor = (score: number) => {
    if (score >= 70) return 'text-green-500';
    if (score >= 50) return 'text-yellow-500';
    return 'text-red-500';
  };

  return (
    <div className="flex items-center gap-4">
      <div className="relative w-24 h-24">
        <svg className="w-full h-full transform -rotate-90">
          <circle
            cx="48"
            cy="48"
            r="40"
            fill="none"
            stroke="currentColor"
            strokeWidth="8"
            className="text-gray-200"
          />
          <circle
            cx="48"
            cy="48"
            r="40"
            fill="none"
            stroke="currentColor"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            className={`${getColor(score)} transition-all duration-500`}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-2xl font-bold text-gray-900">{Math.round(score)}</span>
        </div>
      </div>
      <div>
        <p className="text-sm font-medium text-gray-600">Progress Score</p>
        <p className={`text-lg font-semibold ${getColor(score)}`}>
          {score >= 70 ? 'Good' : score >= 50 ? 'Fair' : 'Needs Attention'}
        </p>
      </div>
    </div>
  );
}

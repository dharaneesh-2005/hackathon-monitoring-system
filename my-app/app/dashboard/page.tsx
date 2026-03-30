'use client';

import { useEffect, useState } from 'react';
import { TeamCard } from './components/TeamCard';

interface Team {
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

export default function DashboardPage() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchTeams() {
      try {
        const response = await fetch('/api/teams');
        const data = await response.json();

        if (data.success) {
          setTeams(data.teams);
        } else {
          setError(data.error || 'Failed to fetch teams');
        }
      } catch (err) {
        setError('Failed to connect to server');
      } finally {
        setLoading(false);
      }
    }

    fetchTeams();

    // Poll every 30 seconds for updates
    const interval = setInterval(fetchTeams, 30000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading teams...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Hackathon Monitor</h1>
          <p className="text-gray-600 mt-2">
            Real-time team progress tracking and AI usage detection
          </p>
        </div>

        {teams.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg shadow">
            <p className="text-gray-500">No teams registered yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {teams.map((team) => (
              <TeamCard key={team.id} team={team} />
            ))}
          </div>
        )}

        <div className="mt-8 text-center text-sm text-gray-500">
          <p>Dashboard updates every 30 seconds</p>
        </div>
      </div>
    </div>
  );
}

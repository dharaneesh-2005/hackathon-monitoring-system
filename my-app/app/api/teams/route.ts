import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import type { TeamWithProgress } from '@/types';
import type { Team, User, ProgressSummary, ImageAnalysis } from '@prisma/client';

type TeamWithRelations = Team & {
  members: User[];
  summaries: ProgressSummary[];
  analyses: ImageAnalysis[];
};

// GET /api/teams - List all teams
export async function GET() {
  try {
    const teams = await prisma.team.findMany({
      include: {
        members: true,
        summaries: {
          orderBy: {
            createdAt: 'desc',
          },
          take: 1,
        },
        analyses: {
          orderBy: {
            timestamp: 'desc',
          },
          take: 1,
        },
      },
    });

    const formattedTeams: TeamWithProgress[] = teams.map((team: TeamWithRelations) => {
      const latestSummary = team.summaries[0];
      const latestAnalysis = team.analyses[0];
      
      // Calculate current cycle from latest analysis
      const currentCycle = latestAnalysis?.cycleNumber ?? 0;
      
      // Determine progress trend
      let progress: 'improving' | 'stable' | 'declining' | 'no-data' = 'no-data';
      if (latestSummary) {
        progress = latestSummary.productivityTrend as 'improving' | 'stable' | 'declining';
      }

      return {
        id: team.id,
        name: team.name,
        memberCount: team.members.length,
        currentCycle,
        lastSummary: latestSummary ? {
          meanScore: latestSummary.meanScore,
          aiFlag: latestSummary.finalAiFlag,
          timestamp: latestSummary.createdAt,
        } : null,
        progress,
      };
    });

    return NextResponse.json({
      success: true,
      teams: formattedTeams,
      total: teams.length,
    });
  } catch (error) {
    console.error('Error fetching teams:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch teams',
      },
      { status: 500 }
    );
  }
}

// POST /api/teams - Create a new team
const createTeamSchema = z.object({
  name: z.string().min(1),
  members: z.array(
    z.object({
      id: z.string().uuid(),
      name: z.string().optional(),
    })
  ).min(1).max(5),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validation = createTeamSchema.safeParse(body);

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

    const { name, members } = validation.data;

    // Create team with members
    const team = await prisma.team.create({
      data: {
        name,
        members: {
          create: members.map(m => ({
            id: m.id,
          })),
        },
      },
      include: {
        members: true,
      },
    });

    return NextResponse.json(
      {
        success: true,
        team: {
          id: team.id,
          name: team.name,
          members: team.members,
          createdAt: team.createdAt,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error creating team:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to create team',
      },
      { status: 500 }
    );
  }
}

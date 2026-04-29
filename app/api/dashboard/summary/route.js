export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { db } from '@/utils/db';
import {
  cv_uploads,
  interview_answers,
  interview_sessions,
  planner_tasks,
  preparation_planner,
  session_metrics,
} from '@/utils/schema';
import { asc, desc, eq, inArray } from 'drizzle-orm';

function getUserEmail(req) {
  const cookie = req.cookies.get('user_email');
  return cookie?.value ? decodeURIComponent(cookie.value) : null;
}

function clamp(value, min = 0, max = 100) {
  return Math.max(min, Math.min(max, Math.round(value || 0)));
}

function average(values) {
  const valid = values.filter((value) => Number.isFinite(value));
  if (!valid.length) return 0;
  return valid.reduce((sum, value) => sum + value, 0) / valid.length;
}

export async function GET(req) {
  try {
    const userEmail = getUserEmail(req);
    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const [cvUploads, planners, tasks, sessions] = await Promise.all([
      db.select().from(cv_uploads).where(eq(cv_uploads.userEmail, userEmail)).orderBy(desc(cv_uploads.id)),
      db.select().from(preparation_planner).where(eq(preparation_planner.userEmail, userEmail)).orderBy(desc(preparation_planner.id)),
      db.select().from(planner_tasks).where(eq(planner_tasks.userEmail, userEmail)).orderBy(asc(planner_tasks.week), asc(planner_tasks.day), asc(planner_tasks.id)),
      db.select().from(interview_sessions).where(eq(interview_sessions.createdBy, userEmail)).orderBy(desc(interview_sessions.createdAt)),
    ]);

    const sessionIds = sessions.map((session) => session.mockId);
    const [answers, metrics] = sessionIds.length
      ? await Promise.all([
          db.select().from(interview_answers).where(inArray(interview_answers.sessionId, sessionIds)),
          db.select().from(session_metrics).where(inArray(session_metrics.sessionId, sessionIds)),
        ])
      : [[], []];

    const answersBySession = new Map();
    answers.forEach((answer) => {
      const list = answersBySession.get(answer.sessionId) || [];
      list.push(answer);
      answersBySession.set(answer.sessionId, list);
    });

    const metricsBySession = new Map(metrics.map((metric) => [metric.sessionId, metric]));

    const sessionRows = sessions.map((session) => {
      const sessionAnswers = answersBySession.get(session.mockId) || [];
      const answerScore = average(sessionAnswers.map((answer) => Number(answer.rating) || 0));
      const behavior = metricsBySession.get(session.mockId);
      const postureScore = behavior ? clamp(100 - (Number(behavior.badPostureCount) || 0) * 12) : 0;
      const gestureScore = behavior ? clamp(100 - Math.abs((Number(behavior.handGestureCount) || 0) - 8) * 5) : 0;

      return {
        id: session.mockId,
        role: session.jobPosition,
        targetCompany: session.targetCompany,
        createdAt: session.createdAt,
        score: Number.isFinite(answerScore) ? Math.round(answerScore) : 0,
        eyeContactScore: Number(behavior?.eyeContactScore) || 0,
        bodyLanguageScore: behavior ? clamp(average([Number(behavior.eyeContactScore) || 0, postureScore, gestureScore])) : 0,
      };
    });

    const latestPlanner = planners[0] || null;
    const hasResume = cvUploads.length > 0;
    const hasPlanner = !!latestPlanner?.plannerJson;
    const hasInterview = sessions.length > 0;
    const pendingTasks = tasks.filter((task) => task.status !== 'completed');
    const completedTasks = tasks.length - pendingTasks.length;
    const averageAnswerScore = average(sessionRows.map((session) => session.score));
    const averageBodyScore = average(sessionRows.map((session) => session.bodyLanguageScore).filter(Boolean));
    const readinessScore = clamp(latestPlanner?.readinessBaseline || averageAnswerScore * 10 || 0);

    let todaysAction = {
      title: 'Upload your resume',
      description: 'Start with an ATS scan and planner so interviews can use your real CV context.',
      href: '/dashboard/cv-upload',
      cta: 'Upload Resume',
    };

    if (hasResume && !hasPlanner) {
      todaysAction = {
        title: 'Generate your 4-week plan',
        description: 'Use your resume to create a readiness baseline and weekly prep tasks.',
        href: '/dashboard/cv-upload',
        cta: 'Create Plan',
      };
    } else if (pendingTasks.length) {
      todaysAction = {
        title: pendingTasks[0].task,
        description: `Week ${pendingTasks[0].week || 1}, day ${pendingTasks[0].day || 1}: ${pendingTasks[0].topic || 'Prep task'}`,
        href: '/dashboard/planner',
        cta: 'View Planner',
      };
    } else if (!hasInterview) {
      todaysAction = {
        title: 'Start your first resume-aware mock interview',
        description: 'Create a role, choose target companies, and practice with voice plus video.',
        href: '#start-interview',
        cta: 'Start Interview',
      };
    } else {
      todaysAction = {
        title: 'Review progress and retry weak topics',
        description: 'Use session history and weak-topic drills to keep improving.',
        href: '/dashboard/progress',
        cta: 'View Progress',
      };
    }

    const skillRadar = [
      { label: 'Communication', value: clamp(averageAnswerScore * 10) },
      { label: 'Technical', value: clamp(averageAnswerScore * 10) },
      { label: 'Body Language', value: clamp(averageBodyScore) },
      { label: 'Verbal Confidence', value: clamp(average([averageAnswerScore * 10, averageBodyScore])) },
      { label: 'ATS Score', value: readinessScore },
    ];

    return NextResponse.json({
      onboarding: {
        hasResume,
        hasPlanner,
        hasTargetRole: hasInterview || !!sessions[0]?.jobPosition,
        hasInterview,
      },
      summary: {
        readinessScore,
        sessionCount: sessions.length,
        completedTasks,
        totalTasks: tasks.length,
        latestRole: sessions[0]?.jobPosition || null,
        latestCompany: sessions[0]?.targetCompany || null,
      },
      todaysAction,
      skillRadar,
      recentSessions: sessionRows.slice(0, 3),
      roadmapTasks: tasks.slice(0, 6),
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

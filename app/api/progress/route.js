export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { db } from '@/utils/db';
import { interview_answers, interview_sessions, session_metrics } from '@/utils/schema';
import { desc, eq, inArray } from 'drizzle-orm';

function getUserEmail(req) {
  const cookie = req.cookies.get('user_email');
  return cookie?.value ? decodeURIComponent(cookie.value) : null;
}

export async function GET(req) {
  try {
    const userEmail = getUserEmail(req);
    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const sessions = await db.select()
      .from(interview_sessions)
      .where(eq(interview_sessions.createdBy, userEmail))
      .orderBy(desc(interview_sessions.createdAt));

    const sessionIds = sessions.map((session) => session.mockId);
    if (sessionIds.length === 0) {
      return NextResponse.json({ sessions: [], summary: null, weakTopics: [] });
    }

    const [answers, metrics] = await Promise.all([
      db.select().from(interview_answers).where(inArray(interview_answers.sessionId, sessionIds)),
      db.select().from(session_metrics).where(inArray(session_metrics.sessionId, sessionIds)),
    ]);

    const metricsBySession = new Map(metrics.map((item) => [item.sessionId, item]));
    const sessionRows = sessions.map((session) => {
      const sessionAnswers = answers.filter((answer) => answer.sessionId === session.mockId);
      const avg = sessionAnswers.length
        ? Math.round(sessionAnswers.reduce((sum, answer) => sum + (Number(answer.rating) || 0), 0) / sessionAnswers.length)
        : 0;
      const behavior = metricsBySession.get(session.mockId);
      return {
        id: session.mockId,
        role: session.jobPosition,
        createdAt: session.createdAt,
        answerScore: avg,
        eyeContactScore: behavior?.eyeContactScore || 0,
        handGestureCount: behavior?.handGestureCount || 0,
        badPostureCount: behavior?.badPostureCount || 0,
      };
    });

    const weakTopics = answers
      .filter((answer) => Number(answer.rating) < 6)
      .slice(0, 8)
      .map((answer) => ({
        sessionId: answer.sessionId,
        question: answer.question,
        rating: answer.rating,
        feedback: answer.feedback,
      }));

    const latest = sessionRows[0];
    const summary = {
      totalSessions: sessions.length,
      averageScore: Math.round(sessionRows.reduce((sum, row) => sum + row.answerScore, 0) / sessionRows.length),
      latestScore: latest?.answerScore || 0,
      latestEyeContact: latest?.eyeContactScore || 0,
      weakTopicCount: weakTopics.length,
    };

    return NextResponse.json({ sessions: sessionRows.reverse(), summary, weakTopics });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

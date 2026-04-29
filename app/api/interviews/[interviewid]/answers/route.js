export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { db } from '@/utils/db';
import { interview_answers } from '@/utils/schema';
import { eq } from 'drizzle-orm';

function getUserEmail(req) {
  const cookie = req.cookies.get('user_email');
  return cookie?.value ? decodeURIComponent(cookie.value) : null;
}

export async function GET(_req, { params }) {
  try {
    const answers = await db.select()
      .from(interview_answers)
      .where(eq(interview_answers.sessionId, params.interviewid))
      .orderBy(interview_answers.id);

    return NextResponse.json({ answers });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req, { params }) {
  try {
    const userEmail = getUserEmail(req) || 'anonymous';
    const body = await req.json();

    await db.insert(interview_answers).values({
      sessionId: String(params.interviewid),
      question: String(body.question),
      correctAnswer: String(body.correctAnswer || ''),
      userAnswer: String(body.userAnswer || ''),
      feedback: String(body.feedback || ''),
      rating: Number(body.rating || 0),
      userEmail,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

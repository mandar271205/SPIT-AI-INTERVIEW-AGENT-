export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { db } from '@/utils/db';
import { interview_sessions } from '@/utils/schema';
import { desc, eq } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import moment from 'moment';

function getUserEmail(req) {
  const cookie = req.cookies.get('user_email');
  return cookie?.value ? decodeURIComponent(cookie.value) : null;
}

export async function GET(req) {
  try {
    const userEmail = getUserEmail(req);
    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const interviews = await db.select()
      .from(interview_sessions)
      .where(eq(interview_sessions.createdBy, userEmail))
      .orderBy(desc(interview_sessions.id));

    return NextResponse.json({ interviews });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const userEmail = getUserEmail(req);
    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const result = await db.insert(interview_sessions).values({
      mockId: uuidv4(),
      generatedQuestions: JSON.stringify(body.generatedQuestions || []),
      jobPosition: body.jobPosition,
      jobDescription: body.jobDescription,
      jobExperience: body.jobExperience,
      resumeSnapshot: body.resumeSnapshot || null,
      targetCompany: body.targetCompany || null,
      roundType: body.roundType || null,
      createdBy: userEmail,
      createdAt: moment().format('YYYY-MM-DD HH:mm:ss'),
    }).returning({ mockId: interview_sessions.mockId });

    return NextResponse.json({ success: true, mockId: result[0].mockId });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

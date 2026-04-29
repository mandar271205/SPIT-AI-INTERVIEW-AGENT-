import { NextResponse } from 'next/server';
import { db } from '@/utils/db';
import { interview_sessions } from '@/utils/schema';
import { eq } from 'drizzle-orm';

export async function GET(_req, { params }) {
  try {
    const result = await db.select()
      .from(interview_sessions)
      .where(eq(interview_sessions.mockId, params.interviewid));

    if (result.length === 0) {
      return NextResponse.json({ error: 'Interview not found' }, { status: 404 });
    }

    return NextResponse.json({ interview: result[0] });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

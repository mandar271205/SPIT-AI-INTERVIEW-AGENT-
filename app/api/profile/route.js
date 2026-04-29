export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { db } from '@/utils/db';
import { cv_uploads, interview_sessions } from '@/utils/schema';
import { desc, eq } from 'drizzle-orm';

function getUserEmail(req) {
  const cookie = req.cookies.get('user_email');
  return cookie?.value ? decodeURIComponent(cookie.value) : null;
}

export async function GET(req) {
  try {
    const userEmail = getUserEmail(req);
    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const [mockInterviews, cvUploads] = await Promise.all([
      db.select()
        .from(interview_sessions)
        .where(eq(interview_sessions.createdBy, userEmail))
        .orderBy(desc(interview_sessions.id)),
      db.select()
        .from(cv_uploads)
        .where(eq(cv_uploads.userEmail, userEmail))
        .orderBy(desc(cv_uploads.id)),
    ]);

    return NextResponse.json({ mockInterviews, cvUploads });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { db } from '@/utils/db';
import { planner_tasks } from '@/utils/schema';
import { asc, eq, and } from 'drizzle-orm';

function getUserEmail(req) {
  const cookie = req.cookies.get('user_email');
  return cookie?.value ? decodeURIComponent(cookie.value) : null;
}

export async function GET(req) {
  try {
    const userEmail = getUserEmail(req);
    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const tasks = await db.select()
      .from(planner_tasks)
      .where(eq(planner_tasks.userEmail, userEmail))
      .orderBy(asc(planner_tasks.week), asc(planner_tasks.day), asc(planner_tasks.id));

    return NextResponse.json({ tasks });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(req) {
  try {
    const userEmail = getUserEmail(req);
    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id, status } = await req.json();
    if (!id || !status) return NextResponse.json({ error: 'Missing id or status' }, { status: 400 });

    const result = await db.update(planner_tasks)
      .set({ status, updatedAt: new Date().toISOString() })
      .where(and(eq(planner_tasks.id, Number(id)), eq(planner_tasks.userEmail, userEmail)))
      .returning();

    return NextResponse.json({ success: true, task: result[0] });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

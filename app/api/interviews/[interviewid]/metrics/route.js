import { NextResponse } from 'next/server';
import { db } from '@/utils/db';
import { session_metrics } from '@/utils/schema';
import { eq } from 'drizzle-orm';

export async function GET(_req, { params }) {
  try {
    const metrics = await db.select()
      .from(session_metrics)
      .where(eq(session_metrics.sessionId, params.interviewid));

    return NextResponse.json({ metrics: metrics[0] || null });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req, { params }) {
  try {
    const body = await req.json();

    await db.insert(session_metrics).values({
      sessionId: String(params.interviewid),
      eyeContactScore: Number(body.eyeContactScore || 0),
      handGestureCount: Number(body.handGestureCount || 0),
      badPostureCount: Number(body.badPostureCount || 0),
      samplesJson: body.samplesJson || null,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

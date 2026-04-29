export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { db } from '@/utils/db';
import { quick_practice_sessions } from '@/utils/schema';
import { chatSession } from '@/utils/llmclient';

function getUserEmail(req) {
  const cookie = req.cookies.get('user_email');
  return cookie?.value ? decodeURIComponent(cookie.value) : null;
}

function extractJsonArray(text) {
  const match = text.match(/\[[\s\S]*\]/);
  if (!match) throw new Error('AI did not return a valid question list');
  return JSON.parse(match[0]);
}

export async function POST(req) {
  try {
    const userEmail = getUserEmail(req);
    if (!userEmail) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const topic = body.topic || 'General interview practice';

    if (body.mode === 'score') {
      const prompt = `Score this quick interview drill answer.
Question: ${body.question}
Ideal answer: ${body.idealAnswer || 'N/A'}
User answer: ${body.userAnswer}

Return ONLY JSON:
{"score": <number 1-10>, "tip": "<one specific improvement tip>"}`;
      const result = await chatSession.sendMessage(prompt);
      const text = result.response.text().trim().replace(/```json/g, '').replace(/```/g, '');
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) throw new Error('AI did not return valid score JSON');
      return NextResponse.json(JSON.parse(jsonMatch[0]));
    }

    const prompt = `Generate exactly 5 concise interview practice questions for: ${topic}.
Return ONLY a raw JSON array:
[{"question":"...", "answer":"..."}]`;
    const result = await chatSession.sendMessage(prompt);
    const questions = extractJsonArray(result.response.text());

    await db.insert(quick_practice_sessions).values({
      userEmail,
      topic,
      questionsJson: JSON.stringify(questions),
      averageScore: null,
    });

    return NextResponse.json({ questions });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

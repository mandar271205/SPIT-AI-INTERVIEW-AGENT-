export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { chatSession } from '@/utils/llmclient';

export async function POST(req) {
  try {
    const { question, userAnswer, feedback, followUp } = await req.json();
    if (!followUp) return NextResponse.json({ error: 'Question required' }, { status: 400 });

    const prompt = `You are an interview coach. Answer the user's follow-up in a practical, concise way.

Original interview question: ${question}
Candidate answer: ${userAnswer}
Existing feedback: ${feedback}
User follow-up: ${followUp}

Give a direct coaching answer with one concrete example if useful.`;

    const result = await chatSession.sendMessage(prompt);
    return NextResponse.json({ response: result.response.text() });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

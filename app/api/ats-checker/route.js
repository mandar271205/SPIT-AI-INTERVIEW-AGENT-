import { NextResponse } from 'next/server';

const NVIDIA_NIM_URL = "https://integrate.api.nvidia.com/v1/chat/completions";
const MODEL = "meta/llama-3.1-8b-instruct";

function buildAtsPrompt({ analysisOption, pdfText, jobDescription }) {
  const jdInstructions = jobDescription?.trim()
    ? `Compare the resume against this job description:\n${jobDescription}`
    : 'No job description was provided. Score against a general ATS screen for the most suitable role.';

  return `You are ResumeChecker, an expert ATS analyst.

Return ONLY valid JSON. Do not use markdown, code fences, headings, or extra text.

Analysis mode: ${analysisOption}

JSON schema:
{
  "atsScore": number,
  "matchPercent": number,
  "bestFitRole": string,
  "summary": string,
  "strengths": [string],
  "keywordGaps": [
    { "keyword": string, "status": "missing" | "partial" | "present", "reason": string }
  ],
  "formattingIssues": [string],
  "tailoringSuggestions": [string],
  "scoreBreakdown": [
    { "label": "Keywords" | "Formatting" | "Relevance" | "Impact" | "Clarity", "score": number, "note": string }
  ],
  "priorityFixes": [string],
  "rewrittenBullets": [string]
}

Scoring rules:
- atsScore must be an integer from 0 to 100.
- matchPercent must be an integer from 0 to 100.
- If no job description is provided, matchPercent should equal atsScore.
- Include 5 to 10 keywordGaps.
- Include at least 4 priorityFixes.
- Keep every list item short and actionable.

${jdInstructions}

Resume:
${pdfText}`;
}

function extractJsonObject(text) {
  if (!text) return null;
  const cleaned = text.trim().replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```$/i, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {}

  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start !== -1 && end !== -1 && end > start) {
    try {
      return JSON.parse(cleaned.slice(start, end + 1));
    } catch {}
  }

  return null;
}

function parseScoreFromText(text) {
  const scoreMatch = text?.match(/(?:ATS|compatibility|overall)[^\d]{0,30}(\d{1,3})\s*(?:\/\s*100|%)/i)
    || text?.match(/(\d{1,3})\s*\/\s*100/i);
  const score = scoreMatch ? Math.min(100, Math.max(0, Number(scoreMatch[1]))) : 0;
  return Number.isFinite(score) ? score : 0;
}

function normalizeAnalysis(parsed, rawText, analysisOption) {
  const fallbackScore = parseScoreFromText(rawText);
  const analysis = parsed && typeof parsed === 'object' ? parsed : {};

  return {
    atsScore: Math.round(Number(analysis.atsScore) || fallbackScore || 0),
    matchPercent: Math.round(Number(analysis.matchPercent) || Number(analysis.atsScore) || fallbackScore || 0),
    bestFitRole: analysis.bestFitRole || 'Not specified',
    summary: analysis.summary || rawText || 'Analysis completed.',
    strengths: Array.isArray(analysis.strengths) ? analysis.strengths : [],
    keywordGaps: Array.isArray(analysis.keywordGaps) ? analysis.keywordGaps : [],
    formattingIssues: Array.isArray(analysis.formattingIssues) ? analysis.formattingIssues : [],
    tailoringSuggestions: Array.isArray(analysis.tailoringSuggestions) ? analysis.tailoringSuggestions : [],
    scoreBreakdown: Array.isArray(analysis.scoreBreakdown) ? analysis.scoreBreakdown : [],
    priorityFixes: Array.isArray(analysis.priorityFixes) ? analysis.priorityFixes : [],
    rewrittenBullets: Array.isArray(analysis.rewrittenBullets) ? analysis.rewrittenBullets : [],
    mode: analysisOption,
    rawText,
  };
}

export async function POST(request) {
  try {
    const formData = await request.formData();
    const resumeFile = formData.get('resume');
    const jobDescription = formData.get('job_description') || '';
    const analysisOption = formData.get('analysis_option') || 'Quick Scan';

    if (!resumeFile) {
      return NextResponse.json({ success: false, error: 'No resume file provided' }, { status: 400 });
    }

    // Convert file to buffer
    const arrayBuffer = await resumeFile.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Parse PDF — dynamic import to avoid Next.js bundling issues
    let pdfText = '';
    try {
      const pdfParse = (await import('pdf-parse/lib/pdf-parse.js')).default;
      const data = await pdfParse(buffer);
      pdfText = data.text;
    } catch (parseError) {
      console.error('PDF Parse Error:', parseError);
      return NextResponse.json(
        { success: false, error: 'Failed to parse PDF. Make sure the file is a valid, text-based PDF (not a scanned image).' },
        { status: 400 }
      );
    }

    if (!pdfText.trim()) {
      return NextResponse.json(
        { success: false, error: 'Could not extract text from the PDF. It may be a scanned image — please use a text-based PDF.' },
        { status: 400 }
      );
    }

    const prompt = buildAtsPrompt({ analysisOption, pdfText, jobDescription });

    // Call NVIDIA NIM API directly (server-side, no CORS issue)
    const apiKey = process.env.LLM_API_KEY || process.env.NVIDIA_API_KEY || process.env.NEXT_PUBLIC_KEY_GEMINI;
    if (!apiKey) {
      console.error('NVIDIA API key missing from environment');
      return NextResponse.json({ success: false, error: 'API key not configured on server.' }, { status: 500 });
    }

    const aiResponse = await fetch(NVIDIA_NIM_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.2,
        top_p: 0.7,
        max_tokens: 4096,
      }),
    });

    if (!aiResponse.ok) {
      const errData = await aiResponse.json().catch(() => ({}));
      const errMsg = errData?.detail || errData?.error?.message || aiResponse.statusText;
      console.error('NVIDIA API error:', aiResponse.status, errMsg);
      return NextResponse.json({ success: false, error: `AI service error: ${errMsg}` }, { status: aiResponse.status });
    }

    const aiData = await aiResponse.json();
    const responseText = aiData?.choices?.[0]?.message?.content ?? '';

    if (!responseText) {
      return NextResponse.json({ success: false, error: 'AI returned an empty response. Please try again.' }, { status: 500 });
    }

    const parsedAnalysis = extractJsonObject(responseText);
    const analysis = normalizeAnalysis(parsedAnalysis, responseText, analysisOption);

    return NextResponse.json({ success: true, analysis, rawAnalysis: responseText, pdfText });

  } catch (error) {
    console.error('ATS Checker unhandled error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

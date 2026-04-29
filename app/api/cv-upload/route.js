export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { db } from '../../../utils/db';
import { cv_uploads, planner_tasks, preparation_planner } from '../../../utils/schema';
import { chatSession } from '../../../utils/llmclient';
import { eq } from 'drizzle-orm';

/** Read the user email from the cookie set at sign-in. */
function getUserEmail(req) {
  const cookie = req.cookies.get('user_email');
  return cookie?.value ? decodeURIComponent(cookie.value) : null;
}

export async function POST(req) {
  try {
    const userEmail = getUserEmail(req);
    if (!userEmail) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { cvText } = await req.json();

    if (!cvText) {
      return NextResponse.json({ error: 'CV Text is required' }, { status: 400 });
    }

    // Step 1: Analyze CV using AI
    const prompt = `Analyze this CV text and generate a structured JSON response. 
    Include:
    1. "extractedSkills": Array of technical and soft skills.
    2. "extractedProjects": Array of brief project descriptions.
    3. "targetRoles": Array of likely job titles this CV fits.
    4. "planner": Object with "readinessBaseline" score out of 100 and "weeks" array.
    5. Each planner week must include "week" and "tasks"; each task must include "day", "task", and "topic".
    
    Ensure output is ONLY valid JSON.
    
    CV Text: ${cvText}`;

    const aiResult = await chatSession.sendMessage(prompt);
    let aiResponseText = aiResult.response.text();
    
    // Extract JSON block using regex to ignore any surrounding conversational text
    const jsonMatch = aiResponseText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("Failed to extract valid JSON from the AI response.");
    }

    const analysis = JSON.parse(jsonMatch[0]);

    // Step 2: Save to cv_uploads
    const cvUploadResult = await db.insert(cv_uploads).values({
      userEmail,
      cvText,
      extractedSkills: JSON.stringify(analysis.extractedSkills || []),
      extractedProjects: JSON.stringify(analysis.extractedProjects || []),
      targetRoles: JSON.stringify(analysis.targetRoles || []),
    }).returning({ id: cv_uploads.id });

    // Step 3: Upsert Preparation Planner
    // We only keep one active planner per user, or update existing
    const existingPlanner = await db.select().from(preparation_planner).where(eq(preparation_planner.userEmail, userEmail));
    
    let plannerId;
    if (existingPlanner.length > 0) {
      const result = await db.update(preparation_planner).set({
        plannerJson: JSON.stringify(analysis.planner),
        readinessBaseline: analysis.planner?.readinessBaseline || 50,
        updatedAt: new Date().toISOString(),
      }).where(eq(preparation_planner.userEmail, userEmail)).returning({ id: preparation_planner.id });
      plannerId = result[0].id;
    } else {
      const result = await db.insert(preparation_planner).values({
        userEmail,
        plannerJson: JSON.stringify(analysis.planner),
        readinessBaseline: analysis.planner?.readinessBaseline || 50,
      }).returning({ id: preparation_planner.id });
      plannerId = result[0].id;
    }

    const weeks = Array.isArray(analysis.planner?.weeks) ? analysis.planner.weeks : [];
    const tasks = weeks.flatMap((weekBlock, weekIndex) => {
      const weekNumber = Number(weekBlock.week || weekIndex + 1);
      const weekTasks = Array.isArray(weekBlock.tasks) ? weekBlock.tasks : [];
      return weekTasks.map((task, taskIndex) => ({
        userEmail,
        week: weekNumber,
        day: Number(task.day || taskIndex + 1),
        task: String(task.task || task.title || task),
        topic: String(task.topic || 'General'),
        sourcePlannerId: plannerId,
        status: 'pending',
      })).filter((task) => task.task.trim().length > 0);
    });

    if (tasks.length > 0) {
      const existingTasks = await db.select().from(planner_tasks).where(eq(planner_tasks.userEmail, userEmail));
      for (const existingTask of existingTasks) {
        await db.delete(planner_tasks).where(eq(planner_tasks.id, existingTask.id));
      }
      await db.insert(planner_tasks).values(tasks);
    }

    return NextResponse.json({ success: true, cvId: cvUploadResult[0].id, plannerId });
  } catch (error) {
    console.error("CV Upload error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { db } from '@/utils/db';
import { password_reset_tokens, usersTable } from '@/utils/schema';
import { createResetToken, hashToken } from '@/utils/auth';
import { eq } from 'drizzle-orm';

async function sendResetEmail({ email, resetLink }) {
  if (!process.env.RESEND_API_KEY) return { sent: false };

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: process.env.RESEND_FROM_EMAIL || 'SENTIENCE <onboarding@resend.dev>',
      to: email,
      subject: 'Reset your SENTIENCE password',
      html: `
        <div style="font-family:Arial,sans-serif;line-height:1.6;color:#111827">
          <h2>Reset your password</h2>
          <p>Use this secure link to set a new password:</p>
          <p><a href="${resetLink}" style="display:inline-block;background:#2563eb;color:white;padding:12px 18px;border-radius:8px;text-decoration:none;font-weight:700">Reset password</a></p>
          <p>This link expires in 30 minutes.</p>
        </div>
      `,
    }),
  });

  if (!res.ok) {
    const message = await res.text().catch(() => '');
    throw new Error(message || 'Failed to send reset email');
  }

  return { sent: true };
}

export async function POST(req) {
  try {
    const { email } = await req.json();
    if (!email) return NextResponse.json({ error: 'Email is required' }, { status: 400 });

    const users = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
    if (users.length === 0) {
      return NextResponse.json({ success: true, message: 'If an account exists, a reset link has been sent.' });
    }

    const token = createResetToken();
    const tokenHash = hashToken(token);
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    const origin = req.headers.get('origin') || new URL(req.url).origin;
    const resetLink = `${origin}/reset-password?token=${token}`;

    await db.insert(password_reset_tokens).values({
      userEmail: email,
      tokenHash,
      expiresAt,
      used: false,
    });

    const emailResult = await sendResetEmail({ email, resetLink });

    return NextResponse.json({
      success: true,
      message: emailResult.sent
        ? 'Password reset email sent.'
        : 'Reset link generated. Configure RESEND_API_KEY to send real emails.',
      devResetLink: process.env.NODE_ENV === 'production' ? undefined : resetLink,
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { db } from '@/utils/db';
import { password_reset_tokens, usersTable } from '@/utils/schema';
import { hashPassword, hashToken } from '@/utils/auth';
import { and, eq } from 'drizzle-orm';

export async function POST(req) {
  try {
    const { token, password } = await req.json();
    if (!token || !password) {
      return NextResponse.json({ error: 'Token and password are required' }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 });
    }

    const tokenHash = hashToken(token);
    const rows = await db.select()
      .from(password_reset_tokens)
      .where(and(eq(password_reset_tokens.tokenHash, tokenHash), eq(password_reset_tokens.used, false)))
      .limit(1);

    const reset = rows[0];
    if (!reset || new Date(reset.expiresAt).getTime() < Date.now()) {
      return NextResponse.json({ error: 'Reset link is invalid or expired' }, { status: 400 });
    }

    await db.update(usersTable)
      .set({ password: hashPassword(password) })
      .where(eq(usersTable.email, reset.userEmail));

    await db.update(password_reset_tokens)
      .set({ used: true })
      .where(eq(password_reset_tokens.id, reset.id));

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

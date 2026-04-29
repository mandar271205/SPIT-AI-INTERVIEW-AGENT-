import GoogleProvider from 'next-auth/providers/google';
import { db } from '@/utils/db';
import { usersTable } from '@/utils/schema';
import { hashPassword } from '@/utils/auth';
import { eq } from 'drizzle-orm';
import crypto from 'crypto';

const providers = [];

if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  providers.push(
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    })
  );
}

export const authOptions = {
  providers,
  secret: process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET || 'sentience-local-dev-secret',
  callbacks: {
    async signIn({ user }) {
      if (!user?.email) return false;

      const existing = await db.select()
        .from(usersTable)
        .where(eq(usersTable.email, user.email))
        .limit(1);

      if (existing.length === 0) {
        await db.insert(usersTable).values({
          name: user.name || null,
          username: user.email.split('@')[0],
          email: user.email,
          password: hashPassword(crypto.randomBytes(18).toString('hex')),
          createdAt: new Date().toISOString(),
        });
      }

      return true;
    },
    async session({ session }) {
      return session;
    },
  },
};

"use client";
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LoaderCircle } from 'lucide-react';

export default function OAuthBridgePage() {
  const router = useRouter();
  const [message, setMessage] = useState('Completing Google sign in...');

  useEffect(() => {
    const finish = async () => {
      try {
        const res = await fetch('/api/auth/oauth-session', { method: 'POST' });
        if (!res.ok) throw new Error('Could not create app session');
        router.replace('/dashboard');
      } catch (error) {
        setMessage('Google sign in could not be completed. Please try email sign in.');
        setTimeout(() => router.replace('/auth-signin'), 1800);
      }
    };

    finish();
  }, [router]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-white text-gray-700">
      <LoaderCircle className="w-8 h-8 animate-spin text-blue-600 mb-4" />
      <p className="font-bold">{message}</p>
    </div>
  );
}

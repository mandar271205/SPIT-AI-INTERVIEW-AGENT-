"use client";
import { useState } from 'react';
import Link from 'next/link';
import { LoaderCircle, Mail } from 'lucide-react';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [devLink, setDevLink] = useState('');
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');
    setDevLink('');

    try {
      const res = await fetch('/api/auth/forgot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to start reset');
      setMessage(data.message || 'If an account exists, a reset link has been sent.');
      if (data.devResetLink) setDevLink(data.devResetLink);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-6">
      <div className="w-full max-w-md bg-white border border-gray-100 rounded-2xl shadow-sm p-8">
        <h1 className="text-3xl font-extrabold text-gray-900">Reset password</h1>
        <p className="text-gray-500 font-medium mt-2">Enter your account email and we will send a reset link.</p>

        {error && <div className="mt-5 rounded-xl bg-red-50 border border-red-100 p-4 text-sm font-semibold text-red-700">{error}</div>}
        {message && <div className="mt-5 rounded-xl bg-green-50 border border-green-100 p-4 text-sm font-semibold text-green-700">{message}</div>}
        {devLink && (
          <div className="mt-4 rounded-xl bg-blue-50 border border-blue-100 p-4 text-sm font-semibold text-blue-700 break-all">
            Local reset link: <Link href={devLink} className="underline">{devLink}</Link>
          </div>
        )}

        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Email</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:border-blue-500 outline-none"
                placeholder="you@example.com"
                required
              />
            </div>
          </div>
          <button disabled={loading} className="w-full rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 disabled:opacity-60">
            {loading ? <span className="inline-flex items-center gap-2"><LoaderCircle className="w-4 h-4 animate-spin" /> Sending...</span> : 'Send reset link'}
          </button>
        </form>

        <Link href="/auth-signin" className="block text-center mt-6 text-sm font-bold text-blue-600">Back to sign in</Link>
      </div>
    </div>
  );
}

"use client";
import { useSearchParams, useRouter } from 'next/navigation';
import { Suspense } from 'react';
import { useState } from 'react';
import { LoaderCircle, Lock } from 'lucide-react';

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not reset password');
      router.replace('/auth-signin');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-6">
      <div className="w-full max-w-md bg-white border border-gray-100 rounded-2xl shadow-sm p-8">
        <h1 className="text-3xl font-extrabold text-gray-900">Create new password</h1>
        <p className="text-gray-500 font-medium mt-2">Choose a new password for your SENTIENCE account.</p>

        {!token && <div className="mt-5 rounded-xl bg-red-50 border border-red-100 p-4 text-sm font-semibold text-red-700">Missing reset token.</div>}
        {error && <div className="mt-5 rounded-xl bg-red-50 border border-red-100 p-4 text-sm font-semibold text-red-700">{error}</div>}

        <form onSubmit={submit} className="mt-6 space-y-4">
          {[
            ['New password', password, setPassword],
            ['Confirm password', confirmPassword, setConfirmPassword],
          ].map(([label, value, setter]) => (
            <div key={label}>
              <label className="block text-sm font-bold text-gray-700 mb-2">{label}</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="password"
                  value={value}
                  onChange={(event) => setter(event.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:border-blue-500 outline-none"
                  placeholder="Minimum 6 characters"
                  required
                />
              </div>
            </div>
          ))}

          <button disabled={loading || !token} className="w-full rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 disabled:opacity-60">
            {loading ? <span className="inline-flex items-center gap-2"><LoaderCircle className="w-4 h-4 animate-spin" /> Saving...</span> : 'Reset password'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <LoaderCircle className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    }>
      <ResetPasswordForm />
    </Suspense>
  );
}

'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { LoaderCircle, Lock, Mail, UserPlus, CheckCircle2, User, ArrowRight, Sparkles, Shield, Zap } from 'lucide-react';

export default function SignUpPage() {
  const router = useRouter();

  // Form State
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSignUp = async (e) => {
    e.preventDefault();
    setError('');

    if (!name || !username || !email || !password) {
      setError('Please fill in all fields');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, username, email, password, action: 'signup' }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Sign up failed');
        setLoading(false);
        return;
      }

      router.push('/dashboard');
    } catch (err) {
      setError('An error occurred. Please try again later.');
      setLoading(false);
    }
  };

  const features = [
    { icon: Sparkles, label: 'AI-Powered Questions', desc: 'Tailored to your role and experience level', color: 'text-blue-400', bg: 'bg-blue-400/10' },
    { icon: Shield, label: 'Real-Time Feedback', desc: 'Instant analysis on every answer you give', color: 'text-cyan-400', bg: 'bg-cyan-400/10' },
    { icon: Zap, label: 'ATS Resume Scorer', desc: 'Get your resume past the bots, every time', color: 'text-indigo-400', bg: 'bg-indigo-400/10' },
  ];

  return (
    <div className="min-h-screen flex bg-white font-sans">

      {/* ── Left: Form Panel ── */}
      <div className="w-full lg:w-[52%] flex flex-col justify-center px-6 sm:px-12 lg:px-20 py-12 overflow-y-auto">

        {/* Logo */}
        <Link href="/" className="flex items-center gap-2.5 mb-12 w-fit group">
          <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center shadow-md shadow-blue-200 group-hover:scale-105 transition-transform">
            <span className="text-white font-extrabold text-lg leading-none">S</span>
          </div>
          <span className="font-extrabold text-2xl tracking-tight text-gray-900">SENTIENCE</span>
        </Link>

        <div className="w-full max-w-md mx-auto lg:mx-0">

          {/* Step Indicator */}
          <div className="flex items-center gap-3 mb-10">
            <div className="flex items-center justify-center w-8 h-8 rounded-full text-sm font-extrabold bg-blue-600 text-white shadow-md shadow-blue-200">1</div>
            <div className="flex-1 h-1 rounded-full bg-blue-100"></div>
            <div className="flex items-center justify-center w-8 h-8 rounded-full text-sm font-extrabold bg-blue-50 text-blue-600">✓</div>
          </div>

          {/* Heading */}
          <div className="mb-8">
            <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight mb-2">
              Create your account
            </h1>
            <p className="text-gray-500 font-medium">
              Join thousands preparing smarter with AI.
            </p>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="mb-6 flex items-start gap-3 p-4 bg-red-50 border border-red-100 text-red-700 rounded-2xl text-sm font-medium">
              <span className="shrink-0 mt-0.5 w-4 h-4 rounded-full bg-red-200 flex items-center justify-center text-red-700 font-black text-xs">!</span>
              {error}
            </div>
          )}

          <form onSubmit={handleSignUp} className="space-y-5">

              {/* Name + Username */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-extrabold text-gray-500 uppercase tracking-wider mb-2">Full Name</label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full pl-10 pr-4 py-3.5 border border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-50 text-sm font-medium text-gray-900 placeholder-gray-400 outline-none transition-all"
                      placeholder="John Doe"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-gray-500 uppercase tracking-wider mb-2">Username</label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-sm">@</span>
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full pl-9 pr-4 py-3.5 border border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-50 text-sm font-medium text-gray-900 placeholder-gray-400 outline-none transition-all"
                      placeholder="johndoe"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Email */}
              <div>
                <label className="block text-xs font-extrabold text-gray-500 uppercase tracking-wider mb-2">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-3.5 border border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-50 text-sm font-medium text-gray-900 placeholder-gray-400 outline-none transition-all"
                    placeholder="you@example.com"
                    required
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label className="block text-xs font-extrabold text-gray-500 uppercase tracking-wider mb-2">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-12 py-3.5 border border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-50 text-sm font-medium text-gray-900 placeholder-gray-400 outline-none transition-all"
                    placeholder="Min. 6 characters"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-400 hover:text-blue-600 transition-colors"
                  >
                    {showPassword ? 'HIDE' : 'SHOW'}
                  </button>
                </div>
                {/* Password strength hint */}
                {password.length > 0 && (
                  <div className="flex gap-1.5 mt-2">
                    {[1,2,3,4].map(i => (
                      <div key={i} className={`h-1 flex-1 rounded-full transition-all ${password.length >= i*3 ? (password.length >= 10 ? 'bg-green-500' : 'bg-blue-500') : 'bg-gray-100'}`}></div>
                    ))}
                    <span className="text-xs font-bold ml-1 text-gray-400">
                      {password.length < 6 ? 'Weak' : password.length < 10 ? 'Good' : 'Strong'}
                    </span>
                  </div>
                )}
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="w-full mt-4 flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-extrabold py-4 rounded-xl shadow-xl shadow-blue-200 hover:shadow-blue-300 transition-all hover:-translate-y-0.5 active:translate-y-0 text-base"
              >
                {loading ? (
                  <><LoaderCircle className="w-5 h-5 animate-spin" /> Creating account...</>
                ) : (
                  <>Create Account <ArrowRight className="w-5 h-5" /></>
                )}
              </button>

              <p className="text-center text-sm font-medium text-gray-500 pt-2">
                Already have an account?{' '}
                <Link href="/signin" className="text-blue-600 font-extrabold hover:underline">
                  Sign in
                </Link>
              </p>
            </form>
        </div>
      </div>

      {/* ── Right: Visual Panel ── */}
      <div className="hidden lg:flex lg:w-[48%] bg-gradient-to-br from-blue-700 via-blue-600 to-cyan-500 relative overflow-hidden flex-col justify-between p-16">
        {/* Background decoration */}
        <div className="absolute top-[-120px] right-[-120px] w-[500px] h-[500px] rounded-full bg-white/5 pointer-events-none"></div>
        <div className="absolute bottom-[-80px] left-[-80px] w-[400px] h-[400px] rounded-full bg-white/5 pointer-events-none"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] rounded-full bg-cyan-400/10 blur-3xl pointer-events-none"></div>

        {/* Top wordmark */}
        <div className="relative z-10 flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
            <span className="text-white font-extrabold text-lg leading-none">S</span>
          </div>
          <span className="font-extrabold text-2xl tracking-tight text-white">SENTIENCE</span>
        </div>

        {/* Main content */}
        <div className="relative z-10 flex-1 flex flex-col justify-center py-16">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/15 backdrop-blur-sm text-white/90 font-bold text-xs uppercase tracking-wider mb-6 w-fit">
            <Sparkles className="w-3.5 h-3.5" /> Join 10,000+ Candidates
          </div>
          <h2 className="text-5xl xl:text-6xl font-extrabold text-white leading-tight mb-6">
            Ace Every<br />
            <span className="text-cyan-200">Interview.</span>
          </h2>
          <p className="text-blue-100 text-lg leading-relaxed max-w-sm font-medium mb-12">
            Practice with AI, get real-time feedback, and land the job you deserve. Start for free today.
          </p>

          {/* Feature cards */}
          <div className="space-y-4">
            {features.map(({ icon: Icon, label, desc, color, bg }) => (
              <div key={label} className="flex items-center gap-4 p-4 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/10 hover:bg-white/15 transition-colors">
                <div className={`w-10 h-10 rounded-xl ${bg} flex items-center justify-center shrink-0`}>
                  <Icon className={`w-5 h-5 ${color}`} />
                </div>
                <div>
                  <p className="text-white font-bold text-sm">{label}</p>
                  <p className="text-blue-200 text-xs font-medium">{desc}</p>
                </div>
                <CheckCircle2 className="w-4 h-4 text-cyan-300 ml-auto shrink-0" />
              </div>
            ))}
          </div>
        </div>

        {/* Bottom social proof */}
        <div className="relative z-10 flex items-center gap-4 pt-8 border-t border-white/10">
          <div className="flex -space-x-3">
            {['A','B','C','D'].map((l, i) => (
              <div key={i} className="w-9 h-9 rounded-full bg-gradient-to-br from-white/30 to-white/10 border-2 border-white/20 flex items-center justify-center text-white text-xs font-extrabold">
                {l}
              </div>
            ))}
          </div>
          <p className="text-blue-100 text-sm font-medium">
            <span className="text-white font-extrabold">4.9★</span> — Loved by 10k+ job seekers
          </p>
        </div>
      </div>

    </div>
  );
}

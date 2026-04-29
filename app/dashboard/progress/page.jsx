"use client";
import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Activity, BarChart3, CalendarDays, Target } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function ProgressPage() {
  const [data, setData] = useState({ sessions: [], summary: null, weakTopics: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/progress')
      .then((res) => res.json())
      .then((json) => setData(json))
      .finally(() => setLoading(false));
  }, []);

  const radar = useMemo(() => {
    const latest = data.sessions?.[data.sessions.length - 1];
    return [
      { label: 'Technical', value: latest?.answerScore || 0 },
      { label: 'Eye Contact', value: latest?.eyeContactScore || 0 },
      { label: 'Posture', value: Math.max(0, 100 - ((latest?.badPostureCount || 0) * 12)) },
      { label: 'Gestures', value: Math.max(0, 100 - Math.abs((latest?.handGestureCount || 0) - 8) * 5) },
    ];
  }, [data.sessions]);

  if (loading) {
    return <div className="p-10 text-gray-500 font-medium">Loading progress...</div>;
  }

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto min-h-screen">
      <div className="mb-8">
        <h2 className="font-extrabold text-3xl text-gray-900">My Progress</h2>
        <p className="text-gray-500 mt-1 font-medium">Track interview quality, body language, and weak areas over time.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        {[
          ['Sessions', data.summary?.totalSessions || 0, CalendarDays],
          ['Average Score', `${data.summary?.averageScore || 0}/10`, BarChart3],
          ['Latest Score', `${data.summary?.latestScore || 0}/10`, Activity],
          ['Weak Topics', data.summary?.weakTopicCount || 0, Target],
        ].map(([label, value, Icon]) => (
          <div key={label} className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
            <Icon className="w-5 h-5 text-blue-600 mb-3" />
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wide">{label}</p>
            <p className="text-3xl font-black text-gray-900 mt-1">{value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <section className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm">
          <h3 className="text-xl font-bold text-gray-900 mb-5">Score Over Time</h3>
          <div className="h-56 flex items-end gap-3 border-b border-gray-100 pb-4">
            {(data.sessions || []).map((session) => (
              <div key={session.id} className="flex-1 flex flex-col items-center gap-2 min-w-8">
                <div
                  className="w-full max-w-10 rounded-t-lg bg-blue-600"
                  style={{ height: `${Math.max(8, session.answerScore * 18)}px` }}
                  title={`${session.role}: ${session.answerScore}/10`}
                />
                <span className="text-[10px] text-gray-400 rotate-[-20deg]">{session.role?.slice(0, 8)}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm">
          <h3 className="text-xl font-bold text-gray-900 mb-5">Skill Radar</h3>
          <div className="space-y-4">
            {radar.map((item) => (
              <div key={item.label}>
                <div className="flex justify-between text-sm font-bold text-gray-700 mb-1">
                  <span>{item.label}</span>
                  <span>{item.value}%</span>
                </div>
                <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-blue-600 to-cyan-500 rounded-full" style={{ width: `${Math.min(100, item.value)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm mt-8">
        <h3 className="text-xl font-bold text-gray-900 mb-4">Retry Weak Topics</h3>
        {data.weakTopics?.length ? (
          <div className="space-y-3">
            {data.weakTopics.map((item, index) => (
              <div key={`${item.sessionId}-${index}`} className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-gray-50 border border-gray-100 rounded-xl p-4">
                <div>
                  <p className="font-bold text-gray-900">{item.question}</p>
                  <p className="text-sm text-gray-500 mt-1">Previous score: {item.rating}/10</p>
                </div>
                <Link href="/dashboard/quick-practice">
                  <Button className="bg-blue-600 hover:bg-blue-700 text-white font-bold">Retry in Quick Drill</Button>
                </Link>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-500 font-medium">No weak topics yet. Complete an interview to unlock targeted retries.</p>
        )}
      </section>
    </div>
  );
}

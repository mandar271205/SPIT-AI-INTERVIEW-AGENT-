"use client";
import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import AddNewInterview from './_components/AddNewInterview';
import { Button } from '@/components/ui/button';
import {
  BarChart3,
  CheckCircle2,
  Circle,
  ClipboardList,
  FileText,
  History,
  LoaderCircle,
  Radar,
  Rocket,
  Target,
} from 'lucide-react';

const journeySteps = [
  { key: 'signup', label: 'Sign Up', helper: 'Account created' },
  { key: 'resume', label: 'Upload Resume', helper: 'ATS and CV scan' },
  { key: 'target', label: 'Set Role + Companies', helper: 'Personalized interview focus' },
  { key: 'plan', label: 'Get 4-Week Plan', helper: 'Readiness score and tasks' },
  { key: 'dashboard', label: 'Personalized Dashboard', helper: 'Today, history, progress' },
];

function getStepStatus(stepKey, onboarding) {
  if (stepKey === 'signup') return true;
  if (stepKey === 'resume') return onboarding?.hasResume;
  if (stepKey === 'target') return onboarding?.hasTargetRole;
  if (stepKey === 'plan') return onboarding?.hasPlanner;
  if (stepKey === 'dashboard') return onboarding?.hasResume || onboarding?.hasInterview;
  return false;
}

function DashboardSkeleton() {
  return (
    <div className="p-6 md:p-10">
      <div className="h-40 rounded-2xl bg-gray-100 animate-pulse mb-6" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="h-36 rounded-2xl bg-gray-100 animate-pulse" />
        <div className="h-36 rounded-2xl bg-gray-100 animate-pulse" />
        <div className="h-36 rounded-2xl bg-gray-100 animate-pulse" />
      </div>
    </div>
  );
}

function DashboardAction({ action }) {
  const handleClick = (event) => {
    if (action.href?.startsWith('#')) {
      event.preventDefault();
      document.querySelector(action.href)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <Link href={action.href || '/dashboard/cv-upload'} onClick={handleClick}>
      <Button className="w-full md:w-auto bg-white text-blue-700 hover:bg-blue-50 font-extrabold px-6 py-6 rounded-xl shadow-sm">
        {action.cta}
      </Button>
    </Link>
  );
}

function SkillRadar({ items }) {
  return (
    <section className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm">
      <div className="flex items-center gap-3 mb-5">
        <div className="p-2 rounded-lg bg-blue-50 text-blue-600">
          <Radar className="w-5 h-5" />
        </div>
        <div>
          <h3 className="text-xl font-extrabold text-gray-900">Skill Radar</h3>
          <p className="text-sm text-gray-500 font-medium">Communication, technical, behavior, confidence, and resume readiness.</p>
        </div>
      </div>
      <div className="space-y-4">
        {(items || []).map((item) => (
          <div key={item.label}>
            <div className="flex justify-between text-sm font-bold text-gray-700 mb-1">
              <span>{item.label}</span>
              <span>{item.value}%</span>
            </div>
            <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-500 transition-all"
                style={{ width: `${Math.max(4, Math.min(100, item.value || 0))}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function RoadmapWidget({ initialTasks }) {
  const [tasks, setTasks] = useState(initialTasks || []);

  useEffect(() => {
    setTasks(initialTasks || []);
  }, [initialTasks]);

  const toggleTask = async (task) => {
    const status = task.status === 'completed' ? 'pending' : 'completed';
    setTasks((items) => items.map((item) => item.id === task.id ? { ...item, status } : item));
    await fetch('/api/planner/tasks', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: task.id, status }),
    }).catch(() => {});
  };

  return (
    <section className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm">
      <div className="flex items-center justify-between gap-4 mb-5">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-blue-50 text-blue-600">
            <ClipboardList className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xl font-extrabold text-gray-900">This Week's Roadmap</h3>
            <p className="text-sm text-gray-500 font-medium">Check off tasks from your preparation planner.</p>
          </div>
        </div>
        <Link href="/dashboard/planner" className="hidden sm:block text-sm font-bold text-blue-600 hover:text-blue-700">
          View all
        </Link>
      </div>

      {tasks.length ? (
        <div className="space-y-3">
          {tasks.map((task) => {
            const done = task.status === 'completed';
            return (
              <button
                key={task.id}
                onClick={() => toggleTask(task)}
                className={`w-full text-left flex items-start gap-3 rounded-xl border p-4 transition-all ${done ? 'bg-green-50 border-green-100 text-green-900' : 'bg-gray-50 border-gray-100 text-gray-800 hover:border-blue-200'}`}
              >
                {done ? <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0 mt-0.5" /> : <Circle className="w-5 h-5 text-gray-400 shrink-0 mt-0.5" />}
                <span>
                  <span className="block text-xs font-bold uppercase tracking-wide text-gray-400">Week {task.week || 1} · Day {task.day || 1} · {task.topic || 'Prep'}</span>
                  <span className={`block text-sm font-semibold mt-1 ${done ? 'line-through opacity-70' : ''}`}>{task.task}</span>
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-gray-200 p-6 text-center">
          <p className="text-sm font-semibold text-gray-500">Upload your resume to generate a checkable roadmap.</p>
          <Link href="/dashboard/cv-upload">
            <Button variant="outline" className="mt-4 rounded-xl font-bold">Create Roadmap</Button>
          </Link>
        </div>
      )}
    </section>
  );
}

function RecentSessions({ sessions }) {
  return (
    <section id="recent-sessions" className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm">
      <div className="flex items-center justify-between gap-4 mb-5">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-blue-50 text-blue-600">
            <History className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xl font-extrabold text-gray-900">Recent Sessions</h3>
            <p className="text-sm text-gray-500 font-medium">Last three mock interviews with quick feedback access.</p>
          </div>
        </div>
        <Link href="/dashboard/progress" className="hidden sm:block text-sm font-bold text-blue-600 hover:text-blue-700">
          Trends
        </Link>
      </div>

      {sessions?.length ? (
        <div className="space-y-3">
          {sessions.map((session) => (
            <div key={session.id} className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-xl border border-gray-100 bg-gray-50 p-4">
              <div>
                <p className="font-extrabold text-gray-900">{session.role}</p>
                <p className="text-xs font-semibold text-gray-500 mt-1">
                  {session.createdAt?.slice(0, 10) || 'Recent'}{session.targetCompany ? ` · ${session.targetCompany}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="rounded-full bg-white border border-gray-100 px-3 py-1 text-sm font-black text-blue-700">
                  {session.score || 0}/10
                </span>
                <Link href={`/dashboard/interview/${session.id}/feedback`}>
                  <Button size="sm" variant="outline" className="rounded-xl font-bold">Feedback</Button>
                </Link>
                <Link href={`/dashboard/interview/${session.id}/start`}>
                  <Button size="sm" className="rounded-xl bg-blue-600 hover:bg-blue-700 font-bold">Retry</Button>
                </Link>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-gray-200 p-6 text-center">
          <p className="text-sm font-semibold text-gray-500">No sessions yet. Create your first mock interview to unlock history.</p>
        </div>
      )}
    </section>
  );
}

function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/dashboard/summary')
      .then((res) => res.json())
      .then((json) => setData(json))
      .finally(() => setLoading(false));
  }, []);

  const completedJourney = useMemo(() => (
    journeySteps.filter((step) => getStepStatus(step.key, data?.onboarding)).length
  ), [data?.onboarding]);

  if (loading) return <DashboardSkeleton />;

  const summary = data?.summary || {};
  const action = data?.todaysAction || {};
  const completionLabel = `${completedJourney}/${journeySteps.length}`;
  const taskLabel = summary.totalTasks ? `${summary.completedTasks}/${summary.totalTasks}` : '0/0';

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto">
      <div className="mb-8">
        <h2 className="font-extrabold text-3xl text-gray-900">Dashboard</h2>
        <p className="text-gray-500 mt-1 font-medium">Your guided path from resume scan to interview feedback and progress tracking.</p>
      </div>

      <section className="rounded-2xl bg-blue-600 p-6 md:p-8 text-white shadow-lg shadow-blue-100 mb-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <p className="text-sm font-black uppercase tracking-wide text-blue-100">Today's Recommended Action</p>
            <h3 className="text-2xl md:text-3xl font-black mt-2">{action.title}</h3>
            <p className="text-blue-100 mt-2 max-w-2xl font-medium">{action.description}</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
            <div className="rounded-xl bg-white/10 border border-white/20 px-5 py-4">
              <p className="text-xs font-bold uppercase text-blue-100">Readiness</p>
              <p className="text-4xl font-black">{summary.readinessScore || 0}%</p>
            </div>
            <DashboardAction action={action} />
          </div>
        </div>
      </section>

      <section className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm mb-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-5">
          <div>
            <h3 className="text-xl font-extrabold text-gray-900">Fixed User Journey</h3>
            <p className="text-sm text-gray-500 font-medium">Onboarding progress: {completionLabel}</p>
          </div>
          <div className="text-sm font-black text-blue-700 bg-blue-50 px-3 py-2 rounded-xl w-fit">
            {summary.sessionCount || 0} session{summary.sessionCount === 1 ? '' : 's'} · {taskLabel} tasks
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          {journeySteps.map((step) => {
            const done = getStepStatus(step.key, data?.onboarding);
            return (
              <div key={step.key} className={`rounded-xl border p-4 ${done ? 'border-green-100 bg-green-50' : 'border-gray-100 bg-gray-50'}`}>
                <div className="flex items-center gap-2 mb-2">
                  {done ? <CheckCircle2 className="w-5 h-5 text-green-600" /> : <Circle className="w-5 h-5 text-gray-400" />}
                  <span className={`text-sm font-black ${done ? 'text-green-900' : 'text-gray-700'}`}>{step.label}</span>
                </div>
                <p className="text-xs font-semibold text-gray-500">{step.helper}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <Link href="/dashboard/ats-checker" className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm hover:shadow-md transition-all">
          <FileText className="w-6 h-6 text-blue-600 mb-4" />
          <p className="font-black text-gray-900">Upload Resume</p>
          <p className="text-sm text-gray-500 font-medium mt-1">Open ATS checker and scan your resume</p>
        </Link>
        <div id="start-interview" className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <Rocket className="w-6 h-6 text-blue-600 mb-4" />
          <p className="font-black text-gray-900 mb-3">Start Mock Interview</p>
          <AddNewInterview trigger="button" />
        </div>
        <Link href="/dashboard/planner" className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm hover:shadow-md transition-all">
          <ClipboardList className="w-6 h-6 text-blue-600 mb-4" />
          <p className="font-black text-gray-900">View Roadmap</p>
          <p className="text-sm text-gray-500 font-medium mt-1">Weekly prep checklist</p>
        </Link>
        <Link href="/dashboard/progress" className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm hover:shadow-md transition-all">
          <BarChart3 className="w-6 h-6 text-blue-600 mb-4" />
          <p className="font-black text-gray-900">See History</p>
          <p className="text-sm text-gray-500 font-medium mt-1">Trends and weak topics</p>
        </Link>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
        <SkillRadar items={data?.skillRadar || []} />
        <RoadmapWidget initialTasks={data?.roadmapTasks || []} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <RecentSessions sessions={data?.recentSessions || []} />
        </div>
        <section className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-5">
            <div className="p-2 rounded-lg bg-blue-50 text-blue-600">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xl font-extrabold text-gray-900">Practice Loop</h3>
              <p className="text-sm text-gray-500 font-medium">Resume, interview, feedback, repeat.</p>
            </div>
          </div>
          <div className="space-y-3 text-sm font-semibold text-gray-600">
            <p className="rounded-xl bg-gray-50 border border-gray-100 p-4">Resume context feeds question generation.</p>
            <p className="rounded-xl bg-gray-50 border border-gray-100 p-4">Voice and video sessions produce feedback and behavior metrics.</p>
            <p className="rounded-xl bg-gray-50 border border-gray-100 p-4">Progress analytics turns weak answers into drills.</p>
          </div>
          <Link href="/dashboard/quick-practice">
            <Button className="w-full mt-5 rounded-xl bg-slate-900 hover:bg-slate-800 font-bold py-6">
              Start 5-Minute Drill
            </Button>
          </Link>
          <Link href="/dashboard/ats-checker">
            <Button variant="outline" className="w-full mt-3 rounded-xl font-bold py-6">
              <FileText className="w-4 h-4 mr-2" /> Run ATS Scan
            </Button>
          </Link>
        </section>
      </div>
    </div>
  );
}

export default Dashboard;

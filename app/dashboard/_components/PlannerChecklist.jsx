"use client";
import React, { useEffect, useState } from 'react';
import { CheckCircle, Circle, ListChecks } from 'lucide-react';

export default function PlannerChecklist() {
  const [tasks, setTasks] = useState([]);

  useEffect(() => {
    fetch('/api/planner/tasks')
      .then((res) => res.json())
      .then((data) => setTasks(data.tasks || []))
      .catch(() => setTasks([]));
  }, []);

  const toggleTask = async (task) => {
    const nextStatus = task.status === 'completed' ? 'pending' : 'completed';
    setTasks((items) => items.map((item) => item.id === task.id ? { ...item, status: nextStatus } : item));
    await fetch('/api/planner/tasks', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: task.id, status: nextStatus }),
    }).catch(() => {});
  };

  if (tasks.length === 0) return null;

  return (
    <div className="bg-white border border-gray-100 rounded-2xl shadow-sm p-6 mb-8">
      <div className="flex items-center gap-3 mb-5">
        <div className="p-2 rounded-lg bg-blue-50 text-blue-600">
          <ListChecks className="w-5 h-5" />
        </div>
        <div>
          <h3 className="text-xl font-extrabold text-gray-900">This Week's Prep Checklist</h3>
          <p className="text-sm text-gray-500 font-medium">Tasks generated from your latest CV plan.</p>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {tasks.slice(0, 6).map((task) => {
          const done = task.status === 'completed';
          return (
            <button
              key={task.id}
              onClick={() => toggleTask(task)}
              className={`text-left flex items-start gap-3 rounded-xl border p-4 transition-all ${done ? 'bg-green-50 border-green-100 text-green-900' : 'bg-gray-50 border-gray-100 text-gray-800 hover:border-blue-200'}`}
            >
              {done ? <CheckCircle className="w-5 h-5 text-green-600 shrink-0 mt-0.5" /> : <Circle className="w-5 h-5 text-gray-400 shrink-0 mt-0.5" />}
              <span>
                <span className="block text-xs font-bold uppercase tracking-wide text-gray-400">Week {task.week} · Day {task.day} · {task.topic}</span>
                <span className={`block text-sm font-semibold mt-1 ${done ? 'line-through opacity-70' : ''}`}>{task.task}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

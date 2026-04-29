"use client";
import React, { useState } from 'react';
import { LoaderCircle, Send, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

export default function QuickPracticePage() {
  const [topic, setTopic] = useState('Frontend interview fundamentals');
  const [questions, setQuestions] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState([]);
  const [loading, setLoading] = useState(false);

  const startDrill = async () => {
    setLoading(true);
    setFeedback([]);
    setAnswer('');
    setActiveIndex(0);
    try {
      const res = await fetch('/api/quick-practice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic }),
      });
      const data = await res.json();
      setQuestions(data.questions || []);
    } finally {
      setLoading(false);
    }
  };

  const submitAnswer = async () => {
    const question = questions[activeIndex];
    if (!question || !answer.trim()) return;
    setLoading(true);
    try {
      const res = await fetch('/api/quick-practice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'score',
          question: question.question,
          idealAnswer: question.answer,
          userAnswer: answer,
        }),
      });
      const data = await res.json();
      setFeedback((items) => [...items, { ...data, question: question.question }]);
      setAnswer('');
      setActiveIndex((index) => Math.min(index + 1, questions.length));
    } finally {
      setLoading(false);
    }
  };

  const current = questions[activeIndex];
  const complete = questions.length > 0 && activeIndex >= questions.length;

  return (
    <div className="p-6 md:p-10 max-w-4xl mx-auto min-h-screen">
      <div className="mb-8">
        <h2 className="font-extrabold text-3xl text-gray-900">Quick Drill</h2>
        <p className="text-gray-500 mt-1 font-medium">Five text-only questions for fast mobile-friendly practice.</p>
      </div>

      <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm mb-6">
        <label className="text-sm font-bold text-gray-700">Practice topic</label>
        <div className="flex flex-col sm:flex-row gap-3 mt-2">
          <Input value={topic} onChange={(e) => setTopic(e.target.value)} />
          <Button onClick={startDrill} disabled={loading} className="bg-blue-600 hover:bg-blue-700 text-white font-bold">
            {loading ? <LoaderCircle className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />}
            Start
          </Button>
        </div>
      </div>

      {current && (
        <div className="bg-white border border-gray-100 rounded-2xl p-8 shadow-sm">
          <p className="text-sm font-bold text-blue-600 mb-3">Question {activeIndex + 1} of {questions.length}</p>
          <h3 className="text-2xl font-extrabold text-gray-900 mb-6">{current.question}</h3>
          <Textarea
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            className="min-h-[160px]"
            placeholder="Type your answer..."
          />
          <Button onClick={submitAnswer} disabled={loading || !answer.trim()} className="mt-4 bg-blue-600 hover:bg-blue-700 text-white font-bold">
            {loading ? <LoaderCircle className="w-4 h-4 animate-spin mr-2" /> : <Send className="w-4 h-4 mr-2" />}
            Submit Answer
          </Button>
        </div>
      )}

      {complete && (
        <div className="bg-green-50 border border-green-100 rounded-2xl p-8 text-green-900 font-bold">
          Drill complete. Review your tips below, then start another topic when ready.
        </div>
      )}

      {feedback.length > 0 && (
        <div className="mt-8 space-y-3">
          {feedback.map((item, index) => (
            <div key={index} className="bg-white border border-gray-100 rounded-xl p-5 shadow-sm">
              <p className="font-bold text-gray-900">{item.question}</p>
              <p className="text-sm text-blue-700 font-bold mt-2">Score: {item.score}/10</p>
              <p className="text-sm text-gray-600 mt-1">{item.tip}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

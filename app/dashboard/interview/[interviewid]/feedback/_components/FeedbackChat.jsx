"use client";
import React, { useState } from 'react';
import { LoaderCircle, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function FeedbackChat({ item }) {
  const [question, setQuestion] = useState('');
  const [reply, setReply] = useState('');
  const [loading, setLoading] = useState(false);

  const ask = async () => {
    if (!question.trim()) return;
    setLoading(true);
    try {
      const res = await fetch('/api/feedback-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: item.question,
          userAnswer: item.userAnswer,
          feedback: item.feedback,
          followUp: question,
        }),
      });
      const data = await res.json();
      setReply(data.response || data.error || 'No response returned.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 border border-slate-100 bg-slate-50 rounded-xl">
      <div className="flex items-center gap-2 mb-3 text-slate-700 font-bold text-sm">
        <MessageSquare className="w-4 h-4 text-blue-600" />
        Ask about this feedback
      </div>
      <div className="flex flex-col sm:flex-row gap-2">
        <Input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && ask()}
          placeholder="Why was this weak? How can I phrase it better?"
          className="bg-white"
        />
        <Button onClick={ask} disabled={loading || !question.trim()} className="bg-blue-600 hover:bg-blue-700 text-white font-bold">
          {loading ? <LoaderCircle className="w-4 h-4 animate-spin" /> : 'Ask'}
        </Button>
      </div>
      {reply && (
        <div className="mt-3 whitespace-pre-wrap text-sm text-slate-700 bg-white border border-slate-100 rounded-lg p-3">
          {reply}
        </div>
      )}
    </div>
  );
}

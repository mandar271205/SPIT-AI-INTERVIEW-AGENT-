"use client";
import React, { useState } from 'react';
import { useMetrics } from '@/context/MetricsContext';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

export default function EndInterviewButton({ mockId }) {
  const { metrics } = useMetrics();
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleEnd = async () => {
    if (!mockId) return;
    setLoading(true);
    try {
      // Basic heuristic for eye contact score if not perfectly tracked by duration
      const eyeScore = Math.max(0, 100 - (metrics.notFacingCounter * 5));
      
      const res = await fetch(`/api/interviews/${mockId}/metrics`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
        eyeContactScore: eyeScore,
        handGestureCount: metrics.handDetectionCounter,
        badPostureCount: metrics.badPostureDetectionCounter,
        samplesJson: JSON.stringify(metrics.samples || []),
        }),
      });
      if (!res.ok) throw new Error('Failed to save metrics');
      router.push(`/dashboard/interview/${mockId}/feedback`);
    } catch (e) {
      console.error(e);
      toast.error('Failed to save session metrics, but continuing to feedback...');
      router.push(`/dashboard/interview/${mockId}/feedback`);
    }
  };

  return (
    <Button 
      onClick={handleEnd} 
      disabled={loading}
      className="px-8 py-6 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl shadow-lg shadow-red-200 transition-all hover:-translate-y-0.5"
    >
      {loading ? 'Saving...' : 'End Review'}
    </Button>
  );
}

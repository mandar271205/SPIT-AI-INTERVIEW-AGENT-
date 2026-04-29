"use client";
import React, { useEffect, useState } from 'react';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Activity, ChevronDown, Download, Eye, Hand } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import html2pdf from 'html2pdf.js';
import FeedbackChat from './_components/FeedbackChat';

function parseMetricSamples(metrics) {
  if (!metrics?.samplesJson) return [];
  try {
    const parsed = JSON.parse(metrics.samplesJson);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function aggregateSamplesByMinute(samples) {
  const buckets = new Map();

  samples.forEach((sample) => {
    const minute = Math.floor((Number(sample.timestamp) || 0) / 60);
    const bucket = buckets.get(minute) || {
      minute,
      total: 0,
      eyeGood: 0,
      postureGood: 0,
      handVisible: 0,
      emotions: {},
      confidence: 0,
    };

    bucket.total += 1;
    if (!sample.lookingAway && sample.faceVisible !== false) bucket.eyeGood += 1;
    if (!sample.badPosture) bucket.postureGood += 1;
    if (sample.handVisible) bucket.handVisible += 1;
    bucket.confidence += Number(sample.emotionConfidence) || 0;
    const emotion = sample.emotion || 'neutral';
    bucket.emotions[emotion] = (bucket.emotions[emotion] || 0) + 1;
    buckets.set(minute, bucket);
  });

  return Array.from(buckets.values()).map((bucket) => {
    const dominantEmotion = Object.entries(bucket.emotions)
      .sort((a, b) => b[1] - a[1])[0]?.[0] || 'neutral';

    return {
      minute: bucket.minute,
      eyeContact: Math.round((bucket.eyeGood / bucket.total) * 100),
      posture: Math.round((bucket.postureGood / bucket.total) * 100),
      gestures: bucket.handVisible,
      dominantEmotion,
      emotionConfidence: Math.round((bucket.confidence / bucket.total) * 100),
    };
  });
}

function ScoreGauge({ label, value, icon: Icon, tone = 'blue' }) {
  const safeValue = Math.max(0, Math.min(100, Number(value) || 0));
  const colorClass = {
    blue: 'text-blue-700 bg-blue-50 border-blue-100',
    green: 'text-green-700 bg-green-50 border-green-100',
    amber: 'text-amber-700 bg-amber-50 border-amber-100',
    red: 'text-red-700 bg-red-50 border-red-100',
  }[tone] || 'text-blue-700 bg-blue-50 border-blue-100';

  return (
    <div className={`rounded-2xl border p-5 ${colorClass}`}>
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="text-xs font-black uppercase tracking-wide opacity-70">{label}</p>
          <p className="text-4xl font-black mt-1">{safeValue}%</p>
        </div>
        <Icon className="w-7 h-7 opacity-80" />
      </div>
      <div className="h-3 rounded-full bg-white/70 overflow-hidden">
        <div className="h-full rounded-full bg-current" style={{ width: `${Math.max(4, safeValue)}%` }} />
      </div>
    </div>
  );
}

function TimelineBar({ label, value, detail, tone = 'blue' }) {
  const safeValue = Math.max(0, Math.min(100, Number(value) || 0));
  const barClass = {
    blue: 'bg-blue-600',
    green: 'bg-green-600',
    amber: 'bg-amber-500',
    red: 'bg-red-600',
  }[tone] || 'bg-blue-600';

  return (
    <div className="rounded-xl bg-gray-50 border border-gray-100 p-4">
      <div className="flex items-center justify-between gap-3 mb-2">
        <div>
          <p className="text-sm font-black text-gray-900">{label}</p>
          {detail && <p className="text-xs font-semibold text-gray-500 mt-0.5">{detail}</p>}
        </div>
        <span className="text-sm font-black text-gray-700">{safeValue}%</span>
      </div>
      <div className="h-3 rounded-full bg-white border border-gray-100 overflow-hidden">
        <div className={`h-full rounded-full ${barClass}`} style={{ width: `${Math.max(4, safeValue)}%` }} />
      </div>
    </div>
  );
}

function BodyLanguageReport({ metrics }) {
  if (!metrics) {
    return (
      <div className="border border-gray-100 rounded-2xl p-6 bg-gray-50 flex items-center justify-center text-gray-400 font-medium">
        Body language metrics not recorded.
      </div>
    );
  }

  const samples = parseMetricSamples(metrics);
  const timeline = aggregateSamplesByMinute(samples);
  const postureScore = Math.max(0, 100 - (Number(metrics.badPostureCount) || 0) * 12);
  const gestureScore = Math.max(0, 100 - Math.abs((Number(metrics.handGestureCount) || 0) - 8) * 5);

  return (
    <section className="border border-gray-100 rounded-2xl p-6 bg-white shadow-sm mb-10">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 bg-blue-50 rounded-lg text-blue-600">
          <Activity className="w-5 h-5" />
        </div>
        <div>
          <h3 className="text-xl font-extrabold text-gray-900">Body Language Report</h3>
          <p className="text-sm text-gray-500 font-medium">Eye contact, posture, expressions, and gestures across the session.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <ScoreGauge label="Eye Contact" value={metrics.eyeContactScore} icon={Eye} tone={Number(metrics.eyeContactScore) >= 70 ? 'green' : 'amber'} />
        <ScoreGauge label="Posture" value={postureScore} icon={Activity} tone={postureScore >= 70 ? 'green' : 'red'} />
        <ScoreGauge label="Gesture Balance" value={gestureScore} icon={Hand} tone={gestureScore >= 70 ? 'green' : 'amber'} />
        <div className="rounded-2xl border border-blue-100 bg-blue-50 p-5 text-blue-700">
          <p className="text-xs font-black uppercase tracking-wide opacity-70">Hand Gestures</p>
          <p className="text-4xl font-black mt-1">{metrics.handGestureCount || 0}</p>
          <p className="text-sm font-semibold mt-2">Total detected gesture moments</p>
        </div>
      </div>

      {timeline.length ? (
        <div>
          <h4 className="font-black text-gray-900 mb-3">Per-Minute Timeline</h4>
          <div className="space-y-3">
            {timeline.map((bucket) => (
              <div key={bucket.minute} className="grid grid-cols-1 lg:grid-cols-4 gap-3">
                <TimelineBar label={`Minute ${bucket.minute + 1}`} detail="Eye contact" value={bucket.eyeContact} tone={bucket.eyeContact >= 70 ? 'green' : 'amber'} />
                <TimelineBar label={`Minute ${bucket.minute + 1}`} detail="Good posture" value={bucket.posture} tone={bucket.posture >= 70 ? 'green' : 'red'} />
                <TimelineBar label={`Minute ${bucket.minute + 1}`} detail={`${bucket.gestures} gesture samples`} value={Math.min(100, bucket.gestures * 20)} tone="blue" />
                <TimelineBar label={bucket.dominantEmotion} detail="Dominant expression" value={bucket.emotionConfidence} tone="blue" />
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50 p-5 text-sm font-semibold text-gray-500">
          Detailed timeline samples were not available for this session. New interviews will include per-minute timelines.
        </div>
      )}
    </section>
  );
}

function Feedback({ params }) {
  const [feedbackData, setFeedbackData] = useState([]);
  const [sessionMetrics, setSessionMetrics] = useState(null);
  const [averageRating, setAverageRating] = useState(0);
  const [roadmapUpdated, setRoadmapUpdated] = useState(false);
  const router = useRouter();

  useEffect(() => {
    GetInterviewData();
  }, []);



  const updateRoadmap = async (data, metrics, session) => {
    try {
      const res = await fetch('/api/roadmap/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          feedbackData: data, 
          sessionId: params.interviewid,
          sessionMetrics: metrics,
          sessionInfo: session
        })
      });
      const result = await res.json();
      if (result.success && result.items && result.items.length > 0) {
        toast.success(`Roadmap updated with ${result.items.length} new improvement areas!`);
      }
      setRoadmapUpdated(true);
    } catch (e) {
      console.error(e);
    }
  };

  const GetInterviewData = async () => {
    const [answersRes, metricsRes, sessionRes] = await Promise.all([
      fetch(`/api/interviews/${params.interviewid}/answers`),
      fetch(`/api/interviews/${params.interviewid}/metrics`),
      fetch(`/api/interviews/${params.interviewid}`),
    ]);
    const answersJson = await answersRes.json();
    const metricsJson = await metricsRes.json();
    const sessionJson = await sessionRes.json();

    const result = answersJson.answers || [];
    console.log(result);
    setFeedbackData(result);
    calculateAverageRating(result);

    const sessionMet = metricsJson.metrics || null;
    if (sessionMet) {
      setSessionMetrics(sessionMet);
    }
    
    // Call update roadmap directly so we have all data
    if (result.length > 0 && !roadmapUpdated) {
      updateRoadmap(result, sessionMet, sessionJson.interview || null);
    }
  };

  const handleDownloadPdf = () => {
    const element = document.getElementById('pdf-content');
    const opt = {
      margin:       0.5,
      filename:     'AI_Interview_Report.pdf',
      image:        { type: 'jpeg', quality: 0.98 },
      html2canvas:  { scale: 2 },
      jsPDF:        { unit: 'in', format: 'letter', orientation: 'portrait' }
    };

    html2pdf().set(opt).from(element).save();
    toast.success('Downloading PDF Report...');
  };

  const calculateAverageRating = (data) => {
    if (data.length > 0) {
      const totalRating = data.reduce((sum, item) => {
        const rating = parseFloat(item.rating) || 0;
        return sum + rating;
      }, 0);
  
      const average = totalRating / data.length;
      setAverageRating(average.toFixed(1)); 
    }
  };

  return (
    <div className='p-6 md:p-10 max-w-5xl mx-auto min-h-screen'>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4 animate-in fade-in slide-in-from-top-4 duration-500">
        <div>
          <div className="inline-block px-3 py-1 mb-2 text-xs font-bold uppercase tracking-wider text-green-700 bg-green-100 rounded-full">
            Interview Completed
          </div>
          <h2 className='font-extrabold text-3xl text-gray-900 tracking-tight'>Your Interview Feedback</h2>
          <p className="text-gray-500 font-medium mt-1">Review your performance and identify areas for improvement.</p>
        </div>
        <Button onClick={handleDownloadPdf} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold px-6 py-6 rounded-xl shadow-md shadow-blue-200 transition-all hover:-translate-y-0.5">
          <Download className="w-5 h-5" /> Download PDF Report
        </Button>
      </div>

      <div id="pdf-content" className="bg-white rounded-2xl animate-in fade-in slide-in-from-bottom-8 duration-700">
        {feedbackData.length === 0 ? (
          <div className="p-10 border border-gray-100 rounded-2xl bg-gray-50 text-center">
            <h2 className='text-red-500 font-bold text-xl'>No feedback Found</h2>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
              <div className="bg-blue-50 border border-blue-100 rounded-2xl p-6 flex flex-col justify-center items-center text-center shadow-sm">
                <p className="text-sm font-bold text-blue-600 uppercase tracking-wider mb-2">Overall Rating</p>
                <div className="text-6xl font-black text-blue-700">
                  {averageRating}<span className="text-2xl text-blue-400 font-bold">/10</span>
                </div>
              </div>

              <div className="border border-gray-100 rounded-2xl p-6 bg-white shadow-sm flex flex-col justify-center">
                <p className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-2">Feedback Items</p>
                <div className="text-6xl font-black text-gray-900">
                  {feedbackData.length}
                </div>
                <p className="text-sm text-gray-500 font-semibold mt-2">Question-level answer reviews</p>
              </div>
            </div>

            <BodyLanguageReport metrics={sessionMetrics} />

            <div className="mb-6">
              <h3 className="text-xl font-bold text-gray-900 mb-2">Detailed Response Analysis</h3>
              <p className='text-sm font-medium text-gray-500'>
                Expand each question to see the correct answer, your answer, and specific feedback.
              </p>
            </div>

          {feedbackData && feedbackData.map((data, index) => (
            <div key={index} className="mb-4">
              <Collapsible className='bg-white border border-gray-100 rounded-xl shadow-sm hover:border-blue-100 transition-colors'>
                <CollapsibleTrigger className='p-5 font-bold text-gray-900 text-left w-full flex justify-between items-center gap-4 hover:bg-gray-50 rounded-xl transition-colors'>
                  <span className="flex-1">{data.question}</span> 
                  <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 shrink-0">
                    <ChevronDown className="w-5 h-5" />
                  </div>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className='flex flex-col gap-4 p-5 pt-0 border-t border-gray-50 mt-4'>
                    <div className='inline-flex items-center bg-gray-50 border border-gray-200 rounded-lg px-4 py-2 w-fit'>
                      <strong className="text-gray-700 mr-2">Rating:</strong> 
                      <span className={`font-black ${data.rating >= 7 ? 'text-green-600' : data.rating >= 5 ? 'text-amber-500' : 'text-red-600'}`}>{data.rating}/10</span>
                    </div>
                    <div className='p-4 border border-red-100 bg-red-50/50 rounded-xl'>
                      <strong className="text-red-900 block mb-1 text-sm uppercase tracking-wider">Your Answer</strong>
                      <p className="text-red-800 leading-relaxed font-medium">{data.userAnswer}</p>
                    </div>
                    <div className='p-4 border border-green-100 bg-green-50/50 rounded-xl'>
                      <strong className="text-green-900 block mb-1 text-sm uppercase tracking-wider">Ideal Answer</strong>
                      <p className="text-green-800 leading-relaxed font-medium">{data.correctAnswer}</p>
                    </div>
                    <div className='p-4 border border-blue-100 bg-blue-50/50 rounded-xl'>
                      <strong className="text-blue-900 block mb-1 text-sm uppercase tracking-wider">Actionable Feedback</strong>
                      <p className="text-blue-800 leading-relaxed font-medium">{data.feedback}</p>
                    </div>
                    <FeedbackChat item={data} />
                  </div>
                </CollapsibleContent>
              </Collapsible>
            </div>
          ))}
        </>
      )}
      </div>

      <div className="mt-10 pt-6 border-t border-gray-200 text-right">
        <Button 
          className="px-8 py-6 bg-white border-2 border-gray-200 text-gray-700 hover:bg-gray-50 font-bold rounded-xl shadow-sm transition-all" 
          onClick={() => router.replace('/dashboard')}
        >
          Return to Dashboard
        </Button>
      </div>
    </div>
  );
}

export default Feedback;

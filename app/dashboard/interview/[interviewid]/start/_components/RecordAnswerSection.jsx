"use client";
import { Button } from '@/components/ui/button';
import Image from 'next/image';
import React, { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { Mic, MicOff, Loader2, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import { chatSession } from '@/utils/llmclient';
import { useMetrics } from '@/context/MetricsContext';

// Removed react-webcam dynamic import since the external Camera handles video

function extractJsonObject(text) {
  const cleaned = String(text || '')
    .trim()
    .replace(/```json/g, '')
    .replace(/```/g, '')
    .replace(/[\u0000-\u001F]+/g, ' ');

  try {
    return JSON.parse(cleaned);
  } catch {}

  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start !== -1 && end > start) {
    try {
      return JSON.parse(cleaned.slice(start, end + 1));
    } catch {}
  }

  return null;
}

function RecordAnswerSection({ mockinterviewquestions, activequestionindex, interviewdata, onNextQuestion }) {
  const [userAnswer, setUserAnswer] = useState('');
  const [loading, setLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [sttMode, setSttMode] = useState('checking');
  const [webcamError, setWebcamError] = useState('');

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const streamRef = useRef(null);

  const { metrics } = useMetrics();
  const [startMetrics, setStartMetrics] = useState(null);

  useEffect(() => {
    fetch('/api/transcribe')
      .then((res) => res.json())
      .then((data) => setSttMode(data.available ? 'whisper' : 'manual'))
      .catch(() => setSttMode('manual'));
  }, []);

  // ─── Recording Controls ────────────────────────────────────────────────────

  const startRecording = async () => {
    try {
      setStartMetrics({ ...metrics });
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : 'audio/webm';

      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        // Stop all tracks so mic light turns off
        stream.getTracks().forEach((t) => t.stop());

        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
        const techStack = `${interviewdata?.jobRole || ''} ${interviewdata?.jobDesc || ''}`;
        await transcribeAudio(audioBlob, mimeType, techStack);
      };

      mediaRecorder.start(); // collect all audio as a single chunk at the end
      setIsRecording(true);
      toast.info('Recording started — speak clearly');
    } catch (err) {
      console.error('Microphone error:', err);
      toast.error('Could not access microphone. Please allow microphone permissions.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const toggleRecording = () => {
    if (isRecording) {
      stopRecording();
    } else {
      setUserAnswer(''); // clear previous answer before new recording
      startRecording();
    }
  };

  // ─── Whisper Transcription ─────────────────────────────────────────────────

  const transcribeAudio = async (audioBlob, mimeType, techStack = '') => {
    setIsTranscribing(true);
    toast.info('Transcribing your audio...');

    try {
      const ext = mimeType.includes('webm') ? '.webm' : '.wav';
      const file = new File([audioBlob], `recording${ext}`, { type: mimeType });
      const formData = new FormData();
      formData.append('audio', file);
      
      if (techStack) {
        formData.append('tech_stack', techStack);
      }

      const res = await fetch('/api/transcribe', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Transcription failed');
      }

      const data = await res.json();
      const transcript = data.transcript?.trim();

      if (transcript) {
        setUserAnswer((prev) => (prev ? prev + ' ' + transcript : transcript));
        toast.success('Transcription complete!');
      } else {
        toast.warning('No speech detected. Please try again or type your answer below.');
      }
    } catch (err) {
      console.error('Transcription error:', err);
      toast.error(`Transcription failed: ${err.message}`);
    } finally {
      setIsTranscribing(false);
    }
  };

  // ─── Submit Answer to DB ───────────────────────────────────────────────────

  const updateUserAnswerInDb = async () => {
    if (!interviewdata?.mockId) {
      toast.error('Interview data not available. Please try again.');
      return;
    }
    if (userAnswer.trim().length < 10) {
      toast.error('Answer is too short. Please record or type a longer answer.');
      return;
    }

    setLoading(true);

    try {
      // Calculate how many times posture/eye contact failed during THIS specific answer
      const qBadPosture = metrics.badPostureDetectionCounter - (startMetrics?.badPostureDetectionCounter || 0);
      const qNotFacing = metrics.notFacingCounter - (startMetrics?.notFacingCounter || 0);

      const feedbackPrompt = `Return ONLY valid minified JSON.

Question: ${mockinterviewquestions[activequestionindex]?.question}
Candidate Answer: ${userAnswer}
Ideal Answer: ${mockinterviewquestions[activequestionindex]?.answer}
Behavior: badPostureWarnings=${qBadPosture}, eyeContactLostWarnings=${qNotFacing}.

Schema:
{"rating":number,"feedback":"2-3 short sentences covering technical quality and body language."}`;

      const result = await chatSession.sendMessage(feedbackPrompt, {
        maxTokens: 350,
        temperature: 0.2,
        topP: 0.7,
      });
      let responseText = await result.response.text();
      const jsonResponse = extractJsonObject(responseText);
      if (!jsonResponse) {
        toast.error('AI feedback was not valid JSON. Please submit again.');
        setLoading(false);
        return;
      }

      const saveRes = await fetch(`/api/interviews/${interviewdata.mockId}/answers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: mockinterviewquestions[activequestionindex]?.question,
          correctAnswer: mockinterviewquestions[activequestionindex]?.answer,
          userAnswer,
          feedback: jsonResponse?.feedback,
          rating: jsonResponse?.rating,
        }),
      });
      if (!saveRes.ok) {
        const data = await saveRes.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to save answer');
      }

      toast.success('Answer submitted! Click Next Question to continue.');
      setUserAnswer('');
      if (onNextQuestion) {
        onNextQuestion();
      }
    } catch (err) {
      console.error('Submit error:', err);
      toast.error('Failed to submit answer: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleWebcamError = (error) => {
    console.error('Webcam error:', error);
    setWebcamError('Could not access webcam. Check permissions.');
    toast.error('Webcam unavailable — audio recording still works!');
  };

  // ─── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col items-center justify-center w-full">
      {/* Controls */}
      <div className="w-full max-w-lg flex flex-col items-center gap-4 mt-8">
        {/* Record Button */}
        <div className={`w-full text-xs font-bold rounded-xl px-3 py-2 border ${sttMode === 'whisper' ? 'bg-green-50 border-green-100 text-green-700' : sttMode === 'checking' ? 'bg-blue-50 border-blue-100 text-blue-700' : 'bg-amber-50 border-amber-100 text-amber-700'}`}>
          {sttMode === 'whisper'
            ? 'Using Whisper AI transcription'
            : sttMode === 'checking'
              ? 'Checking transcription service...'
              : 'Whisper unavailable. You can still type your answer manually.'}
        </div>

        <Button
          variant="outline"
          className={`w-full flex items-center gap-3 text-base font-semibold py-6 border-2 transition-all rounded-xl ${
            isRecording
              ? 'border-red-500 text-red-600 animate-pulse bg-red-50'
              : 'border-blue-200 text-blue-700 hover:bg-blue-50 hover:border-blue-300'
          }`}
          onClick={toggleRecording}
          disabled={isTranscribing || loading}
        >
          {isRecording ? (
            <><MicOff className="w-5 h-5" /> Stop Recording</>
          ) : isTranscribing ? (
            <><Loader2 className="w-5 h-5 animate-spin" /> Transcribing...</>
          ) : (
            <><Mic className="w-5 h-5" /> Start Recording</>
          )}
        </Button>

        {/* Live transcript / manual typing box */}
        <div className="w-full">
          <p className="text-xs text-gray-500 mb-1">
            Live Transcript — you can also edit or type your answer below:
          </p>
          <textarea
            className="w-full min-h-[120px] bg-gray-50 border border-gray-200 rounded-xl p-4 text-gray-800 text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all resize-y"
            value={userAnswer}
            onChange={(e) => setUserAnswer(e.target.value)}
            placeholder="Your transcribed answer will appear here. You can also type manually..."
            disabled={isRecording || isTranscribing}
          />
        </div>

        {/* Submit Button */}
        <Button
          className="w-full bg-blue-600 hover:bg-blue-700 text-white py-6 text-base font-bold flex items-center justify-center gap-2 rounded-xl shadow-lg shadow-blue-200 transition-all hover:-translate-y-0.5"
          disabled={loading || isRecording || isTranscribing || userAnswer.trim().length < 10}
          onClick={updateUserAnswerInDb}
        >
          {loading ? (
            <><Loader2 className="w-5 h-5 animate-spin" /> Generating Feedback...</>
          ) : (
            <><CheckCircle className="w-5 h-5" /> Submit Answer</>
          )}
        </Button>

        <p className="text-xs text-gray-400 text-center">
          💡 Tip: If the microphone doesn&apos;t work, just type your answer in the box above.
        </p>
      </div>
    </div>
  );
}

export default RecordAnswerSection;

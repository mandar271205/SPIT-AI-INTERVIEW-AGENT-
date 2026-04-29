"use client";
import React from 'react';
import { AlertTriangle } from 'lucide-react';
import Camera from './Camera';

export default class CameraBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error('Camera analysis failed:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[420px] bg-slate-950 text-slate-200 flex flex-col items-center justify-center p-8 text-center">
          <AlertTriangle className="w-10 h-10 text-amber-400 mb-4" />
          <h2 className="text-lg font-bold">Camera analysis unavailable</h2>
          <p className="text-sm text-slate-400 mt-2 max-w-md">
            You can continue the interview with audio and typed answers. Body-language metrics will be skipped for this session.
          </p>
        </div>
      );
    }

    return <Camera />;
  }
}

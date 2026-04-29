"use client";

import React, { createContext, useCallback, useContext, useState, ReactNode } from "react";

interface Metrics {
  handDetectionCounter: number;
  handDetectionDuration: number;
  notFacingCounter: number;
  notFacingDuration: number;
  badPostureDetectionCounter: number;
  badPostureDuration: number;
  samples: MetricSample[];
}

interface MetricsContextType {
  metrics: Metrics;
  updateMetrics: (updates: Partial<Metrics>) => void;
  addSample: (sample: MetricSample) => void;
}

export interface MetricSample {
  timestamp: number;
  handVisible: boolean;
  lookingAway: boolean;
  badPosture: boolean;
  faceVisible: boolean;
  emotion: string;
  emotionConfidence: number;
  allEmotionScores: Record<string, number>;
}

const defaultMetrics: Metrics = {
  handDetectionCounter: 0,
  handDetectionDuration: 0,
  notFacingCounter: 0,
  notFacingDuration: 0,
  badPostureDetectionCounter: 0,
  badPostureDuration: 0,
  samples: [],
};

const MetricsContext = createContext<MetricsContextType>({
  metrics: defaultMetrics,
  updateMetrics: () => {},
  addSample: () => {},
});

export const MetricsProvider = ({ children }: { children: ReactNode }) => {
  const [metrics, setMetrics] = useState<Metrics>(defaultMetrics);

  const updateMetrics = useCallback((updates: Partial<Metrics>) => {
    setMetrics((prev) => ({ ...prev, ...updates }));
  }, []);

  const addSample = useCallback((sample: MetricSample) => {
    setMetrics((prev) => ({
      ...prev,
      samples: [...prev.samples.slice(-720), sample],
    }));
  }, []);

  return (
    <MetricsContext.Provider value={{ metrics, updateMetrics, addSample }}>
      {children}
    </MetricsContext.Provider>
  );
};

export const useMetrics = () => useContext(MetricsContext);

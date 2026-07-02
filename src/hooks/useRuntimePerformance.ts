import { useEffect, useState } from 'react';

type ConnectionWithHints = {
  addEventListener?: (type: 'change', listener: () => void) => void;
  removeEventListener?: (type: 'change', listener: () => void) => void;
  downlink?: number;
  effectiveType?: string;
  saveData?: boolean;
};

declare global {
  interface Navigator {
    connection?: ConnectionWithHints;
    mozConnection?: ConnectionWithHints;
    webkitConnection?: ConnectionWithHints;
    deviceMemory?: number;
  }
}

export interface RuntimePerformanceProfile {
  reducedMotion: boolean;
  saveData: boolean;
  slowNetwork: boolean;
  lowMemory: boolean;
  lowCpu: boolean;
  prefersLiteMode: boolean;
}

const getConnection = (): ConnectionWithHints | undefined =>
  navigator.connection || navigator.mozConnection || navigator.webkitConnection;

const readRuntimePerformanceProfile = (): RuntimePerformanceProfile => {
  if (typeof window === 'undefined') {
    return {
      reducedMotion: false,
      saveData: false,
      slowNetwork: false,
      lowMemory: false,
      lowCpu: false,
      prefersLiteMode: false,
    };
  }

  const connection = getConnection();
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saveData = Boolean(connection?.saveData);
  const effectiveType = connection?.effectiveType ?? '';
  const slowNetwork =
    saveData ||
    ['slow-2g', '2g', '3g'].includes(effectiveType) ||
    (typeof connection?.downlink === 'number' && connection.downlink <= 1.5);
  const lowMemory = typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 4;
  const lowCpu = typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4;
  const prefersLiteMode = reducedMotion || saveData || slowNetwork || lowMemory || lowCpu;

  return {
    reducedMotion,
    saveData,
    slowNetwork,
    lowMemory,
    lowCpu,
    prefersLiteMode,
  };
};

export const getRuntimePerformanceProfile = (): RuntimePerformanceProfile =>
  readRuntimePerformanceProfile();

export function useRuntimePerformance() {
  const [profile, setProfile] = useState<RuntimePerformanceProfile>(() =>
    readRuntimePerformanceProfile(),
  );

  useEffect(() => {
    const updateProfile = () => {
      setProfile(readRuntimePerformanceProfile());
    };

    const connection = getConnection();
    const reducedMotionMedia = window.matchMedia('(prefers-reduced-motion: reduce)');

    window.addEventListener('online', updateProfile);
    window.addEventListener('offline', updateProfile);
    reducedMotionMedia.addEventListener('change', updateProfile);
    connection?.addEventListener?.('change', updateProfile);

    return () => {
      window.removeEventListener('online', updateProfile);
      window.removeEventListener('offline', updateProfile);
      reducedMotionMedia.removeEventListener('change', updateProfile);
      connection?.removeEventListener?.('change', updateProfile);
    };
  }, []);

  return profile;
}

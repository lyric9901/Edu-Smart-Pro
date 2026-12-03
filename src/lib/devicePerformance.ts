"use client";

import { useEffect, useState } from "react";

export interface DevicePerformanceProfile {
  isLowEnd: boolean;
  prefersReducedMotion: boolean;
  shouldReduceEffects: boolean;
  ready: boolean;
}

export function detectLowEndDevice(): {
  isLowEnd: boolean;
  prefersReducedMotion: boolean;
} {
  if (typeof window === "undefined") {
    return { isLowEnd: false, prefersReducedMotion: false };
  }

  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: {
      saveData?: boolean;
      effectiveType?: string;
    };
  };

  const lowCores =
    typeof nav.hardwareConcurrency === "number" && nav.hardwareConcurrency <= 4;
  const lowMemory =
    typeof nav.deviceMemory === "number" && nav.deviceMemory <= 4;
  const saveData = Boolean(nav.connection?.saveData);
  const slowNet =
    nav.connection?.effectiveType === "slow-2g" ||
    nav.connection?.effectiveType === "2g" ||
    nav.connection?.effectiveType === "3g";

  return {
    isLowEnd: lowCores || lowMemory || saveData || slowNet,
    prefersReducedMotion,
  };
}

/**
 * Hydration-safe hook that detects low-end hardware, constrained connections,
 * and prefers-reduced-motion so decorative animations and WebGL stay disabled on weak devices.
 */
export function useDevicePerformance(): DevicePerformanceProfile {
  const [profile, setProfile] = useState<DevicePerformanceProfile>({
    isLowEnd: false,
    prefersReducedMotion: false,
    shouldReduceEffects: false,
    ready: false,
  });

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    const update = () => {
      const { isLowEnd, prefersReducedMotion } = detectLowEndDevice();
      setProfile({
        isLowEnd,
        prefersReducedMotion,
        shouldReduceEffects: isLowEnd || prefersReducedMotion,
        ready: true,
      });
    };

    const timer = window.setTimeout(update, 0);
    mediaQuery.addEventListener("change", update);
    return () => {
      window.clearTimeout(timer);
      mediaQuery.removeEventListener("change", update);
    };
  }, []);

  return profile;
}

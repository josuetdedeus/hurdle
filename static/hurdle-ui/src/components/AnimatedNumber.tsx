import React, { useEffect, useRef, useState } from 'react';

interface AnimatedNumberProps {
  value: number;
  format: (n: number) => string;
  durationMs?: number;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Snapshot-consistent numeric readout.
 * Always renders the exact active snapshot value on frame 0 so sibling metrics,
 * verdict copy, and gate pills never disagree mid-transition, while pulsing
 * subtly when the underlying snapshot value changes (respecting reduced motion).
 */
export const AnimatedNumber: React.FC<AnimatedNumberProps> = ({
  value,
  format,
  durationMs = 240,
  className,
  style,
}) => {
  const prevRef = useRef(value);
  const [pulsing, setPulsing] = useState(false);

  useEffect(() => {
    const prev = prevRef.current;
    prevRef.current = value;
    if (!Number.isFinite(value) || !Number.isFinite(prev) || Math.abs(value - prev) < 1e-6) {
      return;
    }

    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      return;
    }

    setPulsing(true);
    const timer = window.setTimeout(() => setPulsing(false), Math.max(160, durationMs));
    return () => window.clearTimeout(timer);
  }, [value, durationMs]);

  const combinedClass = [className, pulsing ? 'h-num-pulse' : '']
    .filter(Boolean)
    .join(' ');

  return (
    <span className={combinedClass || undefined} style={style}>
      {format(value)}
    </span>
  );
};

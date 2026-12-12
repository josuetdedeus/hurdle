import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  DOWNSIDE_CASE_TOOLTIP,
  formatSignedPct,
  formatSuccessChance,
  formatValuationMetric,
} from '../format';
import type { SimulationResult, ValuationModelType } from '../types';

interface OutcomeCurveChartProps {
  result: SimulationResult;
  targetUpsidePct: number;
  offerPrice: number;
  modelType: ValuationModelType;
  currencySymbol?: string;
  compact?: boolean;
}

interface CurveSample {
  xPct: number;
  density: number;
  meetsHurdle: boolean;
  inCvarTail: boolean;
  minUpsidePct: number;
  maxUpsidePct: number;
  count: number;
}

function smoothLinePath(pts: Array<{ x: number; y: number }>): string {
  if (pts.length < 2) return '';
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

function smoothAreaPath(pts: Array<{ x: number; y: number }>, baseY: number): string {
  if (pts.length < 2) return '';
  const line = smoothLinePath(pts);
  return `M ${pts[0].x.toFixed(1)} ${baseY.toFixed(1)} L ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)} ${line.replace(/^M [^ ]+ [^ ]+/, '')} L ${pts[pts.length - 1].x.toFixed(1)} ${baseY.toFixed(1)} Z`;
}

/**
 * Hero outcome curve built on pure SVG in the Signal + ADS design standard.
 * - Consistent total deal value units ($B/$M) for ma_acquirer matching Price Paid and NPV
 * - Guaranteed non-overlapping top and bottom axis labels across all distributions
 */
export const OutcomeCurveChart: React.FC<OutcomeCurveChartProps> = ({
  result,
  targetUpsidePct,
  offerPrice,
  modelType,
  currencySymbol = '$',
  compact = false,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 720;
  const height = compact ? 196 : 248;
  const padL = 20;
  const padR = 20;
  const padT = 46;
  const padB = 38;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const baseY = padT + plotH;

  const targetData = useMemo(() => {
    const bins = result.histogram;
    if (bins.length === 0) {
      return {
        minX: -40,
        maxX: 60,
        samples: [] as CurveSample[],
        normalized: [] as number[],
      };
    }

    let d = bins.map((b) => b.density);
    for (let pass = 0; pass < 2; pass++) {
      d = d.map((v, i) => {
        const prev = i > 0 ? d[i - 1] : 0;
        const next = i < d.length - 1 ? d[i + 1] : 0;
        return prev * 0.25 + v * 0.5 + next * 0.25;
      });
    }
    const peak = Math.max(...d, 1e-6);
    const normalized = d.map((v, i) => {
      if (i === 0 || i === d.length - 1) return 0;
      return v / peak;
    });

    const samples: CurveSample[] = bins.map((b) => ({
      xPct: b.midUpsidePct,
      density: b.density,
      meetsHurdle: b.meetsHurdle,
      inCvarTail: b.inCvarTail,
      minUpsidePct: b.minUpsidePct,
      maxUpsidePct: b.maxUpsidePct,
      count: b.count,
    }));

    return {
      minX: bins[0].minUpsidePct,
      maxX: bins[bins.length - 1].maxUpsidePct,
      samples,
      normalized,
    };
  }, [result.histogram]);

  const [animNorm, setAnimNorm] = useState<number[]>(targetData.normalized);
  const prevNormRef = useRef<number[]>(targetData.normalized);

  useEffect(() => {
    const from = prevNormRef.current;
    const to = targetData.normalized;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduced || from.length !== to.length || to.length === 0) {
      prevNormRef.current = to;
      setAnimNorm(to);
      return;
    }

    const start = performance.now();
    const duration = 260;
    let raf = 0;

    const frame = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = to.map((tv, i) => from[i] + (tv - from[i]) * eased);
      setAnimNorm(next);
      if (t < 1) {
        raf = requestAnimationFrame(frame);
      } else {
        prevNormRef.current = to;
      }
    };

    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      prevNormRef.current = to;
    };
  }, [targetData.normalized]);

  const { minX, maxX, samples } = targetData;

  const xOf = (val: number): number => {
    const span = Math.max(1e-6, maxX - minX);
    const clamped = Math.max(minX, Math.min(maxX, val));
    return padL + ((clamped - minX) / span) * plotW;
  };

  const yOf = (norm: number): number => baseY - Math.max(0, Math.min(1, norm)) * (plotH - 8);

  const points = useMemo(
    () =>
      samples.map((s, i) => ({
        x: xOf(s.xPct),
        y: yOf(animNorm[i] ?? 0),
        sample: s,
      })),
    [samples, animNorm, minX, maxX],
  );

  const cvarPoints = useMemo(() => {
    const idx = points.findIndex((p) => !p.sample.inCvarTail);
    return idx <= 0 ? [] : points.slice(0, Math.min(points.length, idx + 1));
  }, [points]);

  const hurdlePoints = useMemo(() => {
    const idx = points.findIndex((p) => p.sample.meetsHurdle);
    return idx < 0 ? [] : points.slice(Math.max(0, idx - 1));
  }, [points]);

  const isZeroHurdle = Math.abs(targetUpsidePct) < 1e-6;
  const offerX = xOf(0);
  const hurdleX = xOf(targetUpsidePct);
  const cvarX = xOf(result.cvar5UpsidePct);

  // Guaranteed non-overlapping top labels: stagger vertically if horizontally close
  const cvarLabelX = Math.max(padL + 84, Math.min(width - padR - 84, cvarX));
  const offerLabelX = Math.max(padL + 84, Math.min(width - padR - 84, offerX));
  const topLabelsClose = Math.abs(offerLabelX - cvarLabelX) < 180;
  const cvarLabelY = topLabelsClose ? padT - 26 : padT - 12;
  const offerLabelY = topLabelsClose ? padT - 10 : padT - 12;

  // Bottom axis: only draw middle hurdle tick if clearly separated from both edge ticks
  const hurdleLabelX = Math.max(padL + 72, Math.min(width - padR - 72, hurdleX));
  const showBottomHurdleTick =
    hurdleX > padL + 76 && hurdleX < width - padR - 76;

  const hovered = hoverIdx !== null ? points[hoverIdx] : null;
  const stepW = samples.length > 0 ? plotW / samples.length : plotW;

  const successPct = formatSuccessChance(result);
  const offerFormatted = formatValuationMetric(offerPrice, modelType, currencySymbol);
  const rangeLow = formatValuationMetric(result.p10Price, modelType, currencySymbol);
  const rangeHigh = formatValuationMetric(result.p90Price, modelType, currencySymbol);
  const isAcquirer = modelType === 'ma_acquirer';

  const headerTitle = isAcquirer && isZeroHurdle
    ? `${successPct} of scenarios clear the hurdle (NPV > 0)`
    : `${successPct} of scenarios clear the +${targetUpsidePct}% hurdle`;

  return (
    <div className="h-card" style={{ marginBottom: compact ? 16 : 24 }}>
      <div
        className="h-card-header"
        style={{ padding: compact ? '12px 16px' : '16px 24px', borderBottom: '1px solid var(--border)' }}
      >
        <div className="h-h3" style={{ fontSize: compact ? 14 : 16 }}>
          {headerTitle}
        </div>
        <div className="mono h-caption" style={{ color: 'var(--text-subtle)' }}>
          {hovered ? (
            <>
              {formatSignedPct(hovered.sample.minUpsidePct, 0)} to{' '}
              {formatSignedPct(hovered.sample.maxUpsidePct, 0)} vs{' '}
              {isAcquirer ? 'price paid' : 'offer'} · {(hovered.sample.density * 100).toFixed(1)}% share
            </>
          ) : (
            <>
              {isAcquirer ? 'Value' : 'Range'} {rangeLow} to {rangeHigh}
            </>
          )}
        </div>
      </div>

      <div style={{ padding: compact ? '12px 16px 16px' : '16px 24px 20px' }}>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}
          onMouseLeave={() => setHoverIdx(null)}
          role="img"
          aria-label={`Outcome distribution curve showing ${headerTitle}`}
        >
          {/* Subtle neutral base area */}
          {points.length >= 2 && (
            <path d={smoothAreaPath(points, baseY)} fill="var(--chart-neutral)" opacity={0.08} />
          )}

          {/* Cleared area above hurdle (only green fill in chart, low opacity) */}
          {hurdlePoints.length >= 2 && (
            <path
              d={smoothAreaPath(hurdlePoints, baseY)}
              fill="var(--chart-cleared)"
              opacity={0.16}
            />
          )}

          {/* Downside case tail area (light neutral grey fill, not red) */}
          {cvarPoints.length >= 2 && (
            <path d={smoothAreaPath(cvarPoints, baseY)} fill="var(--chart-tail)" />
          )}

          {/* Smooth outer curve */}
          {points.length >= 2 && (
            <path
              d={smoothLinePath(points)}
              fill="none"
              stroke="var(--chart-curve)"
              strokeWidth={1.75}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Baseline */}
          <line
            x1={padL}
            y1={baseY}
            x2={width - padR}
            y2={baseY}
            stroke="var(--border-strong)"
            strokeWidth={1}
          />

          {/* Price paid / Offer (0% line): skip dashed line when hurdle sits at 0% to avoid duplicate lines */}
          {0 >= minX && 0 <= maxX && (
            <>
              {!isZeroHurdle && (
                <line
                  x1={offerX}
                  y1={padT + 4}
                  x2={offerX}
                  y2={baseY}
                  stroke="var(--chart-offer)"
                  strokeWidth={1}
                  strokeDasharray="3 3"
                />
              )}
              <text
                x={offerLabelX}
                y={offerLabelY}
                textAnchor="middle"
                fontSize={12}
                fontWeight={500}
                fill="var(--text-subtle)"
                className="mono"
              >
                {isAcquirer ? `Price paid ${offerFormatted}` : `Offer ${offerFormatted}`}
              </text>
            </>
          )}

          {/* Downside case line (thin neutral dashed line, neutral text, tooltip) */}
          <g>
            <title>{DOWNSIDE_CASE_TOOLTIP}</title>
            <line
              x1={cvarX}
              y1={padT + 4}
              x2={cvarX}
              y2={baseY}
              stroke="var(--text-subtlest)"
              strokeWidth={1.25}
              strokeDasharray="3 3"
            />
            <text
              x={cvarLabelX}
              y={cvarLabelY}
              textAnchor="middle"
              fontSize={12}
              fontWeight={500}
              fill="var(--text-subtle)"
              className="mono"
              style={{ cursor: 'help' }}
            >
              Downside case {formatSignedPct(result.cvar5UpsidePct, 1)}
            </text>
          </g>

          {/* Hurdle threshold line (only green line in chart) */}
          <line
            x1={hurdleX}
            y1={padT + 4}
            x2={hurdleX}
            y2={baseY}
            stroke="var(--chart-cleared)"
            strokeWidth={1.75}
          />
          {showBottomHurdleTick && (
            <text
              x={hurdleLabelX}
              y={baseY + 24}
              textAnchor="middle"
              fontSize={12}
              fontWeight={500}
              fill="var(--text-subtle)"
              className="mono"
            >
              {isAcquirer && isZeroHurdle ? 'NPV = $0' : `+${targetUpsidePct}% hurdle`}
            </text>
          )}

          {/* Clean edge range labels */}
          <text x={padL} y={baseY + 24} fontSize={12} fill="var(--text-subtlest)" className="mono">
            {formatSignedPct(minX, 0)}
          </text>
          <text
            x={width - padR}
            y={baseY + 24}
            textAnchor="end"
            fontSize={12}
            fill="var(--text-subtlest)"
            className="mono"
          >
            {formatSignedPct(maxX, 0)}
          </text>

          {/* Hover indicator */}
          {hovered && (
            <>
              <line
                x1={hovered.x}
                y1={padT + 4}
                x2={hovered.x}
                y2={baseY}
                stroke="var(--text)"
                strokeWidth={1}
                opacity={0.3}
              />
              <circle
                cx={hovered.x}
                cy={hovered.y}
                r={4}
                fill="var(--chart-cleared)"
                stroke="var(--surface)"
                strokeWidth={1.5}
              />
            </>
          )}

          {/* Hover hit columns */}
          {points.map((_, idx) => (
            <rect
              key={idx}
              x={padL + idx * stepW}
              y={padT}
              width={stepW}
              height={plotH}
              fill="transparent"
              style={{ cursor: 'crosshair' }}
              onMouseEnter={() => setHoverIdx(idx)}
            />
          ))}
        </svg>
      </div>
    </div>
  );
};

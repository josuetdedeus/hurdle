import React, { useMemo, useState } from 'react';
import { formatPct, formatSignedPct, formatValuationMetric } from '../format';
import type { SimulationResult, ValuationModelType } from '../types';

interface OutcomeCurveChartProps {
  result: SimulationResult;
  targetUpsidePct: number;
  offerPrice: number;
  modelType: ValuationModelType;
  compact?: boolean;
}

/**
 * Hero outcome curve built on pure SVG and Atlassian Design System tokens.
 * Displays a smooth density curve shaded green above the committee hurdle
 * and red in the worst-5% tail, with one unmistakable headline label.
 */
export const OutcomeCurveChart: React.FC<OutcomeCurveChartProps> = ({
  result,
  targetUpsidePct,
  offerPrice,
  modelType,
  compact = false,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 680;
  const height = compact ? 168 : 210;
  const padL = 16;
  const padR = 16;
  const padT = 30;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const baseY = padT + plotH;

  const { minX, maxX, smoothed, maxD } = useMemo(() => {
    const bins = result.histogram;
    if (bins.length === 0) {
      return { minX: -40, maxX: 60, smoothed: [] as number[], maxD: 0.1 };
    }
    // Gentle 3-point kernel smooth so the distribution reads as a clean curve
    const sm = bins.map((b, i) => {
      const prev = bins[Math.max(0, i - 1)].density;
      const next = bins[Math.min(bins.length - 1, i + 1)].density;
      return prev * 0.25 + b.density * 0.5 + next * 0.25;
    });
    const peak = Math.max(...sm, 0.001);
    return {
      minX: bins[0].minUpsidePct,
      maxX: bins[bins.length - 1].maxUpsidePct,
      smoothed: sm,
      maxD: peak,
    };
  }, [result.histogram]);

  const xOf = (val: number): number => {
    const span = Math.max(1e-6, maxX - minX);
    const clamped = Math.max(minX, Math.min(maxX, val));
    return padL + ((clamped - minX) / span) * plotW;
  };

  const yOf = (d: number): number => baseY - (d / maxD) * (plotH - 6);

  const bins = result.histogram;
  const points = useMemo(
    () =>
      bins.map((b, i) => ({
        x: xOf(b.midUpsidePct),
        y: yOf(smoothed[i] ?? b.density),
        bin: b,
      })),
    [bins, smoothed, minX, maxX, maxD],
  );

  const buildAreaPath = (subset: typeof points): string => {
    if (subset.length < 2) return '';
    const start = `M ${subset[0].x.toFixed(1)} ${baseY.toFixed(1)} L ${subset[0].x.toFixed(1)} ${subset[0].y.toFixed(1)}`;
    const mids = subset
      .slice(1)
      .map((p) => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
    const end = `L ${subset[subset.length - 1].x.toFixed(1)} ${baseY.toFixed(1)} Z`;
    return `${start} ${mids} ${end}`;
  };

  const fullStrokePath = useMemo(() => {
    if (points.length < 2) return '';
    return points
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
  }, [points]);

  const cvarPoints = useMemo(() => {
    const idx = points.findIndex((p) => !p.bin.inCvarTail);
    return idx <= 0 ? [] : points.slice(0, Math.min(points.length, idx + 1));
  }, [points]);

  const hurdlePoints = useMemo(() => {
    const idx = points.findIndex((p) => p.bin.meetsHurdle);
    return idx < 0 ? [] : points.slice(Math.max(0, idx - 1));
  }, [points]);

  const hurdleX = xOf(targetUpsidePct);
  const p50X = xOf(result.p50UpsidePct);
  const cvarX = xOf(result.cvar5UpsidePct);
  const hovered = hoverIdx !== null ? points[hoverIdx] : null;
  const stepW = bins.length > 0 ? plotW / bins.length : plotW;

  return (
    <div className="ads-card" style={{ marginBottom: 16 }}>
      <div className="ads-card-header" style={{ padding: compact ? '10px 14px' : '12px 16px' }}>
        <div>
          <div style={{ fontWeight: 600, fontSize: compact ? 13 : 14, color: 'var(--text)' }}>
            {formatPct(result.pHurdleMet, 0)} of outcomes clear the +{targetUpsidePct}% offer margin
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-subtle)' }}>
            {result.trials.toLocaleString()} correlated scenarios vs offer price of{' '}
            {formatValuationMetric(offerPrice, modelType)}
          </div>
        </div>

        <div className="mono" style={{ fontSize: 12, color: 'var(--text-subtle)', textAlign: 'right' }}>
          <div>
            Median {formatValuationMetric(result.p50Price, modelType)} (
            {formatSignedPct(result.p50UpsidePct, 1)})
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-subtlest)' }}>
            Range {formatValuationMetric(result.p10Price, modelType)} to{' '}
            {formatValuationMetric(result.p90Price, modelType)}
          </div>
        </div>
      </div>

      <div className="ads-card-body" style={{ padding: compact ? '10px 14px 12px' : '12px 16px 14px' }}>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}
          onMouseLeave={() => setHoverIdx(null)}
        >
          {/* Base curve fill (neutral) */}
          <path
            d={buildAreaPath(points)}
            fill="var(--chart-neutral)"
            opacity={0.16}
            style={{ transition: 'all 220ms ease' }}
          />

          {/* Shaded Green: Clears Hurdle */}
          {hurdlePoints.length >= 2 && (
            <path
              d={buildAreaPath(hurdlePoints)}
              fill="var(--chart-success)"
              opacity={0.28}
              style={{ transition: 'all 220ms ease' }}
            />
          )}

          {/* Shaded Red: Worst 5% Tail (CVaR) */}
          {cvarPoints.length >= 2 && (
            <path
              d={buildAreaPath(cvarPoints)}
              fill="var(--chart-danger)"
              opacity={0.34}
              style={{ transition: 'all 220ms ease' }}
            />
          )}

          {/* Smooth Outer Curve */}
          <path
            d={fullStrokePath}
            fill="none"
            stroke="var(--text-subtle)"
            strokeWidth={1.75}
            strokeLinejoin="round"
            style={{ transition: 'all 220ms ease' }}
          />

          {/* Horizontal baseline */}
          <line
            x1={padL}
            y1={baseY}
            x2={width - padR}
            y2={baseY}
            stroke="var(--border-bold)"
            strokeWidth={1}
          />

          {/* Worst-5% CVaR reference line */}
          <line
            x1={cvarX}
            y1={padT}
            x2={cvarX}
            y2={baseY}
            stroke="var(--chart-danger)"
            strokeWidth={1.4}
            strokeDasharray="4 3"
          />
          <text
            x={Math.max(padL + 58, cvarX)}
            y={padT - 8}
            textAnchor="middle"
            fontSize={11}
            fontWeight={600}
            fill="var(--danger-fg)"
            className="mono"
          >
            Worst 5%: {formatSignedPct(result.cvar5UpsidePct, 1)}
          </text>

          {/* Hurdle reference line */}
          <line
            x1={hurdleX}
            y1={padT + 6}
            x2={hurdleX}
            y2={baseY}
            stroke="var(--chart-success)"
            strokeWidth={1.75}
          />
          <text
            x={Math.min(width - padR - 58, Math.max(padL + 58, hurdleX))}
            y={height - 4}
            textAnchor="middle"
            fontSize={11}
            fontWeight={600}
            fill="var(--success-fg)"
            className="mono"
          >
            +{targetUpsidePct}% hurdle
          </text>

          {/* Median P50 line */}
          <line
            x1={p50X}
            y1={padT}
            x2={p50X}
            y2={baseY}
            stroke="var(--chart-brand)"
            strokeWidth={1.5}
          />
          <text
            x={Math.min(width - padR - 54, Math.max(cvarX + 115, p50X))}
            y={padT - 8}
            textAnchor="middle"
            fontSize={11}
            fontWeight={600}
            fill="var(--brand-text)"
            className="mono"
          >
            Median {formatSignedPct(result.p50UpsidePct, 1)}
          </text>

          {/* Axis labels in plain words */}
          <text x={padL} y={baseY + 14} fontSize={10.5} fill="var(--text-subtlest)" className="mono">
            {formatSignedPct(minX, 0)}
          </text>
          <text
            x={width - padR}
            y={baseY + 14}
            textAnchor="end"
            fontSize={10.5}
            fill="var(--text-subtlest)"
            className="mono"
          >
            {formatSignedPct(maxX, 0)}
          </text>

          {/* Hover vertical marker */}
          {hovered && (
            <>
              <line
                x1={hovered.x}
                y1={padT}
                x2={hovered.x}
                y2={baseY}
                stroke="var(--text)"
                strokeWidth={1}
                opacity={0.35}
              />
              <circle
                cx={hovered.x}
                cy={hovered.y}
                r={3.5}
                fill="var(--brand)"
                stroke="var(--surface)"
                strokeWidth={1.5}
              />
            </>
          )}

          {/* Invisible hover columns */}
          {points.map((pt, idx) => (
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

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 8,
            marginTop: 8,
            fontSize: 11.5,
            color: 'var(--text-subtlest)',
          }}
        >
          {hovered ? (
            <span className="mono" style={{ color: 'var(--text)' }}>
              Value above offer: {formatSignedPct(hovered.bin.minUpsidePct, 1)} to{' '}
              {formatSignedPct(hovered.bin.maxUpsidePct, 1)} · {hovered.bin.count} scenarios (
              {(hovered.bin.density * 100).toFixed(1)}%)
            </span>
          ) : (
            <span>Axis: Value above offer price (green clears hurdle, red marks worst 5% tail)</span>
          )}
          <span className="mono">Seed {result.seed} · Student-t (df={result.degreesOfFreedom})</span>
        </div>
      </div>
    </div>
  );
};

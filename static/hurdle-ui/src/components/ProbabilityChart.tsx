import React, { useMemo, useState } from 'react';
import { formatSignedPct, formatValuationMetric } from '../format';
import type { SimulationResult, ValuationModelType } from '../types';

interface ProbabilityChartProps {
  result: SimulationResult;
  targetUpsidePct: number;
  modelType: ValuationModelType;
  compact?: boolean;
}

export const ProbabilityChart: React.FC<ProbabilityChartProps> = ({
  result,
  targetUpsidePct,
  modelType,
  compact = false,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 460;
  const height = compact ? 156 : 196;
  const padLeft = 10;
  const padRight = 10;
  const padTop = 26;
  const padBottom = 26;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const { minX, maxX, maxDensity } = useMemo(() => {
    const bins = result.histogram;
    if (bins.length === 0) {
      return { minX: -50, maxX: 50, maxDensity: 0.1 };
    }
    const min = bins[0].minUpsidePct;
    const max = bins[bins.length - 1].maxUpsidePct;
    const peak = Math.max(...bins.map((b) => b.density), 0.001);
    return { minX: min, maxX: max, maxDensity: peak };
  }, [result.histogram]);

  const xScale = (val: number): number => {
    const span = Math.max(1e-6, maxX - minX);
    const clamped = Math.max(minX, Math.min(maxX, val));
    return padLeft + ((clamped - minX) / span) * plotW;
  };

  const bins = result.histogram;
  const barStep = bins.length > 0 ? plotW / bins.length : plotW;
  const barW = Math.max(2, barStep - 1.5);

  const hurdleX = xScale(targetUpsidePct);
  const p50X = xScale(result.p50UpsidePct);
  const cvarX = xScale(result.cvar5UpsidePct);

  const hoveredBin = hoverIdx !== null ? bins[hoverIdx] : null;

  return (
    <div className="card">
      <div className="card-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span className="card-title">Return Distribution ({result.trials.toLocaleString()} Trials)</span>
          <span
            className="tooltip-badge"
            title="Correlated Multivariate Student-t (fat-tailed) Monte Carlo simulation. Red bars mark the worst 5% CVaR tail; green bars beat the IC hurdle."
          >
            ?
          </span>
        </div>
        <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
          df={result.degreesOfFreedom} | {result.durationMs.toFixed(1)}ms
        </span>
      </div>

      <div className="card-body" style={{ padding: compact ? '10px 12px' : '12px 14px' }}>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}
          onMouseLeave={() => setHoverIdx(null)}
        >
          {/* Baseline */}
          <line
            x1={padLeft}
            y1={padTop + plotH}
            x2={width - padRight}
            y2={padTop + plotH}
            stroke="var(--border-strong)"
            strokeWidth={1}
          />

          {/* 50 Histogram Bars */}
          {bins.map((bin, idx) => {
            const barH = Math.max(1.5, (bin.density / maxDensity) * plotH);
            const x = padLeft + idx * barStep;
            const y = padTop + plotH - barH;
            const fill = bin.inCvarTail
              ? 'var(--bar-cvar)'
              : bin.meetsHurdle
                ? 'var(--bar-cleared)'
                : 'var(--bar-neutral)';
            const isHovered = hoverIdx === idx;
            return (
              <rect
                key={idx}
                x={x}
                y={y}
                width={barW}
                height={barH}
                rx={1.5}
                fill={fill}
                opacity={isHovered ? 1 : bin.inCvarTail || bin.meetsHurdle ? 0.84 : 0.48}
                style={{ transition: 'height 140ms ease, y 140ms ease, opacity 100ms ease', cursor: 'crosshair' }}
                onMouseEnter={() => setHoverIdx(idx)}
              />
            );
          })}

          {/* CVaR 5% Marker */}
          <line
            x1={cvarX}
            y1={padTop - 2}
            x2={cvarX}
            y2={padTop + plotH}
            stroke="var(--bar-cvar)"
            strokeWidth={1.4}
            strokeDasharray="3 3"
          />
          <text
            x={Math.max(padLeft + 34, cvarX)}
            y={padTop - 8}
            textAnchor="middle"
            fontSize={9.5}
            fontWeight={700}
            fill="var(--blocked-fg)"
            className="mono"
          >
            CVaR {formatSignedPct(result.cvar5UpsidePct, 1)}
          </text>

          {/* IC Hurdle Marker */}
          <line
            x1={hurdleX}
            y1={padTop + 6}
            x2={hurdleX}
            y2={padTop + plotH}
            stroke="var(--bar-cleared)"
            strokeWidth={1.6}
          />
          <text
            x={Math.min(width - padRight - 36, Math.max(padLeft + 40, hurdleX))}
            y={height - 6}
            textAnchor="middle"
            fontSize={9.5}
            fontWeight={700}
            fill="var(--cleared-fg)"
            className="mono"
          >
            Hurdle +{targetUpsidePct}%
          </text>

          {/* P50 Median Marker */}
          <line
            x1={p50X}
            y1={padTop - 2}
            x2={p50X}
            y2={padTop + plotH}
            stroke="var(--accent)"
            strokeWidth={1.5}
          />
          <text
            x={Math.min(width - padRight - 36, Math.max(cvarX + 64, p50X))}
            y={padTop - 8}
            textAnchor="middle"
            fontSize={9.5}
            fontWeight={700}
            fill="var(--accent)"
            className="mono"
          >
            P50 {formatSignedPct(result.p50UpsidePct, 1)}
          </text>

          {/* Axis Endpoints */}
          <text x={padLeft} y={height - 6} fontSize={9.5} fill="var(--text-muted)" className="mono">
            {formatSignedPct(minX, 0)}
          </text>
          <text
            x={width - padRight}
            y={height - 6}
            textAnchor="end"
            fontSize={9.5}
            fill="var(--text-muted)"
            className="mono"
          >
            {formatSignedPct(maxX, 0)}
          </text>
        </svg>

        {/* Bottom Legend / Live Hover Readout */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 8,
            marginTop: 8,
            paddingTop: 8,
            borderTop: '1px solid var(--border-subtle)',
            fontSize: 11,
            color: 'var(--text-muted)',
          }}
        >
          {hoveredBin ? (
            <span className="mono" style={{ color: 'var(--text-primary)' }}>
              Bin {formatSignedPct(hoveredBin.minUpsidePct, 1)} to{' '}
              {formatSignedPct(hoveredBin.maxUpsidePct, 1)} | {hoveredBin.count} trials (
              {(hoveredBin.density * 100).toFixed(2)}%)
            </span>
          ) : (
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <span className="dot" style={{ color: 'var(--bar-cvar)' }} />
                Worst 5% Tail
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <span className="dot" style={{ color: 'var(--bar-cleared)' }} />
                Clears Hurdle
              </span>
            </div>
          )}

          <span className="mono" style={{ color: 'var(--text-secondary)' }}>
            P10 {formatValuationMetric(result.p10Price, modelType)} / P50{' '}
            {formatValuationMetric(result.p50Price, modelType)} / P90{' '}
            {formatValuationMetric(result.p90Price, modelType)}
          </span>
        </div>
      </div>
    </div>
  );
};

import React from 'react';
import { formatSignedPct } from '../format';
import type { TornadoSensitivity } from '../types';

interface TornadoChartProps {
  tornado: TornadoSensitivity[];
  activeNodeKey: string | null;
  onHoverNode: (key: string | null) => void;
}

export const TornadoChart: React.FC<TornadoChartProps> = ({
  tornado,
  activeNodeKey,
  onHoverNode,
}) => {
  const topRows = tornado.slice(0, 6);
  const maxShare = Math.max(...topRows.map((t) => t.varianceSharePct), 1);

  return (
    <div className="card">
      <div className="card-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span className="card-title">Variance Attribution (Tornado)</span>
          <span
            className="tooltip-badge"
            title="Spearman rank-correlation squared across 5,000 trials: exact share of valuation uncertainty driven by each input."
          >
            ?
          </span>
        </div>
        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
          Hover to trace path
        </span>
      </div>

      <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {topRows.map((row) => {
          const pctWidth = Math.max(4, (row.varianceSharePct / maxShare) * 100);
          const isActive = activeNodeKey === row.nodeKey;
          const isInverse = row.rankCorrelation < 0;

          return (
            <div
              key={row.nodeKey}
              onMouseEnter={() => onHoverNode(row.nodeKey)}
              onMouseLeave={() => onHoverNode(null)}
              style={{
                padding: '6px 8px',
                borderRadius: 7,
                background: isActive ? 'var(--accent-soft)' : 'transparent',
                border: `1px solid ${isActive ? 'var(--accent-border)' : 'transparent'}`,
                transition: 'background 120ms ease, border-color 120ms ease',
                cursor: 'pointer',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  marginBottom: 4,
                }}
              >
                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>
                  {row.label}
                </span>
                <span className="mono" style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-primary)' }}>
                  {row.varianceSharePct.toFixed(1)}%
                </span>
              </div>

              <div
                style={{
                  height: 7,
                  borderRadius: 999,
                  background: 'var(--bg-subtle)',
                  overflow: 'hidden',
                  marginBottom: 4,
                }}
              >
                <div
                  style={{
                    width: `${pctWidth}%`,
                    height: '100%',
                    borderRadius: 999,
                    background: isInverse ? 'var(--bar-cvar)' : 'var(--accent)',
                    transition: 'width 180ms ease',
                  }}
                />
              </div>

              <div
                className="mono"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 8,
                  fontSize: 10.5,
                  color: 'var(--text-muted)',
                }}
              >
                <span>{row.deltaPerUnitText}</span>
                <span>
                  1σ: {formatSignedPct(row.downsideImpactPct, 1)} /{' '}
                  {formatSignedPct(row.upsideImpactPct, 1)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

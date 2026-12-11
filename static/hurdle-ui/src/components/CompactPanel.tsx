import React from 'react';
import { openJiraIssue } from '../api';
import {
  formatPct,
  formatSignedPct,
  formatValuationMetric,
  gateClass,
  gateLabel,
} from '../format';
import type {
  MacroShockPreset,
  SimulationResult,
  ThesisBundle,
} from '../types';
import { ProbabilityChart } from './ProbabilityChart';

interface CompactPanelProps {
  bundle: ThesisBundle;
  activeResult: SimulationResult;
  presets: MacroShockPreset[];
  isPreviewing: boolean;
  busyAction: string | null;
  onApplyPreset: (preset: MacroShockPreset) => void;
  onResetSliders: () => void;
  onSyncJira: () => void;
  onPullConfluence?: () => void;
}

/**
 * Tailored compact layout for Jira Issue Panel and Confluence Content Byline
 * so judges read the verdict, distribution, and 1-click stress tests cleanly
 * inside narrow issue/page sidebars with zero horizontal scroll.
 */
export const CompactPanel: React.FC<CompactPanelProps> = ({
  bundle,
  activeResult,
  presets,
  isPreviewing,
  busyAction,
  onApplyPreset,
  onResetSliders,
  onSyncJira,
  onPullConfluence,
}) => {
  const { meta, graph } = bundle;
  const gClass = gateClass(activeResult.gateStatus);

  return (
    <div className="hurdle-compact">
      <div className="card" style={{ marginBottom: 10 }}>
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="brand-icon" style={{ width: 20, height: 20, fontSize: 11 }}>
              H
            </span>
            <div>
              <div style={{ fontWeight: 700, fontSize: 12.5 }}>
                {meta.code} | {meta.title}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                {meta.sector}
              </div>
            </div>
          </div>

          <span className={`pill pill-${gClass}`}>
            <span className="dot" />
            {gateLabel(activeResult.gateStatus)}
          </span>
        </div>

        <div className="card-body">
          {/* Compact 4 KPI Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
              gap: 8,
              marginBottom: 10,
            }}
          >
            <div className="kpi-box">
              <span className="kpi-label">P(Hurdle Met)</span>
              <span className="kpi-value num" style={{ fontSize: 16 }}>
                {formatPct(activeResult.pHurdleMet, 1)}
              </span>
            </div>
            <div className="kpi-box">
              <span className="kpi-label">CVaR 5%</span>
              <span
                className="kpi-value num"
                style={{
                  fontSize: 16,
                  color:
                    activeResult.cvar5UpsidePct < -meta.thresholds.maxCvar5LossPct
                      ? 'var(--blocked-fg)'
                      : 'var(--text-primary)',
                }}
              >
                {formatSignedPct(activeResult.cvar5UpsidePct, 1)}
              </span>
            </div>
            <div className="kpi-box">
              <span className="kpi-label">P50 Target</span>
              <span className="kpi-value num" style={{ fontSize: 16 }}>
                {formatValuationMetric(activeResult.p50Price, graph.model.type)}
              </span>
            </div>
            <div className="kpi-box">
              <span className="kpi-label">Jira Blockers</span>
              <span
                className="kpi-value num"
                style={{
                  fontSize: 16,
                  color:
                    activeResult.openBlockerCount > 0
                      ? 'var(--blocked-fg)'
                      : 'var(--cleared-fg)',
                }}
              >
                {activeResult.openBlockerCount}
              </span>
            </div>
          </div>

          {/* 1-Click Quick Stress Controls */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
            {presets.map((p) => (
              <button
                key={p.id}
                className="btn btn-xs"
                onClick={() => onApplyPreset(p)}
              >
                {p.shortLabel}
              </button>
            ))}
            {isPreviewing && (
              <button className="btn btn-xs btn-primary" onClick={onResetSliders}>
                Reset
              </button>
            )}
            <button
              className="btn btn-xs btn-ghost"
              onClick={onSyncJira}
              disabled={busyAction !== null}
            >
              {busyAction === 'syncJira' ? 'Syncing...' : 'Refresh Jira'}
            </button>
            {onPullConfluence && meta.confluencePageId && (
              <button
                className="btn btn-xs btn-ghost"
                onClick={onPullConfluence}
                disabled={busyAction !== null}
              >
                Sync Confluence
              </button>
            )}
          </div>

          {/* Rule Proofs */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            {activeResult.gateProofs.map((proof) => (
              <div
                key={proof.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  padding: '6px 8px',
                  borderRadius: 6,
                  background: 'var(--bg-subtle)',
                  fontSize: 11.5,
                }}
              >
                <div>
                  <strong>{proof.label}:</strong>{' '}
                  <span className="mono">{proof.actualText}</span>
                  {proof.linkedIssueKeys && proof.linkedIssueKeys.length > 0 && (
                    <span style={{ marginLeft: 6 }}>
                      {proof.linkedIssueKeys.map((k) => (
                        <button
                          key={k}
                          className="btn btn-xs btn-danger"
                          style={{ marginLeft: 4 }}
                          onClick={() => openJiraIssue(k)}
                        >
                          {k} ↗
                        </button>
                      ))}
                    </span>
                  )}
                </div>
                <span
                  className={`pill ${
                    proof.status === 'pass'
                      ? 'pill-cleared'
                      : proof.status === 'warn'
                        ? 'pill-drift'
                        : 'pill-blocked'
                  }`}
                >
                  {proof.status.toUpperCase()}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <ProbabilityChart
        result={activeResult}
        targetUpsidePct={meta.thresholds.targetUpsidePct}
        modelType={graph.model.type}
        compact
      />
    </div>
  );
};

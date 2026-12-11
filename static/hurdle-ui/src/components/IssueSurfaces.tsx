import React from 'react';
import { openJiraIssue } from '../api';
import {
  diligenceLabel,
  formatPct,
  formatSignedPct,
  formatValuationMetric,
  gateClass,
  gateLabel,
} from '../format';
import type { SimulationResult, ThesisBundle } from '../types';
import { OutcomeCurveChart } from './OutcomeCurveChart';

interface SurfaceProps {
  bundle: ThesisBundle;
  activeResult: SimulationResult;
  busyAction: string | null;
  onSyncJira: () => void;
  onPullConfluence?: () => void;
  onOpenOverride?: () => void;
}

/**
 * Surface 1: Jira Issue Context (`jira:issueContext`)
 * Native right-hand sidebar glance (like Development / Releases).
 * Shows one ADS lozenge and one concise plain-English status line.
 */
export const IssueContextGlance: React.FC<SurfaceProps> = ({
  bundle,
  activeResult,
}) => {
  const { meta } = bundle;
  const gClass = gateClass(activeResult.gateStatus);
  const head = bundle.auditTrail[bundle.auditTrail.length - 1];
  const hasOverride = Boolean(
    meta.activeOverride && head && meta.activeOverride.snapshotHash === head.hash,
  );

  return (
    <div className="ads-glance">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
        <span className={`ads-lozenge ${gClass}`}>
          {gateLabel(activeResult.gateStatus)}
        </span>
        {hasOverride && <span className="ads-lozenge info">Override</span>}
      </div>
      <div style={{ fontSize: 12.5, color: 'var(--text)', marginBottom: 4 }}>
        {formatPct(activeResult.pHurdleMet, 0)} chance of clearing +{meta.thresholds.targetUpsidePct}%
        (needs {formatPct(meta.thresholds.minHurdleProbability, 0)})
      </div>
      <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-subtle)' }}>
        Worst 5%: {formatSignedPct(activeResult.cvar5UpsidePct, 1)} · Blockers:{' '}
        {activeResult.openBlockerCount}
      </div>
    </div>
  );
};

/**
 * Surface 2: Jira Issue Panel (`jira:issuePanel`)
 * Hero deal ticket summary. Clear verdict, 3 numbers, top 3 "What has to be true"
 * sentences, open blockers with links, and compact outcome curve.
 */
export const IssuePanelView: React.FC<SurfaceProps> = ({
  bundle,
  activeResult,
  busyAction,
  onSyncJira,
  onOpenOverride,
}) => {
  const { meta, graph } = bundle;
  const gClass = gateClass(activeResult.gateStatus);
  const head = bundle.auditTrail[bundle.auditTrail.length - 1];
  const topTruths = (activeResult.breakevens ?? []).slice(0, 3);
  const openTickets = graph.nodes.flatMap((n) =>
    n.jiraBindings
      .filter((b) => b.diligenceState !== 'verified')
      .map((b) => ({ ...b, nodeLabel: n.label })),
  );

  return (
    <div className="ads-panel">
      {/* Verdict Banner */}
      <div className={`ads-section-msg ${gClass}`}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <span className={`ads-lozenge ${gClass}`}>{gateLabel(activeResult.gateStatus)}</span>
            <strong>{meta.title}</strong>
            <span className="mono" style={{ fontSize: 11.5, color: 'var(--text-subtlest)' }}>
              Snapshot #{head?.sequence ?? 1}
            </span>
          </div>
          <div>{activeResult.verdictSentence}</div>
        </div>
        <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
          <button
            className="ads-btn ads-btn-sm"
            onClick={onSyncJira}
            disabled={busyAction !== null}
          >
            {busyAction === 'syncJira' ? 'Refreshing...' : 'Refresh Jira'}
          </button>
          {activeResult.gateStatus === 'BLOCKED' && onOpenOverride && (
            <button className="ads-btn ads-btn-sm" onClick={onOpenOverride}>
              Record override
            </button>
          )}
        </div>
      </div>

      {/* 3 Core Numbers */}
      <div className="ads-metric-grid">
        <div className="ads-metric">
          <div className="ads-metric-label">
            Chance of clearing +{meta.thresholds.targetUpsidePct}%
          </div>
          <div className="ads-metric-value num">{formatPct(activeResult.pHurdleMet, 0)}</div>
          <div className="ads-metric-sub">
            Committee minimum: {formatPct(meta.thresholds.minHurdleProbability, 0)}
          </div>
        </div>
        <div className="ads-metric">
          <div className="ads-metric-label">Average of worst 5% of outcomes</div>
          <div className="ads-metric-value num">
            {formatSignedPct(activeResult.cvar5UpsidePct, 1)}
          </div>
          <div className="ads-metric-sub">
            Limit: -{meta.thresholds.maxCvar5LossPct.toFixed(0)}%
          </div>
        </div>
        <div className="ads-metric">
          <div className="ads-metric-label">Median value vs offer</div>
          <div className="ads-metric-value num">
            {formatValuationMetric(activeResult.p50Price, graph.model.type)}
          </div>
          <div className="ads-metric-sub">
            Offer {formatValuationMetric(graph.model.currentPrice, graph.model.type)} (
            {formatSignedPct(activeResult.p50UpsidePct, 1)})
          </div>
        </div>
      </div>

      {/* Compact Outcome Curve */}
      <OutcomeCurveChart
        result={activeResult}
        targetUpsidePct={meta.thresholds.targetUpsidePct}
        offerPrice={graph.model.currentPrice}
        modelType={graph.model.type}
        compact
      />

      {/* Top 3 What Has to Be True */}
      <div className="ads-card" style={{ marginBottom: openTickets.length > 0 ? 12 : 0 }}>
        <div className="ads-card-header" style={{ padding: '10px 14px' }}>
          <strong style={{ fontSize: 13 }}>What has to be true</strong>
          <span style={{ fontSize: 11.5, color: 'var(--text-subtlest)' }}>
            One input at a time, holding others at today&apos;s values
          </span>
        </div>
        <div className="ads-card-body" style={{ padding: '10px 14px' }}>
          <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 5 }}>
            {topTruths.map((row) => (
              <li key={row.nodeKey} style={{ fontSize: 13 }}>
                {row.plainSentence}{' '}
                <span className="mono" style={{ fontSize: 11.5, color: 'var(--text-subtlest)' }}>
                  ({row.varianceSharePct.toFixed(0)}% of risk)
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Open Diligence Blockers */}
      {openTickets.length > 0 && (
        <div className="ads-card">
          <div className="ads-card-header" style={{ padding: '10px 14px' }}>
            <strong style={{ fontSize: 13 }}>Open due-diligence checks ({openTickets.length})</strong>
          </div>
          <div className="ads-card-body" style={{ padding: '10px 14px', display: 'flex', flexDirection: 'column', gap: 6 }}>
            {openTickets.map((t) => (
              <div
                key={t.issueKey}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <button
                    className={`jira-key-btn mono ${t.diligenceState}`}
                    onClick={() => openJiraIssue(t.issueKey)}
                  >
                    {t.issueKey} ↗
                  </button>
                  <span style={{ fontSize: 12.5 }}>{t.summary}</span>
                </div>
                <span className="mono" style={{ fontSize: 11.5, color: 'var(--text-subtlest)' }}>
                  {diligenceLabel(t.diligenceState)} · {t.varianceMultiplier.toFixed(2)}x range
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * Surface 3: Confluence Live Memo Macro (`macro`) & Content Byline
 * Displays live gate status inside the analyst's Confluence memo without rewriting page body.
 */
export const ConfluenceMacroView: React.FC<SurfaceProps> = ({
  bundle,
  activeResult,
  busyAction,
  onPullConfluence,
}) => {
  const { meta, graph } = bundle;
  const gClass = gateClass(activeResult.gateStatus);
  const head = bundle.auditTrail[bundle.auditTrail.length - 1];
  const topTruths = (activeResult.breakevens ?? []).slice(0, 2);

  return (
    <div className="ads-panel">
      <div className="ads-card">
        <div className="ads-card-header" style={{ padding: '10px 14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span className={`ads-lozenge ${gClass}`}>{gateLabel(activeResult.gateStatus)}</span>
            <strong style={{ fontSize: 13.5 }}>{meta.title}</strong>
            <span className="mono" style={{ fontSize: 11.5, color: 'var(--text-subtlest)' }}>
              Snapshot #{head?.sequence ?? 1}
            </span>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {meta.icIssueKey && (
              <button
                className="jira-key-btn mono"
                onClick={() => openJiraIssue(meta.icIssueKey!)}
              >
                {meta.icIssueKey} ↗
              </button>
            )}
            {onPullConfluence && (
              <button
                className="ads-btn ads-btn-sm"
                onClick={onPullConfluence}
                disabled={busyAction !== null}
              >
                {busyAction === 'pullConfluence' ? 'Reading...' : 'Re-read memo table'}
              </button>
            )}
          </div>
        </div>

        <div className="ads-card-body" style={{ padding: '12px 14px' }}>
          <div style={{ marginBottom: 10, fontSize: 13 }}>{activeResult.verdictSentence}</div>

          <div className="ads-metric-grid" style={{ marginBottom: 10 }}>
            <div className="ads-metric" style={{ padding: '8px 10px' }}>
              <div className="ads-metric-label">Chance of clearing</div>
              <div className="ads-metric-value num" style={{ fontSize: 18 }}>
                {formatPct(activeResult.pHurdleMet, 0)}
              </div>
            </div>
            <div className="ads-metric" style={{ padding: '8px 10px' }}>
              <div className="ads-metric-label">Worst 5% average</div>
              <div className="ads-metric-value num" style={{ fontSize: 18 }}>
                {formatSignedPct(activeResult.cvar5UpsidePct, 1)}
              </div>
            </div>
            <div className="ads-metric" style={{ padding: '8px 10px' }}>
              <div className="ads-metric-label">Median vs offer</div>
              <div className="ads-metric-value num" style={{ fontSize: 18 }}>
                {formatValuationMetric(activeResult.p50Price, graph.model.type)}
              </div>
            </div>
          </div>

          {topTruths.length > 0 && (
            <div style={{ fontSize: 12.5, color: 'var(--text-subtle)' }}>
              {topTruths.map((t) => (
                <div key={t.nodeKey}>• {t.plainSentence}</div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

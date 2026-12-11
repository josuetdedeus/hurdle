import React from 'react';
import { openConfluencePage, openJiraIssue } from '../api';
import {
  formatPct,
  formatSignedPct,
  formatValuationMetric,
  gateClass,
  gateLabel,
} from '../format';
import type {
  SimulationResult,
  ThesisBundle,
  ThesisSummaryItem,
} from '../types';

interface VerdictBarProps {
  bundle: ThesisBundle;
  activeResult: SimulationResult;
  isPreviewing: boolean;
  theses: ThesisSummaryItem[];
  theme: 'dark' | 'light';
  showProofs: boolean;
  showQuantDrawer: boolean;
  busyAction: string | null;
  onToggleTheme: () => void;
  onSelectThesis: (thesisId: string) => void;
  onToggleProofs: () => void;
  onToggleQuantDrawer: () => void;
  onSyncJira: () => void;
  onOpenNewDeal: () => void;
  onResetDemo: () => void;
}

export const VerdictBar: React.FC<VerdictBarProps> = ({
  bundle,
  activeResult,
  isPreviewing,
  theses,
  theme,
  showProofs,
  showQuantDrawer,
  busyAction,
  onToggleTheme,
  onSelectThesis,
  onToggleProofs,
  onToggleQuantDrawer,
  onSyncJira,
  onOpenNewDeal,
  onResetDemo,
}) => {
  const { meta, graph, latest } = bundle;
  const gClass = gateClass(activeResult.gateStatus);

  const pDelta = (activeResult.pHurdleMet - latest.pHurdleMet) * 100;
  const cvarDelta = activeResult.cvar5UpsidePct - latest.cvar5UpsidePct;

  return (
    <div className="card verdict-card">
      {/* Top Toolbar */}
      <div className="verdict-top">
        <div className="brand-group">
          <div className="brand-mark">
            <span className="brand-icon">H</span>
            <span>HURDLE</span>
          </div>

          <select
            className="select"
            value={meta.id}
            onChange={(e) => onSelectThesis(e.target.value)}
            aria-label="Select investment thesis"
          >
            {theses.map((t) => (
              <option key={t.id} value={t.id}>
                {t.code} | {t.title} ({t.gateStatus})
              </option>
            ))}
          </select>

          <span
            className="pill pill-cleared"
            title="Zero external network egress. All Monte Carlo simulations, storage, and Rovo checks run inside Atlassian Forge."
          >
            <span className="dot" />
            Runs on Atlassian
          </span>

          {meta.icIssueKey && (
            <button
              className="btn btn-xs"
              onClick={() => openJiraIssue(meta.icIssueKey!)}
              title="Open linked Jira Investment Committee Approval ticket"
            >
              IC Gate: {meta.icIssueKey} ↗
            </button>
          )}

          {meta.confluencePageId && (
            <button
              className="btn btn-xs"
              onClick={() =>
                openConfluencePage(meta.confluencePageId!, meta.confluenceSpaceKey)
              }
              title="Open linked Confluence Investment Memo"
            >
              Confluence Memo ↗
            </button>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <button
            className="btn"
            onClick={onSyncJira}
            disabled={busyAction !== null}
            title="Fetch live Jira status, flags, and overdue dates for all bound diligence tickets"
          >
            {busyAction === 'syncJira' ? 'Syncing...' : 'Refresh Jira'}
          </button>

          <button
            className={`btn ${showQuantDrawer ? 'btn-primary' : ''}`}
            onClick={onToggleQuantDrawer}
          >
            Quant &amp; Audit
          </button>

          <button className="btn" onClick={onOpenNewDeal} disabled={busyAction !== null}>
            + New Deal
          </button>

          {meta.isDemo && (
            <button
              className="btn btn-ghost"
              onClick={onResetDemo}
              disabled={busyAction !== null}
              title="Remove demo thesis and seeded Jira/Confluence artifacts"
            >
              Reset Demo
            </button>
          )}

          <button
            className="btn btn-ghost"
            onClick={onToggleTheme}
            title="Switch Light / Dark theme"
          >
            {theme === 'dark' ? 'Light' : 'Dark'}
          </button>
        </div>
      </div>

      {/* 3-Second Executive Verdict Strip */}
      <div className="verdict-strip">
        <button
          className={`gate-btn ${gClass}`}
          onClick={onToggleProofs}
          title="Click to inspect the exact 4-rule mathematical proof behind this gate status"
        >
          <div className="gate-btn-title">
            <span className="dot" />
            <span>{gateLabel(activeResult.gateStatus)}</span>
          </div>
          <div className="gate-btn-sub">
            {isPreviewing ? 'Live shock preview | ' : ''}
            {showProofs ? 'Hide 4-rule proof ▲' : 'Inspect 4-rule proof ▼'}
          </div>
        </button>

        {/* KPI 1: P(Hurdle Met) */}
        <div className="kpi-box">
          <div className="kpi-label">
            <span>P(Hurdle Met)</span>
            <span
              className="tooltip-badge"
              title={`Exact share of ${activeResult.trials.toLocaleString()} Monte Carlo trials beating the +${meta.thresholds.targetUpsidePct}% IC return hurdle.`}
            >
              ?
            </span>
          </div>
          <div className="kpi-value num">
            {formatPct(activeResult.pHurdleMet, 1)}
          </div>
          <div className="kpi-sub mono">
            {isPreviewing && Math.abs(pDelta) >= 0.05 ? (
              <span className={pDelta >= 0 ? 'delta-pos' : 'delta-neg'}>
                {pDelta >= 0 ? '+' : ''}
                {pDelta.toFixed(1)}pp vs saved
              </span>
            ) : (
              `Rule >= ${(meta.thresholds.minHurdleProbability * 100).toFixed(0)}%`
            )}
          </div>
        </div>

        {/* KPI 2: CVaR 5% */}
        <div className="kpi-box">
          <div className="kpi-label">
            <span>Downside CVaR 5%</span>
            <span
              className="tooltip-badge"
              title="Expected Shortfall: average return across the worst 5% (250 of 5,000) simulated scenarios."
            >
              ?
            </span>
          </div>
          <div
            className="kpi-value num"
            style={{
              color:
                activeResult.cvar5UpsidePct < -meta.thresholds.maxCvar5LossPct
                  ? 'var(--blocked-fg)'
                  : 'var(--text-primary)',
            }}
          >
            {formatSignedPct(activeResult.cvar5UpsidePct, 1)}
          </div>
          <div className="kpi-sub mono">
            {isPreviewing && Math.abs(cvarDelta) >= 0.05 ? (
              <span className={cvarDelta >= 0 ? 'delta-pos' : 'delta-neg'}>
                {cvarDelta >= 0 ? '+' : ''}
                {cvarDelta.toFixed(1)}pp vs saved
              </span>
            ) : (
              `Limit >= -${meta.thresholds.maxCvar5LossPct}%`
            )}
          </div>
        </div>

        {/* KPI 3: Median Target */}
        <div className="kpi-box">
          <div className="kpi-label">
            <span>P50 Target</span>
            <span
              className="tooltip-badge"
              title="Median implied valuation across all correlated trials vs current price."
            >
              ?
            </span>
          </div>
          <div className="kpi-value num">
            {formatValuationMetric(activeResult.p50Price, graph.model.type)}
          </div>
          <div className="kpi-sub mono">
            {formatSignedPct(activeResult.p50UpsidePct, 1)} vs{' '}
            {formatValuationMetric(graph.model.currentPrice, graph.model.type)}
          </div>
        </div>

        {/* KPI 4: Open Jira Blockers */}
        <div className="kpi-box">
          <div className="kpi-label">
            <span>Jira Blockers</span>
            <span
              className="tooltip-badge"
              title="Critical Jira due-diligence tickets currently Flagged/Blocked. Flagged tickets double node variance and lock the IC Ship Gate."
            >
              ?
            </span>
          </div>
          <div
            className="kpi-value num"
            style={{
              color:
                activeResult.openBlockerCount > 0
                  ? 'var(--blocked-fg)'
                  : 'var(--cleared-fg)',
            }}
          >
            {activeResult.openBlockerCount}
          </div>
          <div className="kpi-sub mono">
            {activeResult.staleNodeCount > 0
              ? `${activeResult.staleNodeCount} stale input(s)`
              : 'All inputs fresh'}
          </div>
        </div>
      </div>

      {/* Expandable 4-Rule Mathematical Proof Checklist */}
      {showProofs && (
        <div className="proof-grid">
          {activeResult.gateProofs.map((proof) => {
            const pillClass =
              proof.status === 'pass'
                ? 'pill-cleared'
                : proof.status === 'warn'
                  ? 'pill-drift'
                  : 'pill-blocked';
            return (
              <div key={proof.id} className="proof-item">
                <div className="proof-item-head">
                  <strong style={{ fontSize: 12 }}>{proof.label}</strong>
                  <span className={`pill ${pillClass}`}>
                    {proof.status.toUpperCase()}
                  </span>
                </div>
                <div className="mono" style={{ fontSize: 12, marginBottom: 3 }}>
                  {proof.actualText}{' '}
                  <span style={{ color: 'var(--text-muted)' }}>
                    (Rule: {proof.thresholdText})
                  </span>
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                  {proof.detail}
                </div>
                {proof.linkedIssueKeys && proof.linkedIssueKeys.length > 0 && (
                  <div style={{ display: 'flex', gap: 5, marginTop: 6, flexWrap: 'wrap' }}>
                    {proof.linkedIssueKeys.map((k) => (
                      <button
                        key={k}
                        className="jira-chip flagged"
                        onClick={() => openJiraIssue(k)}
                      >
                        {k} ↗
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

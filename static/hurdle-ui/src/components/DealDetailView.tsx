import React, { useState } from 'react';
import { openConfluencePage, openJiraIssue } from '../api';
import {
  diligenceLabel,
  formatAssumptionValue,
  formatPct,
  formatShortTimestamp,
  formatSignedPct,
  formatValuationMetric,
  gateClass,
  gateLabel,
  sliderBoundsForUnit,
} from '../format';
import type {
  AssumptionNode,
  AuditVerificationResult,
  MacroShockPreset,
  ShockDelta,
  SimulationResult,
  SnapshotDiffResult,
  ThesisBundle,
} from '../types';
import { BrandMark } from './BrandMark';
import { OutcomeCurveChart } from './OutcomeCurveChart';

interface DealDetailViewProps {
  bundle: ThesisBundle;
  activeResult: SimulationResult;
  isPreviewing: boolean;
  presets: MacroShockPreset[];
  shocks: Record<string, ShockDelta>;
  reviewDiff: SnapshotDiffResult | null;
  auditCheck: AuditVerificationResult | null;
  confluenceAvailable: boolean;
  theme: 'light' | 'dark';
  busyAction: string | null;
  onBackToPortfolio: () => void;
  onToggleTheme: () => void;
  onSyncJira: () => void;
  onPullConfluence: () => void;
  onMarkReview: () => void;
  onOpenOverride: () => void;
  onClearOverride: () => void;
  onEditNode: (node: AssumptionNode) => void;
  onAddDiligence: (node: AssumptionNode) => void;
  onChangeShock: (shock: ShockDelta | null, nodeKey: string) => void;
  onApplyPreset: (preset: MacroShockPreset) => void;
  onResetSliders: () => void;
  onCommitScenario: (note: string, postComment: boolean) => void;
  onVerifyAudit: () => void;
}

type DealTab = 'overview' | 'scenarios' | 'changes' | 'history';

export const DealDetailView: React.FC<DealDetailViewProps> = ({
  bundle,
  activeResult,
  isPreviewing,
  presets,
  shocks,
  reviewDiff,
  auditCheck,
  confluenceAvailable,
  theme,
  busyAction,
  onBackToPortfolio,
  onToggleTheme,
  onSyncJira,
  onPullConfluence,
  onMarkReview,
  onOpenOverride,
  onClearOverride,
  onEditNode,
  onAddDiligence,
  onChangeShock,
  onApplyPreset,
  onResetSliders,
  onCommitScenario,
  onVerifyAudit,
}) => {
  const [tab, setTab] = useState<DealTab>('overview');
  const [showMath, setShowMath] = useState(false);
  const [scenarioNote, setScenarioNote] = useState('');
  const [postComment, setPostComment] = useState(true);

  const { meta, graph, latest, auditTrail } = bundle;
  const headAudit = auditTrail[auditTrail.length - 1];
  const gClass = gateClass(activeResult.gateStatus);

  const hasActiveOverride = Boolean(
    meta.activeOverride &&
      headAudit &&
      meta.activeOverride.snapshotHash === headAudit.hash,
  );

  const nodeByKey = new Map(graph.nodes.map((n) => [n.key, n]));
  const breakevens = activeResult.breakevens ?? [];

  // Top 4 drivers by risk share for the Scenarios tab
  const topScenarioNodes = breakevens
    .slice(0, 4)
    .map((b) => nodeByKey.get(b.nodeKey))
    .filter((n): n is AssumptionNode => Boolean(n));

  const fatTailGapPp =
    activeResult.naiveNormalCvar5UpsidePct !== undefined
      ? activeResult.naiveNormalCvar5UpsidePct - activeResult.cvar5UpsidePct
      : null;

  const activeShockList = Object.values(shocks).filter(
    (s) => Math.abs(s.delta) > 1e-9,
  );

  return (
    <div className="ads-page">
      {/* Breadcrumb & Top Actions */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
          marginBottom: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: 'var(--text-subtle)' }}>
          <BrandMark size={20} />
          <button className="ads-btn ads-btn-link" onClick={onBackToPortfolio}>
            Portfolio
          </button>
          <span>/</span>
          <span className="mono">{meta.code}</span>
          {meta.icIssueKey && (
            <>
              <span>·</span>
              <button
                className="ads-btn ads-btn-link mono"
                onClick={() => openJiraIssue(meta.icIssueKey!)}
              >
                {meta.icIssueKey} ↗
              </button>
            </>
          )}
          {meta.confluencePageId && (
            <>
              <span>·</span>
              <button
                className="ads-btn ads-btn-link"
                onClick={() =>
                  openConfluencePage(meta.confluencePageId!, meta.confluenceSpaceKey)
                }
              >
                Confluence memo ↗
              </button>
            </>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <button
            className="ads-btn ads-btn-sm"
            onClick={onSyncJira}
            disabled={busyAction !== null}
          >
            {busyAction === 'syncJira' ? 'Refreshing...' : 'Refresh Jira'}
          </button>
          {confluenceAvailable && meta.confluencePageId && (
            <button
              className="ads-btn ads-btn-sm"
              onClick={onPullConfluence}
              disabled={busyAction !== null}
            >
              {busyAction === 'pullConfluence' ? 'Reading...' : 'Re-read memo'}
            </button>
          )}
          <button
            className="ads-btn ads-btn-sm"
            onClick={onMarkReview}
            disabled={busyAction !== null}
          >
            {busyAction === 'markReview' ? 'Saving...' : 'Mark committee review'}
          </button>
          <button className="ads-btn ads-btn-sm ads-btn-subtle" onClick={onToggleTheme}>
            {theme === 'light' ? 'Dark' : 'Light'}
          </button>
        </div>
      </div>

      {/* Deal Header + One-Sentence Verdict */}
      <div style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 6 }}>
          <h1 style={{ margin: 0, fontSize: 21, fontWeight: 600 }}>{meta.title}</h1>
          <span className={`ads-lozenge ${gClass}`}>
            {gateLabel(activeResult.gateStatus)}
          </span>
          {hasActiveOverride && (
            <span className="ads-lozenge info">Committee override active</span>
          )}
          {isPreviewing && <span className="ads-lozenge info">Scenario preview</span>}
        </div>

        <div style={{ fontSize: 14, color: 'var(--text)', marginBottom: 4 }}>
          {activeResult.verdictSentence}
        </div>

        <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-subtlest)' }}>
          Updated {formatShortTimestamp(meta.updatedAt)} · Snapshot #{headAudit?.sequence ?? 1},
          verified ({headAudit?.hash.slice(0, 10) ?? 'pending'}) · Offer price{' '}
          {formatValuationMetric(graph.model.currentPrice, graph.model.type)}
        </div>
      </div>

      {/* Blocked Deal Override Strip */}
      {latest.gateStatus === 'BLOCKED' && !isPreviewing && (
        <div className={`ads-section-msg ${hasActiveOverride ? 'info' : 'blocked'}`}>
          <div>
            {hasActiveOverride ? (
              <>
                <strong>Committee override recorded for Snapshot #{meta.activeOverride!.snapshotSequence}:</strong>{' '}
                &ldquo;{meta.activeOverride!.reason}&rdquo;. Approval transition is permitted
                for this snapshot only; any input or diligence change automatically revokes it.
              </>
            ) : (
              <>
                <strong>Approval is blocked in Jira.</strong> Moving{' '}
                <span className="mono">{meta.icIssueKey ?? 'the deal ticket'}</span> to Approved
                or Done will stop until the open issues clear or the committee logs a written
                override.
              </>
            )}
          </div>
          {hasActiveOverride ? (
            <button
              className="ads-btn ads-btn-sm"
              onClick={onClearOverride}
              disabled={busyAction !== null}
            >
              Revoke override
            </button>
          ) : (
            <button
              className="ads-btn ads-btn-sm"
              onClick={onOpenOverride}
              disabled={busyAction !== null}
            >
              Record override
            </button>
          )}
        </div>
      )}

      {/* 4 Native ADS Tabs */}
      <div className="ads-tabs">
        <button
          className={`ads-tab ${tab === 'overview' ? 'active' : ''}`}
          onClick={() => setTab('overview')}
        >
          Overview
        </button>
        <button
          className={`ads-tab ${tab === 'scenarios' ? 'active' : ''}`}
          onClick={() => setTab('scenarios')}
        >
          Scenarios {activeShockList.length > 0 ? `(${activeShockList.length})` : ''}
        </button>
        <button
          className={`ads-tab ${tab === 'changes' ? 'active' : ''}`}
          onClick={() => setTab('changes')}
        >
          Changes since last review
        </button>
        <button
          className={`ads-tab ${tab === 'history' ? 'active' : ''}`}
          onClick={() => setTab('history')}
        >
          History ({auditTrail.length})
        </button>
      </div>

      {/* TAB 1: OVERVIEW */}
      {tab === 'overview' && (
        <div>
          {/* 3 Clean Metrics */}
          <div className="ads-metric-grid">
            <div className="ads-metric">
              <div className="ads-metric-label">
                Chance of clearing +{meta.thresholds.targetUpsidePct}% hurdle
              </div>
              <div className="ads-metric-value num">
                {formatPct(activeResult.pHurdleMet, 0)}
              </div>
              <div className="ads-metric-sub">
                Committee minimum: {formatPct(meta.thresholds.minHurdleProbability, 0)} · Target:{' '}
                {formatPct(meta.thresholds.driftHurdleProbability, 0)}
              </div>
            </div>

            <div className="ads-metric">
              <div className="ads-metric-label">Average of worst 5% of outcomes</div>
              <div
                className="ads-metric-value num"
                style={{
                  color:
                    activeResult.cvar5UpsidePct < -meta.thresholds.maxCvar5LossPct
                      ? 'var(--danger-fg)'
                      : 'var(--text)',
                }}
              >
                {formatSignedPct(activeResult.cvar5UpsidePct, 1)}
              </div>
              <div className="ads-metric-sub">
                Committee floor: -{meta.thresholds.maxCvar5LossPct.toFixed(0)}%
              </div>
            </div>

            <div className="ads-metric">
              <div className="ads-metric-label">
                Median intrinsic value vs {formatValuationMetric(graph.model.currentPrice, graph.model.type)} offer
              </div>
              <div className="ads-metric-value num">
                {formatValuationMetric(activeResult.p50Price, graph.model.type)}
              </div>
              <div className="ads-metric-sub">
                {formatSignedPct(activeResult.p50UpsidePct, 1)} above offer ·{' '}
                {activeResult.openBlockerCount} open critical blocker(s)
              </div>
            </div>
          </div>

          {/* Single Hero Chart */}
          <OutcomeCurveChart
            result={activeResult}
            targetUpsidePct={meta.thresholds.targetUpsidePct}
            offerPrice={graph.model.currentPrice}
            modelType={graph.model.type}
          />

          {/* Unified "What Has to Be True" Table (replaces separate Tornado + Breakeven lists) */}
          <div className="ads-card" style={{ marginBottom: 16 }}>
            <div className="ads-card-header">
              <div>
                <strong style={{ fontSize: 14 }}>What has to be true</strong>
                <div style={{ fontSize: 12, color: 'var(--text-subtle)' }}>
                  Exact single-driver failure threshold and share of deal risk, ranked highest to
                  lowest. Flagged diligence tickets widen that driver&apos;s uncertainty range 2x.
                </div>
              </div>
            </div>

            <table className="ads-table">
              <thead>
                <tr>
                  <th>Driver</th>
                  <th>Today</th>
                  <th>Gate fails at</th>
                  <th>Headroom</th>
                  <th>Risk share</th>
                  <th>Jira diligence</th>
                  <th style={{ textAlign: 'right' }}>Edit</th>
                </tr>
              </thead>
              <tbody>
                {breakevens.map((row) => {
                  const node = nodeByKey.get(row.nodeKey);
                  const absHeadroom =
                    row.headroomPct !== null ? Math.abs(row.headroomPct) : null;
                  const barPct =
                    row.failureMode === 'resilient'
                      ? 100
                      : row.failureMode === 'needs_recovery'
                        ? 12
                        : Math.max(10, Math.min(100, (absHeadroom ?? 20) * 4));
                  const barColor =
                    row.failureMode === 'needs_recovery'
                      ? 'var(--chart-danger)'
                      : absHeadroom !== null && absHeadroom < 8
                        ? 'var(--warning-border)'
                        : 'var(--chart-success)';

                  return (
                    <tr key={row.nodeKey}>
                      <td>
                        <div style={{ fontWeight: 600 }} title={node?.tooltip}>
                          {row.label}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text-subtle)' }}>
                          {row.plainSentence}
                        </div>
                      </td>
                      <td className="mono" style={{ fontWeight: 600 }}>
                        {formatAssumptionValue(row.currentValue, row.unit)}
                      </td>
                      <td className="mono">
                        {row.breakevenValue !== null
                          ? `${row.direction === 'above' ? '>' : '<'} ${formatAssumptionValue(row.breakevenValue, row.unit)}`
                          : row.failureMode === 'resilient'
                            ? 'Resilient'
                            : 'Needs relief'}
                      </td>
                      <td className="mono" style={{ whiteSpace: 'nowrap' }}>
                        <span className="headroom-track">
                          <span
                            className="headroom-fill"
                            style={{ width: `${barPct}%`, background: barColor }}
                          />
                        </span>
                        <span style={{ fontSize: 12, color: 'var(--text-subtle)' }}>
                          {row.failureMode === 'resilient'
                            ? 'Wide'
                            : row.failureMode === 'needs_recovery'
                              ? 'Breached'
                              : absHeadroom !== null
                                ? `${absHeadroom.toFixed(1)}%`
                                : '--'}
                        </span>
                      </td>
                      <td className="mono" style={{ fontWeight: 600 }}>
                        {row.varianceSharePct.toFixed(0)}%
                      </td>
                      <td>
                        {node && node.jiraBindings.length > 0 ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                            {node.jiraBindings.map((b) => (
                              <button
                                key={b.issueKey}
                                className={`jira-key-btn mono ${b.diligenceState}`}
                                onClick={() => openJiraIssue(b.issueKey)}
                                title={`${b.summary} (${b.statusName})`}
                              >
                                {b.issueKey} · {diligenceLabel(b.diligenceState)}
                              </button>
                            ))}
                          </div>
                        ) : (
                          <span style={{ fontSize: 12, color: 'var(--text-subtlest)' }}>None</span>
                        )}
                      </td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        {node && (
                          <div style={{ display: 'inline-flex', gap: 4 }}>
                            <button
                              className="ads-btn ads-btn-sm ads-btn-subtle"
                              onClick={() => onEditNode(node)}
                            >
                              Edit
                            </button>
                            <button
                              className="ads-btn ads-btn-sm ads-btn-subtle"
                              onClick={() => onAddDiligence(node)}
                            >
                              + Check
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Single Progressive Disclosure: "Show the math" */}
          <div className="ads-card-subtle">
            <div className="ads-card-header" style={{ padding: '10px 16px' }}>
              <span style={{ fontSize: 13, fontWeight: 600 }}>
                Method notes &amp; quantitative verification
              </span>
              <button
                className="ads-btn ads-btn-sm"
                onClick={() => setShowMath((v) => !v)}
              >
                {showMath ? 'Hide the math' : 'Show the math'}
              </button>
            </div>

            {showMath && (
              <div className="ads-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ fontSize: 13, color: 'var(--text)' }}>
                  <strong>Fat tails &amp; cross-correlations:</strong> Runs{' '}
                  {activeResult.trials.toLocaleString()} Multivariate Student-t scenarios (df=
                  {activeResult.degreesOfFreedom}, Mulberry32 seed{' '}
                  <span className="mono">{activeResult.seed}</span>, Cholesky decomposition{' '}
                  {activeResult.matrixRepaired ? 'with PSD shrinkage repair' : 'exact PSD'}).
                  {fatTailGapPp !== null && (
                    <>
                      {' '}
                      Compared with a naive independent normal bell curve (
                      <span className="mono">
                        {formatSignedPct(activeResult.naiveNormalCvar5UpsidePct!, 1)}
                      </span>
                      ), correlated fat tails widen worst-5% downside by{' '}
                      <strong className="mono">{fatTailGapPp.toFixed(1)} points</strong>.
                    </>
                  )}{' '}
                  Breakeven thresholds evaluate one driver at a time using Common Random Numbers
                  while holding other inputs at today&apos;s values.
                </div>

                {/* Correlations written as plain analyst sentences */}
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-subtle)', marginBottom: 6 }}>
                    Modeled driver relationships
                  </div>
                  <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12.5, color: 'var(--text-subtle)', display: 'flex', flexDirection: 'column', gap: 3 }}>
                    {graph.correlations.map((c, idx) => (
                      <li key={idx}>
                        {c.rationale}{' '}
                        <span className="mono">
                          ({c.fromKey} / {c.toKey}: correlation {c.rho >= 0 ? '+' : ''}
                          {c.rho.toFixed(2)})
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Compact Correlation Matrix */}
                <div style={{ overflowX: 'auto' }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-subtle)', marginBottom: 6 }}>
                    Correlation matrix R
                  </div>
                  <table className="ads-matrix mono">
                    <thead>
                      <tr>
                        <th />
                        {activeResult.nodeKeys.map((k) => (
                          <th key={k}>{k.replace(/_/g, ' ').slice(0, 9)}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {activeResult.correlationMatrix.map((r, ri) => (
                        <tr key={activeResult.nodeKeys[ri]}>
                          <th style={{ textAlign: 'left' }}>{activeResult.nodeKeys[ri]}</th>
                          {r.map((val, ci) => (
                            <td key={ci}>{val.toFixed(2)}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* MCP & Rovo Contract Note */}
                <div style={{ fontSize: 12, color: 'var(--text-subtle)' }}>
                  <strong>Rovo &amp; Atlassian MCP Server:</strong>{' '}
                  <span className="mono">Hurdle Risk Engine</span> exposes 8 tools (
                  <span className="mono">
                    list_theses, get_thesis_state, check_ic_gate, run_macro_shock,
                    create_diligence_task, path_to_clear, biggest_risk, draft_ic_summary
                  </span>
                  ) backed by these exact engine numbers.
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: SCENARIOS */}
      {tab === 'scenarios' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(280px, 340px) minmax(0, 1fr)', gap: 16, alignItems: 'start' }}>
          <div className="ads-card">
            <div className="ads-card-header">
              <strong style={{ fontSize: 13.5 }}>Stress scenarios</strong>
              {activeShockList.length > 0 && (
                <button className="ads-btn ads-btn-sm ads-btn-subtle" onClick={onResetSliders}>
                  Reset
                </button>
              )}
            </div>
            <div className="ads-card-body">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 14 }}>
                {presets.map((p) => (
                  <button
                    key={p.id}
                    className="ads-btn ads-btn-sm"
                    onClick={() => onApplyPreset(p)}
                    title={p.description}
                  >
                    {p.shortLabel}
                  </button>
                ))}
              </div>

              {topScenarioNodes.map((node) => {
                const cfg = sliderBoundsForUnit(node.baseValue, node.unit);
                const cur = shocks[node.key]?.delta ?? 0;
                const moved = Math.abs(cur) > 1e-9;
                return (
                  <div key={node.key} style={{ marginBottom: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 3 }}>
                      <span style={{ fontWeight: 500 }}>{node.label}</span>
                      <span className="mono" style={{ fontWeight: 600, color: moved ? 'var(--brand-text)' : 'var(--text-subtlest)' }}>
                        {moved ? cfg.formatDelta(cur) : 'Base'}
                      </span>
                    </div>
                    <input
                      type="range"
                      className="ads-range"
                      min={cfg.minDelta}
                      max={cfg.maxDelta}
                      step={cfg.step}
                      value={cur}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (Math.abs(v) < 1e-9) {
                          onChangeShock(null, node.key);
                        } else {
                          onChangeShock({ nodeKey: node.key, delta: v, mode: cfg.mode }, node.key);
                        }
                      }}
                    />
                  </div>
                );
              })}

              <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12, marginTop: 12 }}>
                <div className="ads-field">
                  <label>Scenario note (saved to audit history)</label>
                  <input
                    className="ads-input"
                    value={scenarioNote}
                    onChange={(e) => setScenarioNote(e.target.value)}
                    placeholder="e.g. Q1 FX desk downside check"
                  />
                </div>
                {meta.icIssueKey && (
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, marginBottom: 10, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={postComment}
                      onChange={(e) => setPostComment(e.target.checked)}
                    />
                    Post gate note to {meta.icIssueKey}
                  </label>
                )}
                <button
                  className="ads-btn ads-btn-primary"
                  style={{ width: '100%' }}
                  disabled={busyAction !== null}
                  onClick={() => {
                    onCommitScenario(scenarioNote.trim(), postComment);
                    setScenarioNote('');
                  }}
                >
                  {busyAction === 'commitShock' ? 'Saving...' : 'Save scenario snapshot'}
                </button>
              </div>
            </div>
          </div>

          <div>
            {/* Before vs After Verdict Comparison */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
              <div className="ads-card-subtle" style={{ padding: 14 }}>
                <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-subtlest)', marginBottom: 6 }}>
                  SAVED BASELINE
                </div>
                <div style={{ marginBottom: 6 }}>
                  <span className={`ads-lozenge ${gateClass(latest.gateStatus)}`}>
                    {gateLabel(latest.gateStatus)}
                  </span>
                </div>
                <div className="mono" style={{ fontSize: 13 }}>
                  Clears hurdle: <strong>{formatPct(latest.pHurdleMet, 0)}</strong>
                </div>
                <div className="mono" style={{ fontSize: 12.5, color: 'var(--text-subtle)' }}>
                  Worst 5%: {formatSignedPct(latest.cvar5UpsidePct, 1)} · Median{' '}
                  {formatValuationMetric(latest.p50Price, graph.model.type)}
                </div>
              </div>

              <div className="ads-card" style={{ padding: 14 }}>
                <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--brand-text)', marginBottom: 6 }}>
                  {isPreviewing ? 'LIVE SCENARIO RESULT' : 'MOVE A SLIDER TO TEST'}
                </div>
                <div style={{ marginBottom: 6 }}>
                  <span className={`ads-lozenge ${gClass}`}>
                    {gateLabel(activeResult.gateStatus)}
                  </span>
                </div>
                <div className="mono" style={{ fontSize: 13 }}>
                  Clears hurdle: <strong>{formatPct(activeResult.pHurdleMet, 0)}</strong>
                </div>
                <div className="mono" style={{ fontSize: 12.5, color: 'var(--text-subtle)' }}>
                  Worst 5%: {formatSignedPct(activeResult.cvar5UpsidePct, 1)} · Median{' '}
                  {formatValuationMetric(activeResult.p50Price, graph.model.type)}
                </div>
              </div>
            </div>

            <OutcomeCurveChart
              result={activeResult}
              targetUpsidePct={meta.thresholds.targetUpsidePct}
              offerPrice={graph.model.currentPrice}
              modelType={graph.model.type}
            />
          </div>
        </div>
      )}

      {/* TAB 3: CHANGES SINCE LAST REVIEW */}
      {tab === 'changes' && (
        <div className="ads-card">
          <div className="ads-card-header">
            <div>
              <strong style={{ fontSize: 14 }}>Changes since last committee review</strong>
              <div style={{ fontSize: 12, color: 'var(--text-subtle)' }}>
                {reviewDiff
                  ? `Comparing ${reviewDiff.fromSnapshot.reviewLabel ?? `Snapshot #${reviewDiff.fromSnapshot.sequence}`} (${formatShortTimestamp(reviewDiff.fromSnapshot.timestamp)}) against current Snapshot #${reviewDiff.toSnapshot.sequence}.`
                  : 'No committee review anchor recorded yet.'}
              </div>
            </div>
            <button
              className="ads-btn ads-btn-sm"
              onClick={onMarkReview}
              disabled={busyAction !== null}
            >
              Mark current state as committee review
            </button>
          </div>

          <div className="ads-card-body">
            {reviewDiff ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ fontSize: 13.5 }}>{reviewDiff.plainSummary}</div>

                <div className="ads-metric-grid" style={{ marginBottom: 0 }}>
                  <div className="ads-metric">
                    <div className="ads-metric-label">Gate status</div>
                    <div style={{ fontSize: 15, fontWeight: 600 }}>
                      {reviewDiff.gateTransition}
                    </div>
                  </div>
                  <div className="ads-metric">
                    <div className="ads-metric-label">Chance of clearing change</div>
                    <div
                      className="ads-metric-value num"
                      style={{
                        fontSize: 19,
                        color:
                          reviewDiff.pHurdleDeltaPp < 0
                            ? 'var(--danger-fg)'
                            : reviewDiff.pHurdleDeltaPp > 0
                              ? 'var(--success-fg)'
                              : 'var(--text)',
                      }}
                    >
                      {reviewDiff.pHurdleDeltaPp >= 0 ? '+' : ''}
                      {reviewDiff.pHurdleDeltaPp.toFixed(1)} pts
                    </div>
                  </div>
                  <div className="ads-metric">
                    <div className="ads-metric-label">Worst-5% outcomes change</div>
                    <div
                      className="ads-metric-value num"
                      style={{
                        fontSize: 19,
                        color:
                          reviewDiff.cvar5DeltaPp < 0
                            ? 'var(--danger-fg)'
                            : reviewDiff.cvar5DeltaPp > 0
                              ? 'var(--success-fg)'
                              : 'var(--text)',
                      }}
                    >
                      {reviewDiff.cvar5DeltaPp >= 0 ? '+' : ''}
                      {reviewDiff.cvar5DeltaPp.toFixed(1)} pts
                    </div>
                  </div>
                </div>

                {reviewDiff.jiraChanges.length > 0 && (
                  <div>
                    <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>
                      Diligence ticket status changes
                    </div>
                    <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13 }}>
                      {reviewDiff.jiraChanges.map((j) => (
                        <li key={j.issueKey}>
                          <span className="mono">{j.issueKey}</span>:{' '}
                          {j.before ? diligenceLabel(j.before) : 'New'} →{' '}
                          <strong>{j.after ? diligenceLabel(j.after) : 'Removed'}</strong>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {reviewDiff.driverChanges.length > 0 && (
                  <div>
                    <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>
                      Model input changes
                    </div>
                    <table className="ads-table">
                      <thead>
                        <tr>
                          <th>Driver</th>
                          <th>At last review</th>
                          <th>Today</th>
                        </tr>
                      </thead>
                      <tbody>
                        {reviewDiff.driverChanges.map((d) => (
                          <tr key={d.key}>
                            <td>{d.label}</td>
                            <td className="mono">{formatAssumptionValue(d.before, d.unit)}</td>
                            <td className="mono" style={{ fontWeight: 600 }}>
                              {formatAssumptionValue(d.after, d.unit)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ) : (
              <div style={{ color: 'var(--text-subtle)' }}>
                Click &ldquo;Mark current state as committee review&rdquo; to set a comparison anchor.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: HISTORY */}
      {tab === 'history' && (
        <div className="ads-card">
          <div className="ads-card-header">
            <div>
              <strong style={{ fontSize: 14 }}>Verified snapshot history</strong>
              <div style={{ fontSize: 12, color: 'var(--text-subtle)' }}>
                Every review and gate change receives a SHA-256 fingerprint so anyone can confirm
                historical numbers were never altered afterwards.
              </div>
            </div>
            <button
              className="ads-btn ads-btn-sm"
              onClick={onVerifyAudit}
              disabled={busyAction !== null}
            >
              {busyAction === 'verifyAudit' ? 'Checking...' : 'Verify fingerprint chain'}
            </button>
          </div>

          {auditCheck && (
            <div style={{ padding: '10px 16px 0' }}>
              <div className={`ads-section-msg ${auditCheck.valid ? 'cleared' : 'blocked'}`} style={{ marginBottom: 0 }}>
                <span className="mono">
                  {auditCheck.valid
                    ? `Verified: all ${auditCheck.checkedCount} snapshots match their SHA-256 chain (head ${auditCheck.headHash?.slice(0, 14) ?? 'none'}).`
                    : `Integrity error at Snapshot #${auditCheck.brokenAtSequence}: ${auditCheck.reason}`}
                </span>
              </div>
            </div>
          )}

          <div className="ads-card-body" style={{ padding: '12px 0 4px' }}>
            <table className="ads-table">
              <thead>
                <tr>
                  <th>Snapshot</th>
                  <th>Gate</th>
                  <th>Summary</th>
                  <th>Clears hurdle</th>
                  <th>Worst 5%</th>
                  <th>Fingerprint</th>
                </tr>
              </thead>
              <tbody>
                {[...auditTrail].reverse().map((snap) => (
                  <tr key={snap.id}>
                    <td className="mono" style={{ whiteSpace: 'nowrap' }}>
                      #{snap.sequence}
                      {snap.isCommitteeReview && (
                        <div style={{ marginTop: 3 }}>
                          <span className="ads-lozenge info">IC Review</span>
                        </div>
                      )}
                    </td>
                    <td>
                      <span className={`ads-lozenge ${gateClass(snap.gateStatus)}`}>
                        {gateLabel(snap.gateStatus)}
                      </span>
                    </td>
                    <td>
                      <div>{snap.summary}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-subtlest)' }}>
                        {formatShortTimestamp(snap.timestamp)} · {snap.triggerSource}
                      </div>
                    </td>
                    <td className="mono">{formatPct(snap.pHurdleMet, 0)}</td>
                    <td className="mono">{formatSignedPct(snap.cvar5UpsidePct, 1)}</td>
                    <td className="mono" style={{ fontSize: 11.5, color: 'var(--text-subtlest)' }} title={snap.hash}>
                      {snap.hash.slice(0, 10)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="ads-footer">
        <span>
          Eligible for Runs on Atlassian · Zero external data egress · All decisions remain with
          human committee reviewers.
        </span>
        <span className="mono">Hurdle v3.0</span>
      </div>
    </div>
  );
};

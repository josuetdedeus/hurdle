import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  ChatBubble,
  CheckCircle,
  EditPencil,
  HalfMoon,
  NavArrowDown,
  NavArrowUp,
  Page,
  Plus,
  Refresh,
  ShieldCheck,
  SunLight,
  Undo,
} from 'iconoir-react';
import { openConfluencePage, openExternalUrl, openJiraIssue } from '../api';
import signalBg from '../brand/signal-bg.jpg';
import {
  DOWNSIDE_CASE_TOOLTIP,
  diligenceLabel,
  formatAssumptionValue,
  formatBreakevenSentence,
  formatBreakevenThreshold,
  formatMoneyM,
  formatPct,
  formatShortTimestamp,
  formatShortVerdict,
  formatSignedMoneyM,
  formatSignedPct,
  formatSuccessChance,
  formatValuationMetric,
  gateClass,
  gateLabel,
  sliderBoundsForUnit,
} from '../format';
import type {
  AssumptionNode,
  AuditVerificationResult,
  MacroShockPreset,
  PostCloseMilestone,
  ShockDelta,
  SimulationResult,
  SnapshotDiffResult,
  ThesisBundle,
} from '../types';
import { AnimatedNumber } from './AnimatedNumber';
import { BrandAsset } from './BrandAssets';
import { CornerCrosshairs } from './CornerCrosshairs';
import { GlassSurface } from './GlassSurface';
import { OutcomeCurveChart } from './OutcomeCurveChart';

interface DealDetailViewProps {
  bundle: ThesisBundle;
  activeResult: SimulationResult;
  isPreviewing: boolean;
  isCalculatingPreview?: boolean;
  presets: MacroShockPreset[];
  shocks: Record<string, ShockDelta>;
  reviewDiff: SnapshotDiffResult | null;
  auditCheck: AuditVerificationResult | null;
  confluenceAvailable: boolean;
  theme: 'light' | 'dark';
  busyAction: string | null;
  onBackToPortfolio: () => void;
  onToggleTheme: () => void;
  onAskRovo: () => void;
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
  onSaveMilestone?: (input: {
    id?: string;
    title: string;
    category: PostCloseMilestone['category'];
    promisedAmountM: number;
    deliveredAmountM: number;
    targetDate: string;
    status: PostCloseMilestone['status'];
    notes?: string;
    jiraIssueKey?: string;
    createJiraTicket?: boolean;
  }) => void;
  onSyncMilestones?: () => void;
  onUpdateThresholds?: (patch: {
    minHurdleProbability?: number;
    driftHurdleProbability?: number;
    maxCvar5LossPct?: number;
    minRoicSpreadBps?: number | null;
  }) => void;
}

type DealTab = 'overview' | 'scenarios' | 'post_close' | 'changes' | 'history';

/**
 * Renders a plain breakeven sentence while wrapping standalone numeric values in Geist Mono.
 */
function renderSentenceWithMonoNumbers(sentence: string): React.ReactNode {
  const parts = sentence.split(/((?<![A-Za-z0-9])[+-]?\d+(?:\.\d+)?(?:%|x|\s*bps)?(?![A-Za-z]))/g);
  return parts.map((part, idx) =>
    /^[+-]?\d+(?:\.\d+)?(?:%|x|\s*bps)?$/.test(part) ? (
      <span key={idx} className="mono" style={{ fontWeight: 600, color: 'var(--text)' }}>
        {part}
      </span>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    ),
  );
}

export const DealDetailView: React.FC<DealDetailViewProps> = ({
  bundle,
  activeResult,
  isPreviewing,
  isCalculatingPreview = false,
  presets,
  shocks,
  reviewDiff,
  auditCheck,
  confluenceAvailable,
  theme,
  busyAction,
  onBackToPortfolio,
  onToggleTheme,
  onAskRovo,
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
  onSaveMilestone,
  onSyncMilestones,
  onUpdateThresholds,
}) => {
  const [tab, setTab] = useState<DealTab>('overview');
  const [msTitle, setMsTitle] = useState('');
  const [msPromised, setMsPromised] = useState('250');
  const [msDelivered, setMsDelivered] = useState('0');
  const [msTarget, setMsTarget] = useState('Year 1');
  const [msCategory, setMsCategory] =
    useState<PostCloseMilestone['category']>('cost_synergy');
  const [msCreateJira, setMsCreateJira] = useState(true);
  const [showMath, setShowMath] = useState(false);
  const [showAllDrivers, setShowAllDrivers] = useState(false);
  const [timelineIdx, setTimelineIdx] = useState(0);
  const [editingRules, setEditingRules] = useState(false);
  const [ruleMinProb, setRuleMinProb] = useState(() =>
    String(Math.round(bundle.meta.thresholds.minHurdleProbability * 100)),
  );
  const [ruleClearProb, setRuleClearProb] = useState(() =>
    String(Math.round(bundle.meta.thresholds.driftHurdleProbability * 100)),
  );
  const [ruleMaxCvar, setRuleMaxCvar] = useState(() =>
    String(Math.round(bundle.meta.thresholds.maxCvar5LossPct)),
  );
  const [ruleMinRoic, setRuleMinRoic] = useState(() =>
    bundle.meta.thresholds.minRoicSpreadBps !== undefined
      ? String(bundle.meta.thresholds.minRoicSpreadBps)
      : '',
  );
  const [gateFlipKey, setGateFlipKey] = useState(0);
  const [flashedBreakevenKeys, setFlashedBreakevenKeys] = useState<string[]>([]);
  const prevDealIdRef = useRef<string>(bundle.meta.id);
  const prevGateRef = useRef<string>(activeResult.gateStatus);
  const prevMetMapRef = useRef<Record<string, boolean>>({});
  const [scenarioNote, setScenarioNote] = useState('');
  const [postComment, setPostComment] = useState(true);

  useEffect(() => {
    setTimelineIdx(0);
    setRuleMinProb(String(Math.round(bundle.meta.thresholds.minHurdleProbability * 100)));
    setRuleClearProb(String(Math.round(bundle.meta.thresholds.driftHurdleProbability * 100)));
    setRuleMaxCvar(String(Math.round(bundle.meta.thresholds.maxCvar5LossPct)));
    setRuleMinRoic(
      bundle.meta.thresholds.minRoicSpreadBps !== undefined
        ? String(bundle.meta.thresholds.minRoicSpreadBps)
        : '',
    );
  }, [bundle.meta.id, bundle.meta.thresholds]);

  useEffect(() => {
    if (prevDealIdRef.current !== bundle.meta.id) {
      prevDealIdRef.current = bundle.meta.id;
      prevGateRef.current = activeResult.gateStatus;
      const map: Record<string, boolean> = {};
      for (const row of activeResult.breakevens ?? []) {
        map[row.nodeKey] = row.failureMode !== 'needs_recovery';
      }
      prevMetMapRef.current = map;
      setFlashedBreakevenKeys([]);
      return;
    }
    if (prevGateRef.current !== activeResult.gateStatus) {
      prevGateRef.current = activeResult.gateStatus;
      setGateFlipKey((k) => k + 1);
    }
    const changed: string[] = [];
    const nextMap: Record<string, boolean> = {};
    for (const row of activeResult.breakevens ?? []) {
      const isMet = row.failureMode !== 'needs_recovery';
      nextMap[row.nodeKey] = isMet;
      if (
        row.nodeKey in prevMetMapRef.current &&
        prevMetMapRef.current[row.nodeKey] !== isMet
      ) {
        changed.push(row.nodeKey);
      }
    }
    prevMetMapRef.current = nextMap;
    if (changed.length > 0) {
      setFlashedBreakevenKeys(changed);
      const t = window.setTimeout(() => setFlashedBreakevenKeys([]), 750);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [bundle.meta.id, activeResult.gateStatus, activeResult.breakevens]);

  const { meta, graph, latest, auditTrail } = bundle;
  const headAudit = auditTrail[auditTrail.length - 1];
  const gClass = gateClass(activeResult.gateStatus);
  const cleanTitle = meta.title.replace(/\s*\(Acquisition\)$/i, '');

  const hasActiveOverride = Boolean(
    meta.activeOverride &&
      headAudit &&
      meta.activeOverride.snapshotHash === headAudit.hash,
  );

  const nodeByKey = new Map(graph.nodes.map((n) => [n.key, n]));
  const driverSnapByKey = new Map(activeResult.drivers.map((d) => [d.key, d]));
  const acq = activeResult.acquirerMetrics;
  const probEst = activeResult.probabilityEstimate;
  const uncorr = activeResult.uncorrelatedSensitivity;
  const breakevens = activeResult.breakevens ?? [];
  // Keep any driver with a flagged Jira check visible in the default top 4
  const orderedBreakevens = [...breakevens].sort((a, b) => {
    const aFlagged = nodeByKey.get(a.nodeKey)?.jiraBindings.some((j) => j.diligenceState === 'flagged') ? 1 : 0;
    const bFlagged = nodeByKey.get(b.nodeKey)?.jiraBindings.some((j) => j.diligenceState === 'flagged') ? 1 : 0;
    if (aFlagged !== bFlagged) return bFlagged - aFlagged;
    return 0;
  });
  const visibleBreakevens = showAllDrivers ? orderedBreakevens : orderedBreakevens.slice(0, 4);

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
    <div className="h-page">
      {/* Signal Green Header Band + Glisse Floating Verdict Bar */}
      <div className="h-hero-band" style={{ backgroundImage: `url(${signalBg})` }}>
        <CornerCrosshairs tone="light" inset={16} />

        <div className="h-hero-inner">
          {/* Top Navigation Row */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 16,
              marginBottom: 16,
              flexWrap: 'wrap',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                color: 'rgba(243, 245, 238, 0.86)',
                flexWrap: 'wrap',
              }}
            >
              <BrandAsset variant="mark-white" height={20} alt="Hurdle" />
              <button
                className="h-btn-link"
                style={{ color: 'var(--signal-mist)' }}
                onClick={onBackToPortfolio}
              >
                <ArrowLeft width={16} height={16} strokeWidth={1.5} />
                Portfolio
              </button>
              <span style={{ opacity: 0.45 }}>/</span>
              <span className="mono h-caption" style={{ color: 'var(--signal-mist)' }}>
                {meta.code}
              </span>
              {meta.icIssueKey && (
                <>
                  <span style={{ opacity: 0.45 }}>·</span>
                  <button
                    className="h-btn-link mono h-caption"
                    style={{ color: 'var(--signal-mist)' }}
                    onClick={() => openJiraIssue(meta.icIssueKey!)}
                  >
                    {meta.icIssueKey}
                    <ArrowUpRight width={16} height={16} strokeWidth={1.5} />
                  </button>
                </>
              )}
              {meta.confluencePageId && (
                <>
                  <span style={{ opacity: 0.45 }}>·</span>
                  <button
                    className="h-btn-link h-caption"
                    style={{ color: 'var(--signal-mist)' }}
                    onClick={() =>
                      openConfluencePage(meta.confluencePageId!, meta.confluenceSpaceKey)
                    }
                  >
                    <Page width={16} height={16} strokeWidth={1.5} />
                    Memo
                    <ArrowUpRight width={16} height={16} strokeWidth={1.5} />
                  </button>
                </>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <button
                className="h-btn h-btn-sm h-btn-hero-ghost"
                onClick={onAskRovo}
                disabled={busyAction !== null}
              >
                <ChatBubble width={16} height={16} strokeWidth={1.5} />
                Ask Hurdle in Rovo
              </button>
              <button
                className="h-btn h-btn-sm h-btn-hero-ghost"
                onClick={onSyncJira}
                disabled={busyAction !== null}
              >
                <Refresh width={16} height={16} strokeWidth={1.5} />
                {busyAction === 'syncJira' ? 'Refreshing...' : 'Refresh Jira'}
              </button>
              {confluenceAvailable && meta.confluencePageId && (
                <button
                  className="h-btn h-btn-sm h-btn-hero-ghost"
                  onClick={onPullConfluence}
                  disabled={busyAction !== null}
                >
                  {busyAction === 'pullConfluence' ? 'Reading...' : 'Re-read memo'}
                </button>
              )}
              <button
                className="h-btn h-btn-sm h-btn-hero-ghost"
                onClick={onMarkReview}
                disabled={busyAction !== null}
              >
                {busyAction === 'markReview' ? 'Saving...' : 'Mark review'}
              </button>
              <button
                className="h-btn h-btn-sm h-btn-hero-ghost"
                onClick={onToggleTheme}
                aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
                style={{ width: 32, padding: 0 }}
              >
                {theme === 'light' ? (
                  <HalfMoon width={16} height={16} strokeWidth={1.5} />
                ) : (
                  <SunLight width={16} height={16} strokeWidth={1.5} />
                )}
              </button>
            </div>
          </div>

          {/* Floating Liquid Glass Verdict Bar */}
          <GlassSurface variant="clear">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 24,
                flexWrap: 'wrap',
              }}
            >
              <div style={{ flex: 1, minWidth: 260 }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    flexWrap: 'wrap',
                    marginBottom: 8,
                  }}
                >
                  <h1 className="h-h1" style={{ margin: 0, color: 'var(--signal-mist)' }}>
                    {cleanTitle}
                  </h1>
                  <span
                    key={`gate-pill-${gateFlipKey}`}
                    className={`h-pill ${gClass} ${gateFlipKey > 0 ? 'h-gate-flip' : ''}`}
                  >
                    <span className="h-pill-dot" />
                    {gateLabel(activeResult.gateStatus)}
                  </span>
                  {hasActiveOverride && (
                    <span className="h-pill neutral">
                      <span className="h-pill-dot" />
                      Override active
                    </span>
                  )}
                  {isCalculatingPreview && (
                    <span className="h-pill neutral" role="status" aria-live="polite">
                      <span className="h-spinner-dot" aria-hidden="true" />
                      Running 5,000 scenarios...
                    </span>
                  )}
                  {!isCalculatingPreview && isPreviewing && (
                    <span className="h-pill neutral">
                      <span className="h-pill-dot" />
                      Shock preview
                    </span>
                  )}
                </div>

                <div
                  key={`gate-reason-${gateFlipKey}`}
                  className={`h-body ${gateFlipKey > 0 ? 'h-reason-reveal' : ''}`}
                  style={{ color: 'rgba(243, 245, 238, 0.92)' }}
                >
                  {formatShortVerdict(meta, activeResult, graph)}
                </div>
              </div>

              {latest.gateStatus === 'BLOCKED' && !isPreviewing && (
                <div style={{ flexShrink: 0 }}>
                  {hasActiveOverride ? (
                    <button
                      className="h-btn h-btn-sm h-btn-hero-ghost"
                      onClick={onClearOverride}
                      disabled={busyAction !== null}
                    >
                      Revoke override
                    </button>
                  ) : (
                    <button
                      className="h-btn h-btn-sm h-btn-hero-ghost"
                      onClick={onOpenOverride}
                      disabled={busyAction !== null}
                    >
                      Record override
                    </button>
                  )}
                </div>
              )}
            </div>
          </GlassSurface>
        </div>
      </div>

      {/* Public Filing Non-Affiliation Disclaimer */}
      {meta.disclaimer && (
        <div
          className="h-caption"
          style={{
            color: 'var(--text-subtle)',
            marginBottom: 12,
            padding: '8px 12px',
            border: '1px solid var(--border)',
            borderRadius: 6,
            background: 'var(--bg-subtle)',
          }}
        >
          {meta.disclaimer}
        </div>
      )}

      {/* Override Note (calm hairline card, zero colored left stripe) */}
      {hasActiveOverride && meta.activeOverride && !isPreviewing && (
        <div className="h-notice">
          <span>
            Override recorded: &ldquo;{meta.activeOverride.reason}&rdquo;. Approval is allowed until
            an input or diligence check changes.
          </span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div
        className="h-tabs"
        role="tablist"
        aria-label="Deal sections"
        onKeyDown={(e) => {
          const order: DealTab[] = ['overview', 'scenarios', 'post_close', 'changes', 'history'];
          const idx = order.indexOf(tab);
          if (e.key === 'ArrowRight') {
            e.preventDefault();
            setTab(order[(idx + 1) % order.length]);
          } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            setTab(order[(idx - 1 + order.length) % order.length]);
          }
        }}
      >
        <button
          id="tab-overview"
          role="tab"
          aria-selected={tab === 'overview'}
          aria-controls="panel-overview"
          className={`h-tab ${tab === 'overview' ? 'active' : ''}`}
          onClick={() => setTab('overview')}
        >
          Overview
        </button>
        <button
          id="tab-scenarios"
          role="tab"
          aria-selected={tab === 'scenarios'}
          aria-controls="panel-scenarios"
          className={`h-tab ${tab === 'scenarios' ? 'active' : ''}`}
          onClick={() => setTab('scenarios')}
        >
          Scenarios{activeShockList.length > 0 ? ` (${activeShockList.length})` : ''}
        </button>
        <button
          id="tab-post-close"
          role="tab"
          aria-selected={tab === 'post_close'}
          aria-controls="panel-post-close"
          className={`h-tab ${tab === 'post_close' ? 'active' : ''}`}
          onClick={() => setTab('post_close')}
        >
          Post-close ({(meta.postCloseMilestones ?? []).length})
        </button>
        <button
          id="tab-changes"
          role="tab"
          aria-selected={tab === 'changes'}
          aria-controls="panel-changes"
          className={`h-tab ${tab === 'changes' ? 'active' : ''}`}
          onClick={() => setTab('changes')}
        >
          Changes since last review
        </button>
        <button
          id="tab-history"
          role="tab"
          aria-selected={tab === 'history'}
          aria-controls="panel-history"
          className={`h-tab ${tab === 'history' ? 'active' : ''}`}
          onClick={() => setTab('history')}
        >
          History
        </button>
      </div>

      {/* TAB: OVERVIEW */}
      {tab === 'overview' && (
        <div id="panel-overview" role="tabpanel" aria-labelledby="tab-overview">
          {/* 3 Key Figures (large Geist Mono, plain labels underneath) */}
          <div className="h-metric-grid">
            <div className="h-metric-card">
              <div className="h-metric-value mono">
                <AnimatedNumber
                  value={activeResult.pHurdleMet}
                  format={(v) => `${Math.round(v * 100)}%`}
                />
              </div>
              <div className="h-metric-label">
                {acq ? 'Chance of clearing (NPV > 0)' : 'Chance of clearing'}
              </div>
              <div className="h-metric-sub mono">
                {probEst
                  ? `Model estimate · ${probEst.bandLowPct}% to ${probEst.bandHighPct}% range`
                  : `Below ${formatPct(meta.thresholds.minHurdleProbability, 0)} blocked · ${formatPct(meta.thresholds.driftHurdleProbability, 0)}+ clears`}
              </div>
            </div>

            <div className="h-metric-card">
              <div className="h-metric-value mono">
                <AnimatedNumber
                  value={activeResult.cvar5UpsidePct}
                  format={(v) => formatSignedPct(v, 1)}
                />
              </div>
              <div className="h-metric-label">
                <span className="h-tip" title={DOWNSIDE_CASE_TOOLTIP}>
                  Downside case
                </span>
              </div>
              <div className="h-metric-sub mono">
                {acq
                  ? `${formatSignedMoneyM(acq.cvar5NpvM, acq.currencySymbol)} · limit -${meta.thresholds.maxCvar5LossPct.toFixed(0)}%`
                  : `Limit -${meta.thresholds.maxCvar5LossPct.toFixed(0)}%`}
              </div>
            </div>

            <div className="h-metric-card">
              <div className="h-metric-value mono">
                {acq ? (
                  <span>{formatSignedMoneyM(acq.npvToAcquirerM, acq.currencySymbol)}</span>
                ) : (
                  <AnimatedNumber
                    value={activeResult.p50Price}
                    format={(v) => formatValuationMetric(v, graph.model.type, graph.model.currencySymbol)}
                  />
                )}
              </div>
              <div className="h-metric-label">
                {acq ? 'NPV to acquirer' : 'Median value'}
              </div>
              <div className="h-metric-sub mono">
                {acq ? (
                  <>
                    IRR{' '}
                    {acq.baseDealIrr !== null
                      ? `${(acq.baseDealIrr * 100).toFixed(1)}%`
                      : '--'}{' '}
                    vs {(acq.hurdleRate * 100).toFixed(1)}% hurdle
                  </>
                ) : (
                  <>
                    {formatSignedPct(activeResult.p50UpsidePct, 1)} vs{' '}
                    {formatValuationMetric(graph.model.currentPrice, graph.model.type, graph.model.currencySymbol)} offer
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Acquirer Corporate Finance Summary (NPV, IRR, Year-3 ROIC, Synergy Coverage, Optional EPS) */}
          {acq && (
            <div className="h-card-subtle" style={{ marginBottom: 20, padding: '14px 20px' }}>
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 20,
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  marginBottom: 8,
                }}
              >
                <div className="h-caption">
                  Total price paid:{' '}
                  <strong className="mono" style={{ color: 'var(--text)' }}>
                    {formatMoneyM(acq.totalPricePaidM, acq.currencySymbol)}
                  </strong>{' '}
                  (equity {formatMoneyM(acq.equityPurchasePriceM, acq.currencySymbol)}, net debt{' '}
                  {formatMoneyM(acq.netDebtAssumedM, acq.currencySymbol)}
                  {acq.transactionFeesM > 0
                    ? `, fees ${formatMoneyM(acq.transactionFeesM, acq.currencySymbol)}`
                    : ''}
                  )
                </div>
                <div className="h-caption">
                  Year-3 ROIC:{' '}
                  <strong className="mono" style={{ color: 'var(--text)' }}>
                    {(acq.year3Roic * 100).toFixed(1)}%
                  </strong>{' '}
                  vs WACC{' '}
                  <span className="mono">{(acq.wacc * 100).toFixed(1)}%</span>
                </div>
                {acq.epsAccretionY1Pct !== null && (
                  <div className="h-caption">
                    EPS impact:{' '}
                    <strong className="mono" style={{ color: 'var(--text)' }}>
                      Y1 {formatSignedPct(acq.epsAccretionY1Pct, 1)}
                      {acq.epsAccretionY2Pct !== null
                        ? `, Y2 ${formatSignedPct(acq.epsAccretionY2Pct, 1)}`
                        : ''}
                    </strong>
                  </div>
                )}
              </div>
              <div className="h-caption" style={{ color: 'var(--text-subtle)' }}>
                {acq.synergyCoverageSentence}
              </div>
            </div>
          )}

          {/* Single Hero Chart */}
          <OutcomeCurveChart
            result={activeResult}
            targetUpsidePct={meta.thresholds.targetUpsidePct}
            offerPrice={acq ? acq.totalPricePaidM : graph.model.currentPrice}
            modelType={graph.model.type}
            currencySymbol={graph.model.currencySymbol ?? '$'}
          />

          {/* "What has to be true" */}
          <div className="h-card" style={{ marginBottom: 24 }}>
            <div className="h-card-header">
              <div className="h-h3">What has to be true</div>
              {breakevens.length > 4 && (
                <button
                  className="h-btn h-btn-sm h-btn-subtle"
                  onClick={() => setShowAllDrivers((v) => !v)}
                >
                  {showAllDrivers ? 'Show top 4' : `Show all ${breakevens.length}`}
                </button>
              )}
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table className="h-table">
                <thead>
                  <tr>
                    <th>Condition</th>
                    <th>Source</th>
                    <th>Threshold</th>
                    <th>Status</th>
                    <th>Jira check</th>
                    <th style={{ textAlign: 'right' }}></th>
                  </tr>
                </thead>
                <tbody>
                  {visibleBreakevens.map((row) => {
                    const node = nodeByKey.get(row.nodeKey);
                    const driverSnap = driverSnapByKey.get(row.nodeKey);
                    const sentence = formatBreakevenSentence(row);
                    const isMet = row.failureMode !== 'needs_recovery';
                    const thresholdText = formatBreakevenThreshold(row);
                    const source = node?.source ?? {
                      kind: 'assumption' as const,
                      label: 'Assumption',
                    };

                    const rowFlashed = flashedBreakevenKeys.includes(row.nodeKey);

                    return (
                      <tr key={row.nodeKey} className={rowFlashed ? 'h-breakeven-alert' : undefined}>
                        <td style={{ maxWidth: 420 }}>
                          <div style={{ fontWeight: 500, color: 'var(--text)' }}>
                            {renderSentenceWithMonoNumbers(sentence)}
                          </div>
                          {driverSnap?.impactExplanation && (
                            <div
                              className="h-caption"
                              style={{ color: 'var(--text-subtle)', marginTop: 3 }}
                            >
                              {driverSnap.impactExplanation}
                            </div>
                          )}
                        </td>
                        <td style={{ whiteSpace: 'nowrap' }}>
                          <span
                            className="h-pill neutral"
                            title={source.citation ?? source.label}
                            style={
                              source.kind === 'assumption'
                                ? { border: '1px dashed var(--border-strong)', background: 'transparent' }
                                : undefined
                            }
                          >
                            {source.label}
                          </span>
                        </td>
                        <td className="mono" style={{ fontWeight: 500, whiteSpace: 'nowrap', color: 'var(--text)' }}>
                          {thresholdText}
                        </td>
                        <td style={{ whiteSpace: 'nowrap' }}>
                          <span className={`h-pill ${isMet ? 'cleared' : 'neutral'}`}>
                            <span className="h-pill-dot" />
                            {isMet ? 'Met' : 'Not met'}
                          </span>
                        </td>
                        <td>
                          {node && node.jiraBindings.length > 0 ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                              {node.jiraBindings.map((b) => (
                                <button
                                  key={b.issueKey}
                                  className={`h-jira-chip mono ${b.diligenceState}`}
                                  onClick={() => openJiraIssue(b.issueKey)}
                                  title={`${b.summary} (${b.statusName})`}
                                >
                                  <span className="h-pill-dot" />
                                  {b.issueKey} · {diligenceLabel(b.diligenceState)}
                                </button>
                              ))}
                            </div>
                          ) : null}
                        </td>
                        <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                          {node && (
                            <div style={{ display: 'inline-flex', gap: 4 }}>
                              <button
                                className="h-btn h-btn-sm h-btn-subtle"
                                onClick={() => onEditNode(node)}
                                aria-label={`Edit ${node.label}`}
                              >
                                <EditPencil width={16} height={16} strokeWidth={1.5} />
                              </button>
                              <button
                                className="h-btn h-btn-sm h-btn-subtle"
                                onClick={() => onAddDiligence(node)}
                                aria-label={`Add Jira check for ${node.label}`}
                              >
                                <Plus width={16} height={16} strokeWidth={1.5} />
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
          </div>

          {/* Point-in-time Historical Outcome & Interactive Timeline Replay */}
          {meta.whatHappenedNext && (
            <div className="h-card" style={{ marginBottom: 24 }}>
              <div className="h-card-header" style={{ padding: '14px 24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <div className="h-h3">What happened next</div>
                  <span className="h-pill neutral">
                    <span className="h-pill-dot" />
                    {meta.whatHappenedNext.outcomeLabel} ({meta.whatHappenedNext.dateLabel})
                  </span>
                </div>
                <button
                  type="button"
                  className="h-btn h-btn-sm h-btn-subtle"
                  onClick={() => openExternalUrl(meta.whatHappenedNext!.sourceUrl)}
                >
                  {meta.whatHappenedNext.sourceLabel}
                  <ArrowUpRight width={14} height={14} strokeWidth={1.5} />
                </button>
              </div>
              <div className="h-card-body" style={{ padding: '14px 24px 18px' }}>
                <div className="h-body" style={{ color: 'var(--text)', marginBottom: 8 }}>
                  {meta.whatHappenedNext.summary}
                </div>
                <div className="h-caption" style={{ color: 'var(--text-subtle)', marginBottom: meta.timelineReplay?.length ? 14 : 0 }}>
                  <strong>Point-in-time backtest:</strong> {meta.whatHappenedNext.backtestNote}
                </div>

                {meta.timelineReplay && meta.timelineReplay.length > 0 && (() => {
                  const activeStep =
                    meta.timelineReplay[Math.min(timelineIdx, meta.timelineReplay.length - 1)];
                  return (
                    <div
                      style={{
                        borderTop: '1px solid var(--border)',
                        paddingTop: 12,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 10,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                        <span className="h-caption" style={{ fontWeight: 600, color: 'var(--text)' }}>
                          Timeline replay (step through real public dates)
                        </span>
                        <span className="h-caption" style={{ color: 'var(--text-subtlest)' }}>
                          Ticket states change only on the date each event became public
                        </span>
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {meta.timelineReplay.map((pt, idx) => (
                          <button
                            key={`${pt.date}-${idx}`}
                            type="button"
                            className={`h-btn h-btn-sm ${idx === timelineIdx ? 'h-btn-primary' : ''}`}
                            onClick={() => setTimelineIdx(idx)}
                          >
                            <span className="mono">{pt.date}</span>
                            <span>·</span>
                            <span>{gateLabel(pt.gateStatus)}</span>
                          </button>
                        ))}
                      </div>
                      {activeStep && (
                        <div
                          style={{
                            padding: '10px 14px',
                            border: '1px solid var(--border)',
                            borderRadius: 6,
                            background: 'var(--bg-subtle)',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'flex-start',
                            gap: 12,
                            flexWrap: 'wrap',
                          }}
                        >
                          <div style={{ flex: 1, minWidth: 240 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                              <span className="mono h-caption" style={{ fontWeight: 600, color: 'var(--text)' }}>
                                {activeStep.date}
                              </span>
                              <span style={{ fontWeight: 600, color: 'var(--text)' }}>
                                {activeStep.title}
                              </span>
                              <span className={`h-pill ${gateClass(activeStep.gateStatus)}`}>
                                <span className="h-pill-dot" />
                                {gateLabel(activeStep.gateStatus)}
                              </span>
                              <span className="mono h-caption" style={{ color: 'var(--text-subtle)' }}>
                                {formatPct(activeStep.pHurdleMet, 0)} · {formatSignedPct(activeStep.cvar5UpsidePct, 1)}
                              </span>
                            </div>
                            <div className="h-caption" style={{ color: 'var(--text-subtle)' }}>
                              {activeStep.summary}
                            </div>
                          </div>
                          <button
                            type="button"
                            className="h-btn h-btn-sm h-btn-subtle"
                            onClick={() => openExternalUrl(activeStep.sourceUrl)}
                          >
                            {activeStep.sourceLabel}
                            <ArrowUpRight width={14} height={14} strokeWidth={1.5} />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            </div>
          )}

          {/* Default Committee Rules (Editable) */}
          <div className="h-card" style={{ marginBottom: 24 }}>
            <div className="h-card-header" style={{ padding: '14px 24px' }}>
              <div>
                <div className="h-h3">Default committee rules (editable)</div>
                <div className="h-caption" style={{ color: 'var(--text-subtle)', marginTop: 2 }}>
                  Every rule can be changed per deal or committee; changes re-run the gate and record a new snapshot.
                </div>
              </div>
              {onUpdateThresholds && (
                <button
                  type="button"
                  className="h-btn h-btn-sm"
                  disabled={busyAction !== null}
                  onClick={() => setEditingRules((v) => !v)}
                >
                  <EditPencil width={14} height={14} strokeWidth={1.5} />
                  {editingRules ? 'Cancel' : 'Edit rules'}
                </button>
              )}
            </div>
            <div className="h-card-body" style={{ padding: '12px 24px 18px' }}>
              {editingRules && onUpdateThresholds ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                      gap: 12,
                    }}
                  >
                    <div>
                      <label htmlFor="rule-min-prob" className="h-label">
                        Blocked below (%)
                      </label>
                      <input
                        id="rule-min-prob"
                        type="number"
                        className="h-input mono"
                        min={10}
                        max={95}
                        value={ruleMinProb}
                        onChange={(e) => setRuleMinProb(e.target.value)}
                      />
                    </div>
                    <div>
                      <label htmlFor="rule-clear-prob" className="h-label">
                        Clears at or above (%)
                      </label>
                      <input
                        id="rule-clear-prob"
                        type="number"
                        className="h-input mono"
                        min={15}
                        max={99}
                        value={ruleClearProb}
                        onChange={(e) => setRuleClearProb(e.target.value)}
                      />
                    </div>
                    <div>
                      <label htmlFor="rule-max-cvar" className="h-label">
                        Downside limit (% loss)
                      </label>
                      <input
                        id="rule-max-cvar"
                        type="number"
                        className="h-input mono"
                        min={5}
                        max={80}
                        value={ruleMaxCvar}
                        onChange={(e) => setRuleMaxCvar(e.target.value)}
                      />
                    </div>
                    <div>
                      <label htmlFor="rule-min-roic" className="h-label">
                        Min Y3 ROIC spread (bps, optional)
                      </label>
                      <input
                        id="rule-min-roic"
                        type="number"
                        className="h-input mono"
                        placeholder="Off"
                        value={ruleMinRoic}
                        onChange={(e) => setRuleMinRoic(e.target.value)}
                      />
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                    <button
                      type="button"
                      className="h-btn h-btn-sm"
                      onClick={() => setEditingRules(false)}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="h-btn h-btn-sm h-btn-primary"
                      disabled={busyAction !== null}
                      onClick={() => {
                        const minP = Number(ruleMinProb) / 100;
                        const clearP = Number(ruleClearProb) / 100;
                        const maxC = Number(ruleMaxCvar);
                        const minR = ruleMinRoic.trim() === '' ? null : Number(ruleMinRoic);
                        onUpdateThresholds({
                          minHurdleProbability: Number.isFinite(minP) ? minP : undefined,
                          driftHurdleProbability: Number.isFinite(clearP) ? clearP : undefined,
                          maxCvar5LossPct: Number.isFinite(maxC) ? maxC : undefined,
                          minRoicSpreadBps:
                            minR === null ? null : Number.isFinite(minR) ? minR : undefined,
                        });
                        setEditingRules(false);
                      }}
                    >
                      Save rules &amp; re-evaluate
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                    gap: 14,
                  }}
                >
                  <div>
                    <div className="h-caption" style={{ fontWeight: 600, color: 'var(--text)' }}>
                      Chance of clearing:{' '}
                      <span className="mono">
                        &ge; {formatPct(meta.thresholds.driftHurdleProbability, 0)}
                      </span>{' '}
                      Clears ·{' '}
                      <span className="mono">
                        &lt; {formatPct(meta.thresholds.minHurdleProbability, 0)}
                      </span>{' '}
                      Blocked
                    </div>
                    <div className="h-caption" style={{ color: 'var(--text-subtle)', marginTop: 2 }}>
                      Below 50% destroys value in the median scenario; 50% to 70% triggers committee review; 70%+ meets institutional capital-allocation standards (Brealey, Myers &amp; Allen; Koller et al., <em>Valuation</em>).
                    </div>
                  </div>
                  <div>
                    <div className="h-caption" style={{ fontWeight: 600, color: 'var(--text)' }}>
                      Downside case limit (CVaR 5%):{' '}
                      <span className="mono">
                        -{meta.thresholds.maxCvar5LossPct.toFixed(0)}%
                      </span>{' '}
                      of price paid
                    </div>
                    <div className="h-caption" style={{ color: 'var(--text-subtle)', marginTop: 2 }}>
                      Protects acquirer balance-sheet capacity against catastrophic write-downs exceeding half the capital deployed while allowing normal fair-value industry volatility (Damodaran; Rockafellar &amp; Uryasev, 2000).
                    </div>
                  </div>
                  <div>
                    <div className="h-caption" style={{ fontWeight: 600, color: 'var(--text)' }}>
                      Critical diligence checks: <span className="mono">0</span> open flagged
                    </div>
                    <div className="h-caption" style={{ color: 'var(--text-subtle)', marginTop: 2 }}>
                      Prevents committee sign-off while a material regulatory, legal, or accounting check remains unresolved (<em>Akorn v. Fresenius</em>, Del. Ch. 2018).
                    </div>
                  </div>
                  <div>
                    <div className="h-caption" style={{ fontWeight: 600, color: 'var(--text)' }}>
                      Year-3 ROIC vs WACC:{' '}
                      <span className="mono">
                        {meta.thresholds.minRoicSpreadBps !== undefined
                          ? `>= ${meta.thresholds.minRoicSpreadBps} bps`
                          : 'Advisory (optional)'}
                      </span>
                    </div>
                    <div className="h-caption" style={{ color: 'var(--text-subtle)', marginTop: 2 }}>
                      Checks whether operating returns beat cost of capital once integration stabilizes (Koller et al., <em>Valuation</em>).
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Single Progressive Disclosure: "Show the math" */}
          <div className="h-card-subtle">
            <div
              className="h-card-header"
              style={{
                padding: '12px 24px',
                borderBottom: showMath ? '1px solid var(--border)' : 'none',
              }}
            >
              <span className="h-body" style={{ fontWeight: 500 }}>
                Methodology and verification
              </span>
              <button
                className="h-btn h-btn-sm"
                onClick={() => setShowMath((v) => !v)}
              >
                {showMath ? 'Hide the math' : 'Show the math'}
                {showMath ? (
                  <NavArrowUp width={16} height={16} strokeWidth={1.5} />
                ) : (
                  <NavArrowDown width={16} height={16} strokeWidth={1.5} />
                )}
              </button>
            </div>

            {showMath && (
              <div
                className="h-card-body"
                style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
              >
                <div className="h-body" style={{ color: 'var(--text)' }}>
                  Runs{' '}
                  <span className="mono">{activeResult.trials.toLocaleString()}</span> correlated
                  Multivariate Student-t scenarios (df=
                  <span className="mono">{activeResult.degreesOfFreedom}</span>, Mulberry32 seed{' '}
                  <span className="mono">{activeResult.seed}</span>, Cholesky factor{' '}
                  {activeResult.matrixRepaired ? 'with PSD repair' : 'exact PSD'}).
                  {probEst && (
                    <>
                      {' '}
                      Exact simulated pass rate:{' '}
                      <span className="mono" style={{ fontWeight: 600 }}>
                        {probEst.exactPct.toFixed(1)}%
                      </span>{' '}
                      (Monte Carlo SE +/-
                      <span className="mono">{probEst.standardErrorPct.toFixed(2)}%</span>).
                    </>
                  )}
                  {uncorr && (
                    <>
                      {' '}
                      <strong>Correlations off check:</strong> {uncorr.summarySentence}
                    </>
                  )}
                  {fatTailGapPp !== null && (
                    <>
                      {' '}
                      Compared against an independent normal curve (
                      <span className="mono">
                        {formatSignedPct(activeResult.naiveNormalCvar5UpsidePct!, 1)}
                      </span>
                      ), correlated fat tails widen worst-5% downside by{' '}
                      <span className="mono" style={{ fontWeight: 600 }}>
                        {fatTailGapPp.toFixed(1)} points
                      </span>
                      .
                    </>
                  )}
                  <div className="h-caption" style={{ color: 'var(--text-subtle)', marginTop: 8 }}>
                    Industry defaults grounded in Aswath Damodaran, NYU Stern (January 2026 datasets).
                    Gate band: below {formatPct(meta.thresholds.minHurdleProbability, 0)} Blocked,{' '}
                    {formatPct(meta.thresholds.minHurdleProbability, 0)} to{' '}
                    {formatPct(meta.thresholds.driftHurdleProbability, 0)} At risk,{' '}
                    {formatPct(meta.thresholds.driftHurdleProbability, 0)}+ Clears hurdle.
                  </div>{' '}
                  Single-driver breakevens solve with Common Random Numbers bisection while holding
                  other inputs fixed.
                </div>

                <div>
                  <div
                    className="h-caption"
                    style={{ fontWeight: 600, color: 'var(--text-subtle)', marginBottom: 8 }}
                  >
                    Driver correlations
                  </div>
                  <ul
                    className="h-body"
                    style={{
                      margin: 0,
                      paddingLeft: 20,
                      color: 'var(--text-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                    }}
                  >
                    {graph.correlations.map((c, idx) => (
                      <li key={idx}>
                        {c.rationale}{' '}
                        <span className="mono h-caption">
                          ({c.fromKey} / {c.toKey}: {c.rho >= 0 ? '+' : ''}
                          {c.rho.toFixed(2)})
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div style={{ overflowX: 'auto' }}>
                  <div
                    className="h-caption"
                    style={{ fontWeight: 600, color: 'var(--text-subtle)', marginBottom: 8 }}
                  >
                    Correlation matrix
                  </div>
                  <table className="h-matrix mono">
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

                <div
                  className="h-caption"
                  style={{
                    color: 'var(--text-subtle)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 8,
                    paddingTop: 8,
                    borderTop: '1px solid var(--border)',
                  }}
                >
                  <span>
                    Audit hash{' '}
                    <span className="mono">{headAudit?.hash.slice(0, 16) ?? 'pending'}</span> ·
                    Rovo and MCP actions read these exact numbers.
                  </span>
                  <button
                    className="h-btn h-btn-sm"
                    onClick={onVerifyAudit}
                    disabled={busyAction !== null}
                  >
                    <ShieldCheck width={16} height={16} strokeWidth={1.5} />
                    {auditCheck
                      ? auditCheck.valid
                        ? 'Chain verified'
                        : 'Verification failed'
                      : 'Verify hash chain'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: SCENARIOS */}
      {tab === 'scenarios' && (
        <div className="h-scenario-grid">
          {/* Scenario Control Rail with Signal Green + Glisse header */}
          <div className="h-card" style={{ overflow: 'hidden' }}>
            <div
              style={{
                position: 'relative',
                padding: 16,
                backgroundImage: `url(${signalBg})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                borderBottom: '1px solid var(--border)',
              }}
            >
              <GlassSurface
                variant="clear"
                style={{
                  padding: '12px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                }}
              >
                <span className="h-body" style={{ fontWeight: 600, color: 'var(--signal-mist)' }}>
                  Stress scenarios
                </span>
                {isCalculatingPreview ? (
                  <span
                    className="h-pill neutral"
                    role="status"
                    aria-live="polite"
                    style={{ background: 'rgba(243, 245, 238, 0.94)', color: '#0F2410' }}
                  >
                    <span className="h-spinner-dot" aria-hidden="true" />
                    Running 5,000...
                  </span>
                ) : (
                  activeShockList.length > 0 && (
                    <button
                      className="h-btn h-btn-sm h-btn-hero-ghost"
                      onClick={onResetSliders}
                      style={{ height: 28, padding: '0 8px' }}
                    >
                      <Undo width={16} height={16} strokeWidth={1.5} />
                      Reset
                    </button>
                  )
                )}
              </GlassSurface>
            </div>

            <div className="h-card-body" style={{ padding: 20 }}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 8,
                  marginBottom: 20,
                }}
              >
                {presets.map((p) => (
                  <button
                    key={p.id}
                    className="h-btn h-btn-sm"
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
                  <div key={node.key} style={{ marginBottom: 16 }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: 8,
                        marginBottom: 4,
                      }}
                    >
                      <span className="h-caption" style={{ fontWeight: 500 }}>
                        {node.label}
                      </span>
                      <span
                        className="mono h-caption"
                        style={{
                          fontWeight: 600,
                          color: moved ? 'var(--brand-fg)' : 'var(--text-subtlest)',
                        }}
                      >
                        {moved ? cfg.formatDelta(cur) : 'Base'}
                      </span>
                    </div>
                    <input
                      type="range"
                      className="h-range"
                      min={cfg.minDelta}
                      max={cfg.maxDelta}
                      step={cfg.step}
                      value={cur}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (Math.abs(v) < 1e-9) {
                          onChangeShock(null, node.key);
                        } else {
                          onChangeShock(
                            { nodeKey: node.key, delta: v, mode: cfg.mode },
                            node.key,
                          );
                        }
                      }}
                    />
                  </div>
                );
              })}

              <div
                style={{
                  borderTop: '1px solid var(--border)',
                  paddingTop: 16,
                  marginTop: 16,
                }}
              >
                <div className="h-field">
                  <label>Scenario note</label>
                  <input
                    className="h-input"
                    value={scenarioNote}
                    onChange={(e) => setScenarioNote(e.target.value)}
                    placeholder="Q1 FX desk downside check"
                  />
                </div>
                {meta.icIssueKey && (
                  <label
                    className="h-caption"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      marginBottom: 16,
                      color: 'var(--text-subtle)',
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={postComment}
                      onChange={(e) => setPostComment(e.target.checked)}
                    />
                    Post gate note to <span className="mono">{meta.icIssueKey}</span>
                  </label>
                )}
                <button
                  className="h-btn h-btn-primary"
                  style={{ width: '100%' }}
                  disabled={busyAction !== null}
                  onClick={() => {
                    onCommitScenario(scenarioNote.trim(), postComment);
                    setScenarioNote('');
                  }}
                >
                  {busyAction === 'commitShock' ? 'Saving...' : 'Save scenario'}
                </button>
              </div>
            </div>
          </div>

          {/* Right: Live Comparison + Morphing Outcome Curve */}
          <div>
            <div className="h-metric-grid">
              <div className="h-metric-card">
                <div className="h-metric-value mono">
                  <AnimatedNumber
                    value={activeResult.pHurdleMet}
                    format={(v) => formatPct(v, 0)}
                  />
                </div>
                <div className="h-metric-label">Chance of clearing</div>
                <div className="h-metric-sub mono">
                  Baseline {formatPct(latest.pHurdleMet, 0)}
                </div>
              </div>

              <div className="h-metric-card">
                <div className="h-metric-value mono">
                  <AnimatedNumber
                    value={activeResult.cvar5UpsidePct}
                    format={(v) => formatSignedPct(v, 1)}
                  />
                </div>
                <div className="h-metric-label">
                  <span className="h-tip" title={DOWNSIDE_CASE_TOOLTIP}>
                    Downside case
                  </span>
                </div>
                <div className="h-metric-sub mono">
                  Baseline {formatSignedPct(latest.cvar5UpsidePct, 1)}
                </div>
              </div>

              <div className="h-metric-card">
                <div className="h-metric-value mono">
                  {acq ? (
                    <span>{formatSignedMoneyM(acq.npvToAcquirerM, acq.currencySymbol)}</span>
                  ) : (
                    <AnimatedNumber
                      value={activeResult.p50Price}
                      format={(v) =>
                        formatValuationMetric(v, graph.model.type, graph.model.currencySymbol)
                      }
                    />
                  )}
                </div>
                <div className="h-metric-label">{acq ? 'NPV to acquirer' : 'Median value'}</div>
                <div className="h-metric-sub mono">
                  Baseline{' '}
                  {latest.acquirerMetrics
                    ? formatSignedMoneyM(
                        latest.acquirerMetrics.npvToAcquirerM,
                        latest.acquirerMetrics.currencySymbol,
                      )
                    : formatValuationMetric(
                        latest.p50Price,
                        graph.model.type,
                        graph.model.currencySymbol,
                      )}
                </div>
              </div>
            </div>

            <OutcomeCurveChart
              result={activeResult}
              targetUpsidePct={meta.thresholds.targetUpsidePct}
              offerPrice={acq ? acq.totalPricePaidM : graph.model.currentPrice}
              modelType={graph.model.type}
              currencySymbol={graph.model.currencySymbol ?? '$'}
            />
          </div>
        </div>
      )}

      {/* TAB: POST-CLOSE THESIS TRACKING (PROMISED VS DELIVERED) */}
      {tab === 'post_close' && (() => {
        const milestones = meta.postCloseMilestones ?? [];
        const ccy = graph.model.currencySymbol ?? '$';
        const totalPromised = milestones.reduce((sum, m) => sum + m.promisedAmountM, 0);
        const totalDelivered = milestones.reduce((sum, m) => sum + m.deliveredAmountM, 0);
        const pctDelivered =
          totalPromised > 0 ? Math.min(100, Math.round((totalDelivered / totalPromised) * 100)) : 0;

        return (
          <div className="h-card">
            <div className="h-card-header">
              <div>
                <div className="h-h3">Post-approval tracking: promised vs delivered</div>
                <div className="h-caption" style={{ color: 'var(--text-subtle)', marginTop: 2 }}>
                  Track synergies and integration milestones against Jira delivery tickets after approval.
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {meta.decisionRecordPageId && (
                  <button
                    type="button"
                    className="h-btn h-btn-sm"
                    onClick={() =>
                      openConfluencePage(meta.decisionRecordPageId!, meta.confluenceSpaceKey)
                    }
                  >
                    <Page width={16} height={16} strokeWidth={1.5} />
                    Decision record
                    <ArrowUpRight width={14} height={14} strokeWidth={1.5} />
                  </button>
                )}
                {onSyncMilestones && milestones.length > 0 && (
                  <button
                    type="button"
                    className="h-btn h-btn-sm"
                    disabled={busyAction !== null}
                    onClick={onSyncMilestones}
                  >
                    <Refresh width={16} height={16} strokeWidth={1.5} />
                    Sync Jira tickets
                  </button>
                )}
              </div>
            </div>

            <div className="h-card-body">
              <div className="h-metric-grid" style={{ marginBottom: 20 }}>
                <div className="h-metric-card">
                  <div className="h-metric-value mono" style={{ fontSize: 25 }}>
                    {formatMoneyM(totalPromised, ccy)}
                  </div>
                  <div className="h-metric-label">Promised synergies &amp; targets</div>
                </div>
                <div className="h-metric-card">
                  <div className="h-metric-value mono" style={{ fontSize: 25 }}>
                    {formatMoneyM(totalDelivered, ccy)}
                  </div>
                  <div className="h-metric-label">Delivered to date</div>
                </div>
                <div className="h-metric-card">
                  <div className="h-metric-value mono" style={{ fontSize: 25 }}>
                    {pctDelivered}%
                  </div>
                  <div className="h-metric-label">Delivery progress</div>
                </div>
              </div>

              {milestones.length > 0 ? (
                <div style={{ overflowX: 'auto', marginBottom: 20 }}>
                  <table className="h-table">
                    <thead>
                      <tr>
                        <th>Milestone</th>
                        <th>Target</th>
                        <th>Promised</th>
                        <th>Delivered</th>
                        <th>Status</th>
                        <th>Jira ticket</th>
                      </tr>
                    </thead>
                    <tbody>
                      {milestones.map((m) => (
                        <tr key={m.id}>
                          <td>
                            <div style={{ fontWeight: 500, color: 'var(--text)' }}>{m.title}</div>
                            {m.notes && (
                              <div className="h-caption" style={{ color: 'var(--text-subtlest)' }}>
                                {m.notes}
                              </div>
                            )}
                          </td>
                          <td className="mono">{m.targetDate}</td>
                          <td className="mono">{formatMoneyM(m.promisedAmountM, ccy)}</td>
                          <td className="mono" style={{ fontWeight: 600 }}>
                            {formatMoneyM(m.deliveredAmountM, ccy)}
                          </td>
                          <td>
                            <span
                              className={`h-pill ${
                                m.status === 'delivered' || m.status === 'on_track'
                                  ? 'cleared'
                                  : m.status === 'at_risk'
                                    ? 'drift'
                                    : 'blocked'
                              }`}
                            >
                              <span className="h-pill-dot" />
                              {m.status === 'delivered'
                                ? 'Delivered'
                                : m.status === 'on_track'
                                  ? 'On track'
                                  : m.status === 'at_risk'
                                    ? 'At risk'
                                    : 'Behind'}
                            </span>
                          </td>
                          <td>
                            {m.jiraIssueKey ? (
                              <button
                                type="button"
                                className="h-jira-chip mono"
                                onClick={() => openJiraIssue(m.jiraIssueKey!)}
                              >
                                {m.jiraIssueKey}
                                {m.jiraStatusName ? ` · ${m.jiraStatusName}` : ''}
                                <ArrowUpRight width={14} height={14} strokeWidth={1.5} />
                              </button>
                            ) : (
                              <span className="h-caption" style={{ color: 'var(--text-subtlest)' }}>
                                Unlinked
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="h-body" style={{ color: 'var(--text-subtle)', marginBottom: 16 }}>
                  No post-close milestones recorded yet. Add your promised synergies below and link
                  them to Jira integration tickets.
                </div>
              )}

              {onSaveMilestone && (
                <form
                  className="h-card-subtle"
                  style={{ padding: 16 }}
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!msTitle.trim()) return;
                    onSaveMilestone({
                      title: msTitle.trim(),
                      category: msCategory,
                      promisedAmountM: Number(msPromised) || 0,
                      deliveredAmountM: Number(msDelivered) || 0,
                      targetDate: msTarget.trim() || 'Year 1',
                      status:
                        Number(msDelivered) >= Number(msPromised) && Number(msPromised) > 0
                          ? 'delivered'
                          : 'on_track',
                      createJiraTicket: msCreateJira,
                    });
                    setMsTitle('');
                  }}
                >
                  <div className="h-body" style={{ fontWeight: 600, marginBottom: 10 }}>
                    Add post-close synergy or integration milestone
                  </div>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr',
                      gap: 10,
                      marginBottom: 10,
                    }}
                  >
                    <input
                      className="h-input"
                      aria-label="Milestone title"
                      placeholder="Milestone (e.g. Cloud platform migration)"
                      value={msTitle}
                      onChange={(e) => setMsTitle(e.target.value)}
                      required
                    />
                    <select
                      className="h-select"
                      aria-label="Milestone category"
                      value={msCategory}
                      onChange={(e) =>
                        setMsCategory(e.target.value as PostCloseMilestone['category'])
                      }
                    >
                      <option value="cost_synergy">Cost synergy</option>
                      <option value="revenue_synergy">Revenue synergy</option>
                      <option value="integration">Integration</option>
                      <option value="financial_target">EBITDA target</option>
                    </select>
                    <input
                      className="h-input mono"
                      aria-label="Promised amount in millions"
                      type="number"
                      min="0"
                      placeholder="Promised ($M)"
                      value={msPromised}
                      onChange={(e) => setMsPromised(e.target.value)}
                    />
                    <input
                      className="h-input mono"
                      aria-label="Delivered amount in millions"
                      type="number"
                      min="0"
                      placeholder="Delivered ($M)"
                      value={msDelivered}
                      onChange={(e) => setMsDelivered(e.target.value)}
                    />
                    <input
                      className="h-input"
                      aria-label="Target timeline"
                      placeholder="Target (Year 1)"
                      value={msTarget}
                      onChange={(e) => setMsTarget(e.target.value)}
                    />
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: 10,
                    }}
                  >
                    <label
                      className="h-caption"
                      style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}
                    >
                      <input
                        type="checkbox"
                        checked={msCreateJira}
                        onChange={(e) => setMsCreateJira(e.target.checked)}
                      />
                      Create linked Jira integration ticket in {meta.projectKey}
                    </label>
                    <button
                      type="submit"
                      className="h-btn h-btn-sm h-btn-primary"
                      disabled={busyAction !== null || !msTitle.trim()}
                    >
                      <Plus width={14} height={14} strokeWidth={1.5} />
                      Save milestone
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        );
      })()}

      {/* TAB: CHANGES SINCE LAST REVIEW */}
      {tab === 'changes' && (
        <div className="h-card">
          <div className="h-card-header">
            <div>
              <div className="h-h3">Changes since last committee review</div>
              <div className="h-caption" style={{ color: 'var(--text-subtle)', marginTop: 4 }}>
                {reviewDiff
                  ? `Compared against ${reviewDiff.fromSnapshot.reviewLabel ?? formatShortTimestamp(reviewDiff.fromSnapshot.timestamp)}.`
                  : 'No committee review baseline recorded yet.'}
              </div>
            </div>
            <button
              className="h-btn h-btn-sm"
              onClick={onMarkReview}
              disabled={busyAction !== null}
            >
              Mark current state as review
            </button>
          </div>

          <div className="h-card-body">
            {reviewDiff ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                <div className="h-body">{reviewDiff.plainSummary}</div>

                <div className="h-metric-grid" style={{ marginBottom: 0 }}>
                  <div className="h-metric-card">
                    <div className="h-h2" style={{ marginBottom: 4 }}>
                      {reviewDiff.gateTransition}
                    </div>
                    <div className="h-metric-label">Gate transition</div>
                  </div>
                  <div className="h-metric-card">
                    <div className="h-metric-value mono" style={{ fontSize: 25 }}>
                      {reviewDiff.pHurdleDeltaPp >= 0 ? '+' : ''}
                      {reviewDiff.pHurdleDeltaPp.toFixed(1)} pts
                    </div>
                    <div className="h-metric-label">Chance of clearing delta</div>
                  </div>
                  <div className="h-metric-card">
                    <div className="h-metric-value mono" style={{ fontSize: 25 }}>
                      {reviewDiff.cvar5DeltaPp >= 0 ? '+' : ''}
                      {reviewDiff.cvar5DeltaPp.toFixed(1)} pts
                    </div>
                    <div className="h-metric-label">
                      <span className="h-tip" title={DOWNSIDE_CASE_TOOLTIP}>
                        Downside case delta
                      </span>
                    </div>
                  </div>
                </div>

                {reviewDiff.jiraChanges.length > 0 && (
                  <div>
                    <div className="h-body" style={{ fontWeight: 600, marginBottom: 8 }}>
                      Diligence ticket changes
                    </div>
                    <ul className="h-body" style={{ margin: 0, paddingLeft: 20 }}>
                      {reviewDiff.jiraChanges.map((j) => (
                        <li key={j.issueKey}>
                          <span className="mono">{j.issueKey}</span>:{' '}
                          {j.before ? diligenceLabel(j.before) : 'New'} to{' '}
                          <strong>{j.after ? diligenceLabel(j.after) : 'Removed'}</strong>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {reviewDiff.driverChanges.length > 0 && (
                  <div style={{ overflowX: 'auto' }}>
                    <div className="h-body" style={{ fontWeight: 600, marginBottom: 8 }}>
                      Driver changes
                    </div>
                    <table className="h-table">
                      <thead>
                        <tr>
                          <th>Driver</th>
                          <th>Previous</th>
                          <th>Current</th>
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
              <div className="h-body" style={{ color: 'var(--text-subtle)' }}>
                Record a committee review baseline to track input and diligence changes between
                meetings.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: HISTORY */}
      {tab === 'history' && (
        <div className="h-card">
          <div className="h-card-header">
            <div>
              <div className="h-h3">Audit history</div>
              <div className="h-caption" style={{ color: 'var(--text-subtle)', marginTop: 2 }}>
                Tamper-evident history (cannot be edited)
              </div>
            </div>
            <button
              className="h-btn h-btn-sm"
              onClick={onVerifyAudit}
              disabled={busyAction !== null}
            >
              <CheckCircle width={16} height={16} strokeWidth={1.5} />
              {auditCheck
                ? auditCheck.valid
                  ? 'History verified'
                  : 'Tampering detected'
                : 'Verify integrity'}
            </button>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table className="h-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Gate</th>
                  <th>Chance</th>
                  <th>
                    <span className="h-tip" title={DOWNSIDE_CASE_TOOLTIP}>
                      Downside case
                    </span>
                  </th>
                  <th>Summary</th>
                </tr>
              </thead>
              <tbody>
                {[...auditTrail].reverse().map((snap) => (
                  <tr key={snap.id}>
                    <td className="mono h-caption" style={{ whiteSpace: 'nowrap' }}>
                      {formatShortTimestamp(snap.timestamp)}
                    </td>
                    <td>
                      <span className={`h-pill ${gateClass(snap.gateStatus)}`}>
                        <span className="h-pill-dot" />
                        {gateLabel(snap.gateStatus)}
                      </span>
                    </td>
                    <td className="mono">{formatPct(snap.pHurdleMet, 0)}</td>
                    <td className="mono">{formatSignedPct(snap.cvar5UpsidePct, 1)}</td>
                    <td className="h-body" style={{ color: 'var(--text-subtle)' }}>
                      {snap.summary}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="h-footer">
        <span>
          All calculations stay inside your Atlassian site.
        </span>
        <span className="mono">
          Updated {formatShortTimestamp(meta.updatedAt)}
        </span>
      </div>
    </div>
  );
};

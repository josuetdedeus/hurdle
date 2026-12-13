import React, { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  ChatBubble,
  HalfMoon,
  NavArrowDown,
  NavArrowUp,
  Plus,
  Settings,
  SunLight,
  Trash,
} from 'iconoir-react';
import {
  openExternalUrl,
  openJiraIssue,
  openJiraJql,
  openJiraWorkflowSettings,
} from '../api';
import signalBg from '../brand/signal-bg.jpg';
import {
  DOWNSIDE_CASE_TOOLTIP,
  formatPct,
  formatPrimaryReason,
  formatSignedPct,
  gateClass,
  gateLabel,
} from '../format';
import type {
  SiteProject,
  ThesisSummaryItem,
  ValidatorHeartbeat,
} from '../types';
import { BrandAsset } from './BrandAssets';
import { CornerCrosshairs } from './CornerCrosshairs';
import { GlassSurface } from './GlassSurface';

interface PortfolioViewProps {
  deals: ThesisSummaryItem[];
  projects: SiteProject[];
  defaultProjectKey?: string;
  validatorHeartbeat?: ValidatorHeartbeat | null;
  theme: 'light' | 'dark';
  busyAction: string | null;
  onSelectDeal: (dealId: string) => void;
  onOpenNewDeal: () => void;
  onSeedDemo?: () => void;
  onResetDemo: () => void;
  onDeleteDeal?: (dealId: string, deleteJiraIssue: boolean) => void;
  onAskRovo: () => void;
  onToggleTheme: () => void;
  onToggleAutoRevert?: (enabled: boolean) => void;
}

export const PortfolioView: React.FC<PortfolioViewProps> = ({
  deals,
  projects,
  defaultProjectKey,
  validatorHeartbeat,
  theme,
  busyAction,
  onSelectDeal,
  onOpenNewDeal,
  onSeedDemo,
  onResetDemo,
  onDeleteDeal,
  onAskRovo,
  onToggleTheme,
  onToggleAutoRevert,
}) => {
  const [showSetup, setShowSetup] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [pendingDeleteDeal, setPendingDeleteDeal] = useState<ThesisSummaryItem | null>(null);
  const [deleteLinkedTicket, setDeleteLinkedTicket] = useState(false);

  useEffect(() => {
    if (!showResetConfirm && !pendingDeleteDeal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setShowResetConfirm(false);
        setPendingDeleteDeal(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showResetConfirm, pendingDeleteDeal]);
  const [dismissedGuide, setDismissedGuide] = useState(() => {
    try {
      return typeof window !== 'undefined' && window.localStorage.getItem('hurdle_quickstart_done') === '1';
    } catch {
      return false;
    }
  });
  const projectKey = defaultProjectKey ?? deals[0]?.projectKey ?? projects[0]?.key ?? 'KAN';
  const autoRevertOn = deals.some((d) => d.autoRevertEnabled !== false);
  const firstBlockedDeal = deals
    .filter((d) => d.gateStatus === 'BLOCKED')
    .slice()
    .sort((a, b) => a.pHurdleMet - b.pHurdleMet)[0];

  useEffect(() => {
    if (validatorHeartbeat) {
      setShowSetup(false);
    }
  }, [validatorHeartbeat]);

  const clearedCount = deals.filter((d) => d.gateStatus === 'CLEARED').length;
  const driftCount = deals.filter((d) => d.gateStatus === 'DRIFT').length;
  const blockedCount = deals.filter((d) => d.gateStatus === 'BLOCKED').length;
  const hasDemo = deals.some((d) => d.isDemo);

  const [portfolioTab, setPortfolioTab] = useState<'deals' | 'backtest'>('deals');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'CLEARED' | 'DRIFT' | 'BLOCKED'>('ALL');
  const [regionFilter, setRegionFilter] = useState<string>('ALL');
  const [outcomeFilter, setOutcomeFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'default' | 'chance_desc' | 'chance_asc' | 'downside_asc' | 'title'>('default');

  const backtestDeals = deals.filter((d) => Boolean(d.whatHappenedNext));
  const isEarlyDeal = (d: ThesisSummaryItem) =>
    d.whatHappenedNext?.backtestAlignment === 'early_to_call';
  const isBadOutcome = (d: ThesisSummaryItem) =>
    !isEarlyDeal(d) &&
    (d.outcomeCategory === 'closed_impaired' ||
      d.outcomeCategory === 'blocked_or_terminated' ||
      d.code === 'NSC-USS');
  const isGoodOutcome = (d: ThesisSummaryItem) => !isEarlyDeal(d) && !isBadOutcome(d);

  const resolvedBacktest = backtestDeals.filter((d) => !isEarlyDeal(d));
  const blockedFailedCount = resolvedBacktest.filter(
    (d) => d.gateStatus === 'BLOCKED' && isBadOutcome(d),
  ).length;
  const timelineWarnedFailedCount = resolvedBacktest.filter(
    (d) =>
      d.gateStatus !== 'BLOCKED' &&
      isBadOutcome(d) &&
      (d.timelineReplay ?? []).some((pt) => pt.gateStatus === 'BLOCKED'),
  ).length;
  const totalBadResolved = resolvedBacktest.filter((d) => isBadOutcome(d)).length;
  const blockedWorkedCount = resolvedBacktest.filter(
    (d) => d.gateStatus === 'BLOCKED' && isGoodOutcome(d),
  ).length;
  const clearedOrAtRiskWorkedCount = resolvedBacktest.filter(
    (d) => d.gateStatus !== 'BLOCKED' && isGoodOutcome(d),
  ).length;
  const earlyCount = backtestDeals.length - resolvedBacktest.length;

  const dynamicBacktestBadge = (deal: ThesisSummaryItem): { label: string; cls: string } => {
    if (isEarlyDeal(deal)) return { label: 'Too early to call', cls: 'neutral' };
    if (isBadOutcome(deal)) {
      if (deal.gateStatus === 'BLOCKED') {
        return { label: 'Blocked at announcement', cls: 'cleared' };
      }
      if ((deal.timelineReplay ?? []).some((pt) => pt.gateStatus === 'BLOCKED')) {
        return { label: 'Blocked on timeline event', cls: 'cleared' };
      }
      return { label: 'Missed warning', cls: 'blocked' };
    }
    if (deal.gateStatus === 'CLEARED') return { label: 'Cleared accurately', cls: 'cleared' };
    if (deal.gateStatus === 'DRIFT') return { label: 'At risk (closed)', cls: 'drift' };
    return { label: 'False alarm', cls: 'drift' };
  };

  const availableRegions = Array.from(
    new Set(deals.map((d) => d.region).filter((r): r is NonNullable<typeof r> => Boolean(r))),
  );
  const availableOutcomes = Array.from(
    new Set(
      deals
        .map((d) => d.outcomeCategory)
        .filter((o): o is NonNullable<typeof o> => Boolean(o)),
    ),
  );

  const filteredDeals = deals
    .filter((d) => (statusFilter === 'ALL' ? true : d.gateStatus === statusFilter))
    .filter((d) => (regionFilter === 'ALL' ? true : d.region === regionFilter))
    .filter((d) => (outcomeFilter === 'ALL' ? true : d.outcomeCategory === outcomeFilter))
    .slice()
    .sort((a, b) => {
      if (sortBy === 'chance_desc') return b.pHurdleMet - a.pHurdleMet;
      if (sortBy === 'chance_asc') return a.pHurdleMet - b.pHurdleMet;
      if (sortBy === 'downside_asc') return a.cvar5UpsidePct - b.cvar5UpsidePct;
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      return 0;
    });

  const outcomeCategoryLabel = (cat: string): string => {
    if (cat === 'closed_value_created') return 'Closed (value created)';
    if (cat === 'closed_remedied') return 'Closed after remedies';
    if (cat === 'closed_impaired') return 'Closed (impaired)';
    if (cat === 'blocked_or_terminated') return 'Terminated / blocked';
    return 'Closed (early / mixed)';
  };

  return (
    <div className="h-page">
      {/* Signal Hero Header Band with Liquid Glass bar */}
      <div className="h-hero-band" style={{ backgroundImage: `url(${signalBg})` }}>
        <CornerCrosshairs tone="light" inset={16} />

        <div className="h-hero-inner">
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
            <BrandAsset variant="lockup-white" height={24} alt="Hurdle" />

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
                onClick={() =>
                  openJiraJql(`project = "${projectKey}" AND hurdleGate = "Blocked"`)
                }
              >
                Blocked deals in Jira
                <ArrowUpRight width={16} height={16} strokeWidth={1.5} />
              </button>
              <button
                className="h-btn h-btn-sm h-btn-hero-primary"
                onClick={onOpenNewDeal}
                disabled={busyAction !== null}
              >
                <Plus width={16} height={16} strokeWidth={1.5} />
                New deal
              </button>
              {!hasDemo && onSeedDemo && (
                <button
                  className="h-btn h-btn-sm h-btn-hero-ghost"
                  onClick={onSeedDemo}
                  disabled={busyAction !== null}
                >
                  {busyAction === 'seedDemo'
                    ? 'Loading demo portfolio...'
                    : 'Load the demo portfolio'}
                </button>
              )}
              {hasDemo && (
                <button
                  className="h-btn h-btn-sm h-btn-hero-ghost"
                  onClick={() => setShowResetConfirm(true)}
                  disabled={busyAction !== null}
                >
                  <Trash width={16} height={16} strokeWidth={1.5} />
                  {busyAction === 'resetDemo' ? 'Resetting...' : 'Reset demo'}
                </button>
              )}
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

          <GlassSurface variant="clear">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 16,
                flexWrap: 'wrap',
              }}
            >
              <div>
                <h1 className="h-h1" style={{ margin: '0 0 4px', color: 'var(--signal-mist)' }}>
                  Acquisition portfolio
                </h1>
                <div className="h-body" style={{ color: 'rgba(243, 245, 238, 0.84)' }}>
                  {deals.length} active {deals.length === 1 ? 'deal' : 'deals'} in{' '}
                  <span className="mono">{projectKey}</span>.{' '}
                  {blockedCount > 0
                    ? `${blockedCount} blocked from approval by the numbers or open checks.`
                    : 'No deals are currently blocked.'}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span className="h-pill cleared">
                  <span className="h-pill-dot" />
                  <span className="mono">{clearedCount}</span> Clears hurdle
                </span>
                <span className="h-pill drift">
                  <span className="h-pill-dot" />
                  <span className="mono">{driftCount}</span> At risk
                </span>
                <span className="h-pill blocked">
                  <span className="h-pill-dot" />
                  <span className="mono">{blockedCount}</span> Blocked
                </span>
              </div>
            </div>
          </GlassSurface>
        </div>
      </div>

      {/* Public Filing Non-Affiliation Disclaimer for Demo Cases */}
      {hasDemo && (
        <div
          className="h-caption"
          style={{
            color: 'var(--text-subtle)',
            marginBottom: 16,
            padding: '8px 12px',
            border: '1px solid var(--border)',
            borderRadius: 6,
            background: 'var(--bg-subtle)',
          }}
        >
          Illustrative cases built from public filings. Not affiliated with or endorsed by the
          companies.
        </div>
      )}

      {/* 60-Second Guided First-Run Path */}
      {hasDemo && !dismissedGuide && (
        <div
          className="h-card"
          style={{ marginBottom: 16, padding: '14px 20px' }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              marginBottom: 10,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="h-pill cleared">
                <span className="h-pill-dot" />
                60-second walkthrough
              </span>
              <span className="h-caption" style={{ color: 'var(--text-subtle)' }}>
                Try the live approval guard with zero manual setup.
              </span>
            </div>
            <button
              type="button"
              className="h-btn h-btn-sm h-btn-subtle"
              onClick={() => {
                setDismissedGuide(true);
                try {
                  window.localStorage.setItem('hurdle_quickstart_done', '1');
                } catch {
                  // ignore storage limits
                }
              }}
            >
              Dismiss
            </button>
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
              gap: 10,
            }}
          >
            <div className="h-caption" style={{ color: 'var(--text-subtle)' }}>
              <strong style={{ color: 'var(--text)' }}>1. Demo loaded</strong>
              <br />
              {deals.length} public acquisitions built from filings are live in{' '}
              <span className="mono">{projectKey}</span>.
            </div>
            <div className="h-caption" style={{ color: 'var(--text-subtle)' }}>
              <strong style={{ color: 'var(--text)' }}>2. Inspect a blocked deal</strong>
              <br />
              {firstBlockedDeal ? (
                <button
                  type="button"
                  className="h-btn-link h-caption"
                  style={{ padding: 0 }}
                  onClick={() => onSelectDeal(firstBlockedDeal.id)}
                >
                  Open {firstBlockedDeal.code}
                </button>
              ) : (
                'Open any deal in the table below.'
              )}
            </div>
            <div className="h-caption" style={{ color: 'var(--text-subtle)' }}>
              <strong style={{ color: 'var(--text)' }}>3. Try approving in Jira</strong>
              <br />
              {firstBlockedDeal?.icIssueKey ? (
                <button
                  type="button"
                  className="h-btn-link h-caption"
                  style={{ padding: 0 }}
                  onClick={() => openJiraIssue(firstBlockedDeal.icIssueKey!)}
                >
                  Move {firstBlockedDeal.icIssueKey} to Done to see Hurdle move it back
                </button>
              ) : (
                'Move a blocked ticket to Done to see the guard.'
              )}
            </div>
            <div className="h-caption" style={{ color: 'var(--text-subtle)' }}>
              <strong style={{ color: 'var(--text)' }}>4. Ask Rovo</strong>
              <br />
              <button
                type="button"
                className="h-btn-link h-caption"
                style={{ padding: 0 }}
                onClick={onAskRovo}
              >
                Ask what it takes to clear
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Two-Layer Approval Protection Bar (collapsed to one compact line by default) */}
      <div className="h-card" style={{ marginBottom: 16 }}>
        <div
          className="h-card-header"
          style={{
            padding: '10px 18px',
            borderBottom: showSetup ? '1px solid var(--border)' : 'none',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span className={`h-pill ${autoRevertOn ? 'cleared' : 'neutral'}`}>
              <span className="h-pill-dot" />
              {autoRevertOn ? 'Auto-revert on' : 'Auto-revert paused'}
            </span>
            <span className={`h-pill ${validatorHeartbeat ? 'cleared' : 'neutral'}`}>
              <span className="h-pill-dot" />
              {validatorHeartbeat ? 'Hard gate active' : 'Hard gate not attached'}
            </span>
            <span className="h-caption" style={{ color: 'var(--text-subtle)' }}>
              {validatorHeartbeat
                ? `Approval guard protects ${projectKey}.`
                : autoRevertOn
                  ? `Blocked deals moved to Done return automatically.`
                  : `Enable auto-revert or attach the workflow gate in ${projectKey}.`}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {onToggleAutoRevert && (
              <button
                type="button"
                className="h-btn h-btn-sm"
                disabled={busyAction !== null}
                onClick={() => onToggleAutoRevert(!autoRevertOn)}
              >
                {autoRevertOn ? 'Pause auto-revert' : 'Enable auto-revert'}
              </button>
            )}
            <button
              className="h-btn h-btn-sm h-btn-subtle"
              onClick={() => setShowSetup((v) => !v)}
            >
              {showSetup ? 'Hide setup' : 'Hard gate setup'}
              {showSetup ? (
                <NavArrowUp width={16} height={16} strokeWidth={1.5} />
              ) : (
                <NavArrowDown width={16} height={16} strokeWidth={1.5} />
              )}
            </button>
          </div>
        </div>

        {showSetup && (
          <div className="h-card-body" style={{ padding: '16px 24px' }}>
            <div className="h-caption" style={{ color: 'var(--text-subtle)', marginBottom: 12 }}>
              <strong>Layer 1 (active now, zero setup):</strong> When a blocked deal ticket is moved
              to Done or Approved, Hurdle moves it back to its previous status and comments with the
              blocking reason.{' '}
              <strong>Layer 2 (hard stop):</strong> Attach the workflow validator below so Jira
              blocks the click itself (supported on both company-managed and team-managed Jira
              projects).
            </div>
            <ul
              className="h-body"
              style={{
                margin: '0 0 16px',
                paddingLeft: 20,
                color: 'var(--text-subtle)',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <li>
                Open the Jira workflow editor for <strong className="mono">{projectKey}</strong>.
              </li>
              <li>
                Select the transition into <strong>Approved</strong> or <strong>Done</strong> and
                attach the <strong>Hurdle Approval Gate</strong> validator.
              </li>
              <li>
                Save the workflow. Non-deal issues pass untouched while blocked deals stop with the
                reason.
              </li>
            </ul>
            <button
              className="h-btn h-btn-sm"
              onClick={() => openJiraWorkflowSettings(projectKey)}
            >
              <Settings width={16} height={16} strokeWidth={1.5} />
              Open {projectKey} workflow settings
              <ArrowUpRight width={16} height={16} strokeWidth={1.5} />
            </button>
          </div>
        )}
      </div>

      {/* Portfolio / Backtest View Switcher */}
      {backtestDeals.length > 0 && (
        <div className="h-tabs" role="tablist" aria-label="Portfolio views" style={{ marginBottom: 16 }}>
          <button
            type="button"
            role="tab"
            aria-selected={portfolioTab === 'deals'}
            className={`h-tab ${portfolioTab === 'deals' ? 'active' : ''}`}
            onClick={() => setPortfolioTab('deals')}
          >
            Active deals ({deals.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={portfolioTab === 'backtest'}
            className={`h-tab ${portfolioTab === 'backtest' ? 'active' : ''}`}
            onClick={() => setPortfolioTab('backtest')}
          >
            Backtest: What happened next ({backtestDeals.length})
          </button>
        </div>
      )}

      {portfolioTab === 'backtest' && backtestDeals.length > 0 ? (
        <div role="tabpanel" aria-label="Point-in-time backtest">
          <div className="h-metric-grid" style={{ marginBottom: 16 }}>
            <div className="h-metric-card">
              <div className="h-metric-value mono">
                {blockedFailedCount} / {totalBadResolved}
              </div>
              <div className="h-metric-label">Blocked at announcement before bad outcome</div>
              <div className="h-metric-sub">
                +{timelineWarnedFailedCount} blocked on live timeline event ({blockedFailedCount + timelineWarnedFailedCount}/{totalBadResolved} total)
              </div>
            </div>
            <div className="h-metric-card">
              <div className="h-metric-value mono">
                {clearedOrAtRiskWorkedCount} / {clearedOrAtRiskWorkedCount + blockedWorkedCount}
              </div>
              <div className="h-metric-label">Cleared / At risk among deals that worked</div>
              <div className="h-metric-sub">
                {blockedWorkedCount} false alarm (blocked, closed smoothly) · {earlyCount} early / mixed
              </div>
            </div>
            <div className="h-metric-card">
              <div className="h-metric-value mono">
                {clearedCount} / {driftCount} / {blockedCount}
              </div>
              <div className="h-metric-label">Announcement spread (Clears / At risk / Blocked)</div>
              <div className="h-metric-sub">
                Zero hindsight tickets; click any deal to step through timeline dates
              </div>
            </div>
          </div>

          <div
            className="h-caption"
            style={{
              color: 'var(--text-subtle)',
              marginBottom: 16,
              padding: '10px 14px',
              border: '1px solid var(--border)',
              borderRadius: 6,
              background: 'var(--bg-subtle)',
            }}
          >
            <strong>Point-in-time &amp; small-sample caveat (N = {backtestDeals.length} public deals, {resolvedBacktest.length} with resolved outcomes):</strong>{' '}
            At announcement, tickets reflect only what was publicly known that day (never later regulator blocks).
            Each row replays real public milestones chronologically. Twelve deals illustrate governance discipline and do not prove future predictive accuracy.
          </div>

          <div className="h-card h-table-wrap">
            <table className="h-table">
              <thead>
                <tr>
                  <th>Deal</th>
                  <th>Announcement gate</th>
                  <th>Timeline replay (real public dates)</th>
                  <th>What happened next</th>
                  <th>Backtest check</th>
                  <th style={{ textAlign: 'right' }}>Source</th>
                </tr>
              </thead>
              <tbody>
                {backtestDeals.map((deal) => {
                  const whn = deal.whatHappenedNext!;
                  const badge = dynamicBacktestBadge(deal);
                  const replay = deal.timelineReplay ?? [];
                  return (
                    <tr
                      key={deal.id}
                      tabIndex={0}
                      onClick={() => onSelectDeal(deal.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectDeal(deal.id);
                        }
                      }}
                      style={{ cursor: 'pointer' }}
                    >
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--text)' }}>
                          {deal.title.replace(/\s*\(Acquisition\)$/i, '')}
                        </div>
                        <div className="mono h-caption" style={{ color: 'var(--text-subtlest)' }}>
                          {deal.code}
                          {deal.region ? ` · ${deal.region}` : ''}
                          {deal.announcedDate ? ` · ${deal.announcedDate}` : ''}
                        </div>
                      </td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <span className={`h-pill ${gateClass(deal.gateStatus)}`}>
                          <span className="h-pill-dot" />
                          {gateLabel(deal.gateStatus)}
                        </span>
                        <div className="mono h-caption" style={{ color: 'var(--text-subtle)', marginTop: 4 }}>
                          {formatPct(deal.pHurdleMet, 0)} · {formatSignedPct(deal.cvar5UpsidePct, 1)}
                        </div>
                      </td>
                      <td style={{ minWidth: 230, maxWidth: 290 }}>
                        {replay.length > 0 ? (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, alignItems: 'center' }}>
                            {replay.map((pt, idx) => (
                              <React.Fragment key={`${deal.id}-${pt.date}-${idx}`}>
                                <span
                                  className={`h-pill ${gateClass(pt.gateStatus)}`}
                                  title={`${pt.date}: ${pt.title} (${Math.round(pt.pHurdleMet * 100)}%, ${pt.cvar5UpsidePct.toFixed(1)}%)`}
                                  style={{ fontSize: 11, padding: '2px 7px' }}
                                >
                                  <span className="h-pill-dot" />
                                  <span className="mono">{pt.date.slice(0, 7)}</span>
                                </span>
                                {idx < replay.length - 1 && (
                                  <span className="h-caption" style={{ color: 'var(--text-subtlest)' }}>
                                    &rarr;
                                  </span>
                                )}
                              </React.Fragment>
                            ))}
                          </div>
                        ) : (
                          <span className="h-caption" style={{ color: 'var(--text-subtlest)' }}>
                            Announcement snapshot
                          </span>
                        )}
                      </td>
                      <td style={{ maxWidth: 300 }}>
                        <div style={{ fontWeight: 500, color: 'var(--text)' }}>
                          {whn.outcomeLabel} ({whn.dateLabel})
                        </div>
                        <div className="h-caption" style={{ color: 'var(--text-subtle)', marginTop: 2 }}>
                          {whn.backtestNote}
                        </div>
                      </td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <span className={`h-pill ${badge.cls}`}>
                          <span className="h-pill-dot" />
                          {badge.label}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }} onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          className="h-btn h-btn-sm h-btn-subtle"
                          onClick={() => openExternalUrl(whn.sourceUrl)}
                          title={whn.sourceLabel}
                        >
                          Filing
                          <ArrowUpRight width={14} height={14} strokeWidth={1.5} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <>
      {/* Filter & Sort Toolbar (scales cleanly to 12+ international deals) */}
      {deals.length > 1 && (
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
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            {(['ALL', 'CLEARED', 'DRIFT', 'BLOCKED'] as const).map((st) => (
              <button
                key={st}
                type="button"
                className={`h-btn h-btn-sm ${statusFilter === st ? 'h-btn-primary' : ''}`}
                onClick={() => setStatusFilter(st)}
              >
                {st === 'ALL'
                  ? `All (${deals.length})`
                  : st === 'CLEARED'
                    ? `Clears (${clearedCount})`
                    : st === 'DRIFT'
                      ? `At risk (${driftCount})`
                      : `Blocked (${blockedCount})`}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {availableRegions.length > 1 && (
              <select
                className="h-select"
                aria-label="Filter by region"
                style={{ width: 'auto', minWidth: 140, height: 32, padding: '0 28px 0 10px' }}
                value={regionFilter}
                onChange={(e) => setRegionFilter(e.target.value)}
              >
                <option value="ALL">All regions</option>
                {availableRegions.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            )}
            {availableOutcomes.length > 1 && (
              <select
                className="h-select"
                aria-label="Filter by outcome"
                style={{ width: 'auto', minWidth: 165, height: 32, padding: '0 28px 0 10px' }}
                value={outcomeFilter}
                onChange={(e) => setOutcomeFilter(e.target.value)}
              >
                <option value="ALL">All outcomes</option>
                {availableOutcomes.map((o) => (
                  <option key={o} value={o}>
                    {outcomeCategoryLabel(o)}
                  </option>
                ))}
              </select>
            )}
            <select
              className="h-select"
              aria-label="Sort deals"
              style={{ width: 'auto', minWidth: 160, height: 32, padding: '0 28px 0 10px' }}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            >
              <option value="default">Sort: Recent</option>
              <option value="chance_desc">Sort: Highest chance</option>
              <option value="chance_asc">Sort: Lowest chance</option>
              <option value="downside_asc">Sort: Steepest downside</option>
              <option value="title">Sort: A to Z</option>
            </select>
          </div>
        </div>
      )}

      {/* Portfolio Deals Table */}
      <div className="h-card h-table-wrap">
        <table className="h-table">
          <thead>
            <tr>
              <th>Deal</th>
              <th>Gate</th>
              <th>Chance of clearing</th>
              <th>
                <span className="h-tip" title={DOWNSIDE_CASE_TOOLTIP}>
                  Downside case
                </span>
              </th>
              <th>Primary reason</th>
              <th>Jira ticket</th>
              <th style={{ textAlign: 'right' }}></th>
            </tr>
          </thead>
          <tbody>
            {filteredDeals.map((deal) => {
              const reason = formatPrimaryReason(deal);
              return (
                <tr
                  key={deal.id}
                  tabIndex={0}
                  onClick={() => onSelectDeal(deal.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectDeal(deal.id);
                    }
                  }}
                  style={{ cursor: 'pointer' }}
                >
                  <td>
                    <div style={{ fontWeight: 600, color: 'var(--text)' }}>
                      {deal.title.replace(/\s*\(Acquisition\)$/i, '')}
                    </div>
                    <div className="mono h-caption" style={{ color: 'var(--text-subtlest)' }}>
                      {deal.code} · {deal.sector}
                      {deal.region ? ` · ${deal.region}` : ''}
                      {deal.outcomeLabel ? ` · ${deal.outcomeLabel}` : ''}
                    </div>
                  </td>
                  <td>
                    <span className={`h-pill ${gateClass(deal.gateStatus)}`}>
                      <span className="h-pill-dot" />
                      {gateLabel(deal.gateStatus)}
                    </span>
                    {deal.hasActiveOverride && (
                      <div style={{ marginTop: 4 }}>
                        <span className="h-pill neutral">
                          <span className="h-pill-dot" />
                          Override active
                        </span>
                      </div>
                    )}
                  </td>
                  <td className="mono" style={{ fontWeight: 600, fontSize: 16 }}>
                    {formatPct(deal.pHurdleMet, 0)}
                  </td>
                  <td className="mono" style={{ color: 'var(--text)', fontWeight: 500 }}>
                    {formatSignedPct(deal.cvar5UpsidePct, 1)}
                  </td>
                  <td className="h-body" style={{ color: 'var(--text-subtle)', maxWidth: 280 }}>
                    {reason}
                  </td>
                  <td onClick={(e) => e.stopPropagation()}>
                    {deal.icIssueKey ? (
                      <button
                        className="h-jira-chip mono"
                        onClick={() => openJiraIssue(deal.icIssueKey!)}
                      >
                        {deal.icIssueKey}
                        <ArrowUpRight width={16} height={16} strokeWidth={1.5} />
                      </button>
                    ) : (
                      <span className="h-caption" style={{ color: 'var(--text-subtlest)' }}>
                        Unlinked
                      </span>
                    )}
                  </td>
                  <td style={{ textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <button
                        className="h-btn h-btn-sm"
                        onClick={() => onSelectDeal(deal.id)}
                      >
                        Open
                      </button>
                      {onDeleteDeal && (
                        <button
                          type="button"
                          className="h-btn h-btn-sm h-btn-subtle"
                          aria-label={`Delete ${deal.code}`}
                          title={`Delete ${deal.code}`}
                          disabled={busyAction !== null}
                          onClick={() => {
                            setDeleteLinkedTicket(false);
                            setPendingDeleteDeal(deal);
                          }}
                        >
                          <Trash width={14} height={14} strokeWidth={1.6} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
        </>
      )}

      <div className="h-footer">
        <span>All calculations stay inside your Atlassian site.</span>
      </div>

      {showResetConfirm && (
        <div className="h-modal-backdrop" onClick={() => setShowResetConfirm(false)}>
          <div
            className="h-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Reset demo"
            style={{ maxWidth: 440 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-card-header" style={{ padding: '16px 24px' }}>
              <span className="h-h3">Reset demo</span>
            </div>
            <div className="h-card-body">
              <div className="h-body" style={{ color: 'var(--text)', marginBottom: 8 }}>
                This deletes all demo tickets and deals. Continue?
              </div>
              <div className="h-caption" style={{ color: 'var(--text-subtle)', marginBottom: 20 }}>
                Your other Jira tickets and Confluence pages are untouched.
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button
                  type="button"
                  className="h-btn"
                  onClick={() => setShowResetConfirm(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="h-btn h-btn-primary"
                  disabled={busyAction !== null}
                  onClick={() => {
                    setShowResetConfirm(false);
                    onResetDemo();
                  }}
                >
                  Reset demo
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {pendingDeleteDeal && onDeleteDeal && (
        <div className="h-modal-backdrop" onClick={() => setPendingDeleteDeal(null)}>
          <div
            className="h-modal"
            role="dialog"
            aria-modal="true"
            aria-label={`Delete ${pendingDeleteDeal.code}`}
            style={{ maxWidth: 440 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-card-header" style={{ padding: '16px 24px' }}>
              <span className="h-h3">Delete deal</span>
            </div>
            <div className="h-card-body">
              <div className="h-body" style={{ color: 'var(--text)', marginBottom: 8 }}>
                Remove <strong>{pendingDeleteDeal.title.replace(/\s*\(Acquisition\)$/i, '')}</strong>{' '}
                (<span className="mono">{pendingDeleteDeal.code}</span>) from Hurdle?
              </div>
              <div className="h-caption" style={{ color: 'var(--text-subtle)', marginBottom: 14 }}>
                This deletes the deal model and its Hurdle audit history.
              </div>
              {pendingDeleteDeal.icIssueKey && (
                <label
                  className="h-caption"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    color: 'var(--text)',
                    marginBottom: 18,
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={deleteLinkedTicket}
                    onChange={(e) => setDeleteLinkedTicket(e.target.checked)}
                  />
                  Also delete linked Jira ticket{' '}
                  <span className="mono">{pendingDeleteDeal.icIssueKey}</span>
                </label>
              )}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button
                  type="button"
                  className="h-btn"
                  onClick={() => setPendingDeleteDeal(null)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="h-btn h-btn-primary"
                  disabled={busyAction !== null}
                  onClick={() => {
                    const target = pendingDeleteDeal;
                    setPendingDeleteDeal(null);
                    onDeleteDeal(target.id, deleteLinkedTicket);
                  }}
                >
                  Delete deal
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

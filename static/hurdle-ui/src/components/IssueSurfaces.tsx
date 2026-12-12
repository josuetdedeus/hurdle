import React from 'react';
import { ArrowUpRight, Refresh } from 'iconoir-react';
import { openJiraIssue } from '../api';
import {
  DOWNSIDE_CASE_TOOLTIP,
  diligenceLabel,
  formatBreakevenSentence,
  formatMoneyM,
  formatShortVerdict,
  formatSignedMoneyM,
  formatSignedPct,
  formatSuccessChance,
  formatValuationMetric,
  gateClass,
  gateLabel,
} from '../format';
import type { SimulationResult, ThesisBundle } from '../types';
import { BrandAsset } from './BrandAssets';
import { OutcomeCurveChart } from './OutcomeCurveChart';

interface SurfaceProps {
  bundle: ThesisBundle;
  activeResult: SimulationResult;
  busyAction: string | null;
  theme?: 'light' | 'dark';
  onSyncJira: () => void;
  onPullConfluence?: () => void;
  onOpenOverride?: () => void;
}

function renderMonoInline(sentence: string): React.ReactNode {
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

/**
 * Jira Issue Context (`jira:issueContext`) right-hand sidebar glance.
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
    <div className="h-glance">
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          marginBottom: 8,
        }}
      >
        <span className={`h-pill ${gClass}`}>
          <span className="h-pill-dot" />
          {gateLabel(activeResult.gateStatus)}
        </span>
        {hasOverride && (
          <span className="h-pill neutral">
            <span className="h-pill-dot" />
            Override
          </span>
        )}
      </div>
      <div className="h-body" style={{ color: 'var(--text)', marginBottom: 4 }}>
        <span className="mono" style={{ fontWeight: 600 }}>
          {formatSuccessChance(activeResult)}
        </span>{' '}
        {activeResult.acquirerMetrics
          ? 'chance of clearing (NPV > 0)'
          : `chance of clearing +${meta.thresholds.targetUpsidePct}%`}
      </div>
      <div className="mono h-caption" style={{ color: 'var(--text-subtle)' }}>
        <span className="h-tip" title={DOWNSIDE_CASE_TOOLTIP}>
          Downside case
        </span>{' '}
        {formatSignedPct(activeResult.cvar5UpsidePct, 1)} · {activeResult.openBlockerCount} open
        blockers
      </div>
    </div>
  );
};

/**
 * Jira Issue Panel (`jira:issuePanel`).
 */
export const IssuePanelView: React.FC<SurfaceProps> = ({
  bundle,
  activeResult,
  busyAction,
  theme = 'light',
  onSyncJira,
  onOpenOverride,
}) => {
  const { meta, graph } = bundle;
  const gClass = gateClass(activeResult.gateStatus);
  const cleanTitle = meta.title.replace(/\s*\(Acquisition\)$/i, '');
  const topTruths = (activeResult.breakevens ?? []).slice(0, 3);
  const openTickets = graph.nodes.flatMap((n) =>
    n.jiraBindings
      .filter((b) => b.diligenceState !== 'verified')
      .map((b) => ({ ...b, nodeLabel: n.label })),
  );

  return (
    <div className="h-panel">
      {/* Verdict Card */}
      <div className="h-card" style={{ padding: 16, marginBottom: 16 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 16,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ flex: 1, minWidth: 220 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                flexWrap: 'wrap',
                marginBottom: 8,
              }}
            >
              <BrandAsset
                variant={theme === 'dark' ? 'mark-mist' : 'mark-deep'}
                height={16}
                alt="Hurdle"
              />
              <span className="h-h3">{cleanTitle}</span>
              <span className={`h-pill ${gClass}`}>
                <span className="h-pill-dot" />
                {gateLabel(activeResult.gateStatus)}
              </span>
            </div>
            <div className="h-body" style={{ color: 'var(--text-subtle)' }}>
              {formatShortVerdict(meta, activeResult, graph)}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
            <button
              className="h-btn h-btn-sm"
              onClick={onSyncJira}
              disabled={busyAction !== null}
            >
              <Refresh width={16} height={16} strokeWidth={1.5} />
              {busyAction === 'syncJira' ? 'Refreshing...' : 'Refresh'}
            </button>
            {activeResult.gateStatus === 'BLOCKED' && onOpenOverride && (
              <button className="h-btn h-btn-sm" onClick={onOpenOverride}>
                Record override
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 3 Core Numbers (default text colour only) */}
      <div className="h-metric-grid" style={{ marginBottom: 16 }}>
        <div className="h-metric-card" style={{ padding: 16 }}>
          <div className="h-metric-value mono" style={{ fontSize: 25 }}>
            {formatSuccessChance(activeResult)}
          </div>
          <div className="h-caption" style={{ color: 'var(--text-subtle)' }}>
            Chance of clearing
          </div>
        </div>

        <div className="h-metric-card" style={{ padding: 16 }}>
          <div className="h-metric-value mono" style={{ fontSize: 25 }}>
            {formatSignedPct(activeResult.cvar5UpsidePct, 1)}
          </div>
          <div className="h-caption" style={{ color: 'var(--text-subtle)' }}>
            <span className="h-tip" title={DOWNSIDE_CASE_TOOLTIP}>
              Downside case
            </span>
          </div>
        </div>

        <div className="h-metric-card" style={{ padding: 16 }}>
          <div className="h-metric-value mono" style={{ fontSize: 25 }}>
            {activeResult.acquirerMetrics
              ? formatSignedMoneyM(
                  activeResult.acquirerMetrics.npvToAcquirerM,
                  activeResult.acquirerMetrics.currencySymbol,
                )
              : formatValuationMetric(
                  activeResult.p50Price,
                  graph.model.type,
                  graph.model.currencySymbol,
                )}
          </div>
          <div className="h-caption" style={{ color: 'var(--text-subtle)' }}>
            {activeResult.acquirerMetrics
              ? `NPV on ${formatMoneyM(activeResult.acquirerMetrics.totalPricePaidM, activeResult.acquirerMetrics.currencySymbol)} price`
              : `Median vs ${formatValuationMetric(graph.model.currentPrice, graph.model.type, graph.model.currencySymbol)} offer`}
          </div>
        </div>
      </div>

      {/* Compact Outcome Curve */}
      <OutcomeCurveChart
        result={activeResult}
        targetUpsidePct={meta.thresholds.targetUpsidePct}
        offerPrice={
          activeResult.acquirerMetrics
            ? activeResult.acquirerMetrics.totalPricePaidM
            : graph.model.currentPrice
        }
        modelType={graph.model.type}
        currencySymbol={graph.model.currencySymbol ?? '$'}
        compact
      />

      {/* Top 3 What Has to Be True */}
      <div className="h-card" style={{ marginBottom: openTickets.length > 0 ? 16 : 0 }}>
        <div className="h-card-header" style={{ padding: '12px 16px' }}>
          <span className="h-body" style={{ fontWeight: 600 }}>
            What has to be true
          </span>
        </div>
        <div className="h-card-body" style={{ padding: '12px 16px' }}>
          <ul
            className="h-body"
            style={{
              margin: 0,
              paddingLeft: 20,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              color: 'var(--text-subtle)',
            }}
          >
            {topTruths.map((row) => (
              <li key={row.nodeKey}>{renderMonoInline(formatBreakevenSentence(row))}</li>
            ))}
          </ul>
        </div>
      </div>

      {/* Open Diligence Blockers */}
      {openTickets.length > 0 && (
        <div className="h-card">
          <div className="h-card-header" style={{ padding: '12px 16px' }}>
            <span className="h-body" style={{ fontWeight: 600 }}>
              Open diligence checks
            </span>
          </div>
          <div
            className="h-card-body"
            style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 8 }}
          >
            {openTickets.map((t) => (
              <div
                key={t.issueKey}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <button
                    className={`h-jira-chip mono ${t.diligenceState}`}
                    onClick={() => openJiraIssue(t.issueKey)}
                  >
                    <span className="h-pill-dot" />
                    {t.issueKey} · {diligenceLabel(t.diligenceState)}
                    <ArrowUpRight width={16} height={16} strokeWidth={1.5} />
                  </button>
                  <span className="h-body">{t.summary}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * Confluence Live Memo Macro (`macro`) and Content Byline.
 */
export const ConfluenceMacroView: React.FC<SurfaceProps> = ({
  bundle,
  activeResult,
  busyAction,
  theme = 'light',
  onPullConfluence,
}) => {
  const { meta, graph } = bundle;
  const gClass = gateClass(activeResult.gateStatus);
  const cleanTitle = meta.title.replace(/\s*\(Acquisition\)$/i, '');
  const topTruths = (activeResult.breakevens ?? []).slice(0, 3);

  return (
    <div className="h-panel">
      <div className="h-card">
        <div className="h-card-header" style={{ padding: '12px 16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <BrandAsset
              variant={theme === 'dark' ? 'mark-mist' : 'mark-deep'}
              height={16}
              alt="Hurdle"
            />
            <span className="h-h3">{cleanTitle}</span>
            <span className={`h-pill ${gClass}`}>
              <span className="h-pill-dot" />
              {gateLabel(activeResult.gateStatus)}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {meta.icIssueKey && (
              <button
                className="h-jira-chip mono"
                onClick={() => openJiraIssue(meta.icIssueKey!)}
              >
                {meta.icIssueKey}
                <ArrowUpRight width={16} height={16} strokeWidth={1.5} />
              </button>
            )}
            {onPullConfluence && (
              <button
                className="h-btn h-btn-sm"
                onClick={onPullConfluence}
                disabled={busyAction !== null}
              >
                <Refresh width={16} height={16} strokeWidth={1.5} />
                {busyAction === 'pullConfluence' ? 'Reading...' : 'Re-read memo'}
              </button>
            )}
          </div>
        </div>

        <div className="h-card-body" style={{ padding: 16 }}>
          <div className="h-body" style={{ marginBottom: 16, color: 'var(--text)' }}>
            {formatShortVerdict(meta, activeResult, graph)}
          </div>

          <div className="h-metric-grid" style={{ marginBottom: 16 }}>
            <div className="h-metric-card" style={{ padding: 12 }}>
              <div className="h-metric-value mono" style={{ fontSize: 20 }}>
                {formatSuccessChance(activeResult)}
              </div>
              <div className="h-caption" style={{ color: 'var(--text-subtle)' }}>
                Chance of clearing
              </div>
            </div>
            <div className="h-metric-card" style={{ padding: 12 }}>
              <div className="h-metric-value mono" style={{ fontSize: 20 }}>
                {formatSignedPct(activeResult.cvar5UpsidePct, 1)}
              </div>
              <div className="h-caption" style={{ color: 'var(--text-subtle)' }}>
                <span className="h-tip" title={DOWNSIDE_CASE_TOOLTIP}>
                  Downside case
                </span>
              </div>
            </div>
            <div className="h-metric-card" style={{ padding: 12 }}>
              <div className="h-metric-value mono" style={{ fontSize: 20 }}>
                {activeResult.acquirerMetrics
                  ? formatSignedMoneyM(
                      activeResult.acquirerMetrics.npvToAcquirerM,
                      activeResult.acquirerMetrics.currencySymbol,
                    )
                  : formatValuationMetric(
                      activeResult.p50Price,
                      graph.model.type,
                      graph.model.currencySymbol,
                    )}
              </div>
              <div className="h-caption" style={{ color: 'var(--text-subtle)' }}>
                {activeResult.acquirerMetrics ? 'NPV to acquirer' : 'Median value'}
              </div>
            </div>
          </div>

          {topTruths.length > 0 && (
            <div
              className="h-body"
              style={{
                color: 'var(--text-subtle)',
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
              }}
            >
              {topTruths.map((t) => (
                <div key={t.nodeKey}>{renderMonoInline(formatBreakevenSentence(t))}</div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

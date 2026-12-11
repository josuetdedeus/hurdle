import React, { useState } from 'react';
import {
  openJiraIssue,
  openJiraJql,
  openJiraWorkflowSettings,
} from '../api';
import {
  formatPct,
  formatShortTimestamp,
  formatSignedPct,
  gateClass,
  gateLabel,
} from '../format';
import type {
  SiteProject,
  ThesisSummaryItem,
  ValidatorHeartbeat,
} from '../types';
import { BrandMark } from './BrandMark';

interface PortfolioViewProps {
  deals: ThesisSummaryItem[];
  projects: SiteProject[];
  defaultProjectKey?: string;
  validatorHeartbeat?: ValidatorHeartbeat | null;
  theme: 'light' | 'dark';
  busyAction: string | null;
  onSelectDeal: (dealId: string) => void;
  onOpenNewDeal: () => void;
  onResetDemo: () => void;
  onToggleTheme: () => void;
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
  onResetDemo,
  onToggleTheme,
}) => {
  const [showSetup, setShowSetup] = useState(!validatorHeartbeat);
  const projectKey = defaultProjectKey ?? deals[0]?.projectKey ?? projects[0]?.key ?? 'KAN';

  const clearedCount = deals.filter((d) => d.gateStatus === 'CLEARED').length;
  const driftCount = deals.filter((d) => d.gateStatus === 'DRIFT').length;
  const blockedCount = deals.filter((d) => d.gateStatus === 'BLOCKED').length;
  const hasDemo = deals.some((d) => d.isDemo);

  return (
    <div className="ads-page">
      {/* Page Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 16,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <BrandMark size={28} />
          <div>
            <h1 style={{ margin: 0, fontSize: 20, fontWeight: 600, lineHeight: 1.25 }}>
              Deal Approval Portfolio
            </h1>
            <div style={{ fontSize: 12.5, color: 'var(--text-subtle)' }}>
              {deals.length} active acquisition deal(s) · {clearedCount} clears hurdle ·{' '}
              {driftCount} at risk · {blockedCount} blocked
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <button
            className="ads-btn"
            onClick={() => openJiraJql(`project = "${projectKey}" AND hurdleGate = "Blocked"`)}
            title='Runs native Jira JQL: hurdleGate = "Blocked"'
          >
            Open blocked deals in Jira ↗
          </button>
          <button
            className="ads-btn ads-btn-primary"
            onClick={onOpenNewDeal}
            disabled={busyAction !== null}
          >
            New deal
          </button>
          {hasDemo && (
            <button
              className="ads-btn ads-btn-subtle"
              onClick={onResetDemo}
              disabled={busyAction !== null}
            >
              {busyAction === 'resetDemo' ? 'Resetting...' : 'Reset demo'}
            </button>
          )}
          <button className="ads-btn ads-btn-subtle" onClick={onToggleTheme}>
            {theme === 'light' ? 'Dark' : 'Light'}
          </button>
        </div>
      </div>

      {/* Approval Blocking Setup & Heartbeat Card */}
      <div className="ads-card" style={{ marginBottom: 16 }}>
        <div className="ads-card-header" style={{ padding: '10px 16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span
              className={`ads-lozenge ${validatorHeartbeat ? 'cleared' : 'info'}`}
            >
              {validatorHeartbeat ? 'Blocking active' : 'Workflow setup'}
            </span>
            <span style={{ fontSize: 13, fontWeight: 500 }}>
              {validatorHeartbeat
                ? `Approval blocking is on. Last check: ${validatorHeartbeat.lastIssueKey} at ${formatShortTimestamp(validatorHeartbeat.lastCheckedAt)} (${validatorHeartbeat.lastResult.replace('_', ' ')}).`
                : 'Turn on Jira approval blocking so Blocked deals cannot move to Approved or Done.'}
            </span>
          </div>
          <button
            className="ads-btn ads-btn-sm ads-btn-subtle"
            onClick={() => setShowSetup((v) => !v)}
          >
            {showSetup ? 'Hide steps' : 'Setup steps'}
          </button>
        </div>

        {showSetup && (
          <div className="ads-card-body" style={{ padding: '12px 16px' }}>
            <ol
              style={{
                margin: '0 0 12px',
                paddingLeft: 18,
                fontSize: 13,
                color: 'var(--text-subtle)',
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
              }}
            >
              <li>
                Open your Jira project workflow editor for <strong>{projectKey}</strong> (works
                in both company-managed and team-managed projects).
              </li>
              <li>
                Select the transition into <strong>Approved</strong> or <strong>Done</strong> and
                add the rule <strong>Hurdle Approval Gate</strong>.
              </li>
              <li>
                Save the workflow. Non-deal tickets pass through untouched; blocked deal tickets
                stop with the exact reason.
              </li>
            </ol>
            <button
              className="ads-btn ads-btn-sm"
              onClick={() => openJiraWorkflowSettings(projectKey)}
            >
              Open {projectKey} workflow settings ↗
            </button>
          </div>
        )}
      </div>

      {/* Portfolio Deals Table */}
      <div className="ads-card">
        <table className="ads-table">
          <thead>
            <tr>
              <th>Deal</th>
              <th>Gate status</th>
              <th>Chance of clearing</th>
              <th>Worst 5% average</th>
              <th>What is blocking or at risk</th>
              <th>Jira ticket</th>
              <th style={{ textAlign: 'right' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {deals.map((deal) => (
              <tr
                key={deal.id}
                onClick={() => onSelectDeal(deal.id)}
                style={{ cursor: 'pointer' }}
              >
                <td>
                  <div style={{ fontWeight: 600, color: 'var(--text)' }}>
                    {deal.title}
                  </div>
                  <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-subtlest)' }}>
                    {deal.code} · {deal.sector}
                  </div>
                </td>
                <td>
                  <span className={`ads-lozenge ${gateClass(deal.gateStatus)}`}>
                    {gateLabel(deal.gateStatus)}
                  </span>
                  {deal.hasActiveOverride && (
                    <div style={{ marginTop: 4 }}>
                      <span className="ads-lozenge info">Override active</span>
                    </div>
                  )}
                </td>
                <td className="mono" style={{ fontWeight: 600 }}>
                  {formatPct(deal.pHurdleMet, 0)}
                </td>
                <td
                  className="mono"
                  style={{
                    color:
                      deal.cvar5UpsidePct < -22 ? 'var(--danger-fg)' : 'var(--text)',
                    fontWeight: 500,
                  }}
                >
                  {formatSignedPct(deal.cvar5UpsidePct, 1)}
                </td>
                <td style={{ fontSize: 12.5, color: 'var(--text-subtle)', maxWidth: 280 }}>
                  {deal.primaryBlocker ?? 'None'}
                </td>
                <td onClick={(e) => e.stopPropagation()}>
                  {deal.icIssueKey ? (
                    <button
                      className="jira-key-btn mono"
                      onClick={() => openJiraIssue(deal.icIssueKey!)}
                    >
                      {deal.icIssueKey} ↗
                    </button>
                  ) : (
                    <span style={{ color: 'var(--text-subtlest)', fontSize: 12 }}>Unlinked</span>
                  )}
                </td>
                <td style={{ textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                  <button
                    className="ads-btn ads-btn-sm"
                    onClick={() => onSelectDeal(deal.id)}
                  >
                    Open
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="ads-footer">
        <span>
          Eligible for Runs on Atlassian · All simulations and audit snapshots execute inside
          Atlassian Forge with zero external data egress.
        </span>
        <span className="mono">JQL indexed: hurdleGate, hurdleChance, hurdleBlockers</span>
      </div>
    </div>
  );
};

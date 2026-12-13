import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  createPortfolioDemoDeals,
  MACRO_SHOCK_PRESETS,
  runSimulation,
} from '../../../../src/engine';
import type { ThesisBundle, ThesisSummaryItem } from '../types';
import { DealDetailView } from '../components/DealDetailView';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import {
  ConfluenceMacroView,
  IssueContextGlance,
  IssuePanelView,
} from '../components/IssueSurfaces';
import { NewDealModal } from '../components/Modals';
import { PortfolioView } from '../components/PortfolioView';
import { SurfaceSkeleton } from '../components/Skeleton';

const FIXED_ISO = '2026-12-12T00:00:00.000Z';
const FIXED_NOW = Date.parse(FIXED_ISO);
const DEMO_DEALS = createPortfolioDemoDeals('CD', FIXED_ISO);

function buildBundleFixture(kind: 'cleared' | 'blocked'): ThesisBundle {
  const pair =
    kind === 'cleared'
      ? DEMO_DEALS.find((d) => d.meta.code === 'AVGO-VMW')!
      : DEMO_DEALS.find((d) => d.meta.code === 'NOVO-CTLT')!;
  const { meta, graph } = pair;
  const latestResult = runSimulation(
    meta,
    graph,
    { trials: 400, degreesOfFreedom: 5, seed: 42, triggerSource: 'manual' },
    FIXED_NOW,
  );
  return {
    meta: { ...meta, isDemo: true, icIssueKey: kind === 'cleared' ? 'CD-101' : 'CD-104' },
    graph,
    latest: latestResult,
    auditTrail: [
      {
        id: 'snap-1',
        thesisId: meta.id,
        timestamp: FIXED_ISO,
        sequence: 1,
        triggerSource: 'manual',
        actor: 'System',
        gateStatus: latestResult.gateStatus,
        pHurdleMet: latestResult.pHurdleMet,
        baseUpsidePct: latestResult.baseUpsidePct,
        cvar5UpsidePct: latestResult.cvar5UpsidePct,
        appliedShocks: [],
        summary: 'Initial public filing baseline',
        prevHash: '0'.repeat(64),
        hash: 'abc123def456',
      },
    ],
  };
}

const noop = () => {};

describe('Problem 8: UI Component Rendering Suite (All Surfaces, States, Light & Dark)', () => {
  const clearedBundle = buildBundleFixture('cleared');
  const blockedBundle = buildBundleFixture('blocked');

  const summaryItems: ThesisSummaryItem[] = [
    {
      id: clearedBundle.meta.id,
      code: clearedBundle.meta.code,
      title: clearedBundle.meta.title,
      sector: clearedBundle.meta.sector,
      template: clearedBundle.meta.template,
      icIssueKey: clearedBundle.meta.icIssueKey,
      projectKey: 'CD',
      isDemo: true,
      gateStatus: clearedBundle.latest.gateStatus,
      pHurdleMet: clearedBundle.latest.pHurdleMet,
      cvar5UpsidePct: clearedBundle.latest.cvar5UpsidePct,
      baseUpsidePct: clearedBundle.latest.baseUpsidePct,
      openBlockerCount: clearedBundle.latest.openBlockerCount,
      staleNodeCount: clearedBundle.latest.staleNodeCount,
      updatedAt: FIXED_ISO,
      verdictSentence: clearedBundle.latest.verdictSentence,
      primaryBlocker: '',
    },
    {
      id: blockedBundle.meta.id,
      code: blockedBundle.meta.code,
      title: blockedBundle.meta.title,
      sector: blockedBundle.meta.sector,
      template: blockedBundle.meta.template,
      icIssueKey: blockedBundle.meta.icIssueKey,
      projectKey: 'CD',
      isDemo: true,
      gateStatus: blockedBundle.latest.gateStatus,
      pHurdleMet: blockedBundle.latest.pHurdleMet,
      cvar5UpsidePct: blockedBundle.latest.cvar5UpsidePct,
      baseUpsidePct: blockedBundle.latest.baseUpsidePct,
      openBlockerCount: blockedBundle.latest.openBlockerCount,
      staleNodeCount: blockedBundle.latest.staleNodeCount,
      updatedAt: FIXED_ISO,
      verdictSentence: blockedBundle.latest.verdictSentence,
      primaryBlocker: 'Downside case below floor',
    },
  ];

  it('renders EmptyState, SurfaceSkeleton, and ErrorState cleanly', () => {
    const emptyHtml = renderToStaticMarkup(
      <EmptyState
        projects={[{ id: '1', key: 'CD', name: 'Corp Dev' }]}
        defaultProjectKey="CD"
        confluenceAvailable={true}
        confluenceSpaces={[{ id: 'sp-1', key: 'S', name: 'Sales' }]}
        busyAction={null}
        onSeedDemo={noop}
        onCreateBlankDeal={noop}
      />,
    );
    expect(emptyHtml).toContain('Load the demo portfolio');
    expect(emptyHtml).toContain('Stop acquisition deals in Jira');
    // Unrelated Confluence space ("S · Sales") must NOT show by default when unchecked
    expect(emptyHtml).not.toContain('S · Sales');

    const skeletonHtml = renderToStaticMarkup(<SurfaceSkeleton surface="hurdle-project-page" />);
    expect(skeletonHtml.length).toBeGreaterThan(50);

    const errHtml = renderToStaticMarkup(
      <ErrorState
        message="Jira returned 503. Try again in a moment."
        onRetry={noop}
      />,
    );
    expect(errHtml).toContain('Could not load Hurdle');
    expect(errHtml).toContain('Jira returned 503');
    expect(errHtml).toContain('Retry');
  });

  it('renders PortfolioView with public filing disclaimer, Ask Hurdle in Rovo button, and no regional strings', () => {
    const html = renderToStaticMarkup(
      <PortfolioView
        deals={summaryItems}
        projects={[{ id: '1', key: 'CD', name: 'Corp Dev' }]}
        defaultProjectKey="CD"
        validatorHeartbeat={null}
        theme="light"
        busyAction={null}
        onSelectDeal={noop}
        onOpenNewDeal={noop}
        onResetDemo={noop}
        onAskRovo={noop}
        onToggleTheme={noop}
      />,
    );
    expect(html).toContain('Ask Hurdle in Rovo');
    expect(html).toContain('Broadcom');
    expect(html).toContain('Novo');
    expect(html).toContain('Illustrative cases built from public filings');
    expect(html).toContain('blocked from approval by the numbers or open checks.');
    expect(html).not.toContain('until open checks clear');

    // Walkthrough points to the clearest (lowest-chance) blocked deal rather than high-chance CVaR-only blocked deals
    const adnocPlusTdoc: ThesisSummaryItem[] = [
      { ...summaryItems[1], id: 'deal-adnoc-cov', code: 'ADNOC-COV', title: 'ADNOC / Covestro', pHurdleMet: 0.66, icIssueKey: 'CD-206' },
      { ...summaryItems[1], id: 'deal-tdoc-lvgo', code: 'TDOC-LVGO', title: 'Teladoc / Livongo', pHurdleMet: 0.02, icIssueKey: 'CD-233' },
    ];
    const wtHtml = renderToStaticMarkup(
      <PortfolioView
        deals={adnocPlusTdoc}
        projects={[{ id: '1', key: 'CD', name: 'Corp Dev' }]}
        defaultProjectKey="CD"
        validatorHeartbeat={null}
        theme="light"
        busyAction={null}
        onSelectDeal={noop}
        onOpenNewDeal={noop}
        onResetDemo={noop}
        onAskRovo={noop}
        onToggleTheme={noop}
      />,
    );
    expect(wtHtml).toContain('Open TDOC-LVGO');
    expect(wtHtml).not.toContain('Open ADNOC-COV');
    expect(html).not.toMatch(/ringgit|malaysia|MYR|klang|penang/i);
  });

  it('renders DealDetailView cleanly in both light and dark modes with acquirer finance metrics and source badges', () => {
    for (const theme of ['light', 'dark'] as const) {
      const html = renderToStaticMarkup(
        <DealDetailView
          bundle={clearedBundle}
          activeResult={clearedBundle.latest}
          isPreviewing={false}
          presets={MACRO_SHOCK_PRESETS}
          shocks={{}}
          reviewDiff={null}
          auditCheck={{ valid: true, checkedCount: 1, headHash: 'abc123def456' }}
          confluenceAvailable={true}
          theme={theme}
          busyAction={null}
          onBackToPortfolio={noop}
          onToggleTheme={noop}
          onAskRovo={noop}
          onSyncJira={noop}
          onPullConfluence={noop}
          onMarkReview={noop}
          onOpenOverride={noop}
          onClearOverride={noop}
          onEditNode={noop}
          onAddDiligence={noop}
          onChangeShock={noop}
          onApplyPreset={noop}
          onResetSliders={noop}
          onCommitScenario={noop}
          onVerifyAudit={noop}
        />,
      );
      expect(html).toContain('NPV to acquirer');
      expect(html).toContain('IRR');
      expect(html).toContain('Year-3 ROIC');
      expect(html).toContain('From filing');
      expect(html).toContain('Model estimate');
      expect(html).toContain('Price paid $69.4B');
      expect(html).not.toContain('$143M');
      expect(html).not.toContain('~100%');
      expect(html).toContain('Ask Hurdle in Rovo');
      expect(html).not.toMatch(/ringgit|malaysia|MYR/i);
    }
  });

  it('renders Jira IssueContextGlance, IssuePanelView, and ConfluenceMacroView', () => {
    const glanceHtml = renderToStaticMarkup(
      <IssueContextGlance
        bundle={blockedBundle}
        activeResult={blockedBundle.latest}
        busyAction={null}
        theme="light"
        onSyncJira={noop}
      />,
    );
    expect(glanceHtml).toContain('Blocked');
    expect(glanceHtml).toContain('Downside case');

    const panelHtml = renderToStaticMarkup(
      <IssuePanelView
        bundle={clearedBundle}
        activeResult={clearedBundle.latest}
        busyAction={null}
        theme="light"
        onSyncJira={noop}
        onOpenOverride={noop}
      />,
    );
    expect(panelHtml).toContain('Clears hurdle');

    const macroHtml = renderToStaticMarkup(
      <ConfluenceMacroView
        bundle={clearedBundle}
        activeResult={clearedBundle.latest}
        busyAction={null}
        theme="light"
        onSyncJira={noop}
        onPullConfluence={noop}
      />,
    );
    expect(macroHtml).toContain('Broadcom');
  });

  it('renders NewDealModal with Spreadsheet import, Confluence import, Guided Form tabs, and template download', () => {
    const modalHtml = renderToStaticMarkup(
      <NewDealModal
        projectKey="CD"
        defaultIssueKey="CD-101"
        busy={false}
        onClose={noop}
        onCreate={noop}
      />,
    );
    expect(modalHtml).toContain('Import spreadsheet');
    expect(modalHtml).toContain('Import from Confluence');
    expect(modalHtml).toContain('Guided form');
    expect(modalHtml).toContain('Download template (.xlsx)');
  });
});

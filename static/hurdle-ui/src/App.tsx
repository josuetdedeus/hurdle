import React, { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { view } from '@forge/bridge';
import { hurdleApi, openHurdleInRovo } from './api';
import { EmptyState } from './components/EmptyState';
import { ErrorState } from './components/ErrorState';
import {
  ConfluenceMacroView,
  IssueContextGlance,
  IssuePanelView,
} from './components/IssueSurfaces';
import { PortfolioView } from './components/PortfolioView';
import { SurfaceSkeleton } from './components/Skeleton';

const DealDetailView = lazy(() =>
  import('./components/DealDetailView').then((m) => ({ default: m.DealDetailView })),
);
const EditNodeModal = lazy(() =>
  import('./components/Modals').then((m) => ({ default: m.EditNodeModal })),
);
const AddDiligenceModal = lazy(() =>
  import('./components/Modals').then((m) => ({ default: m.AddDiligenceModal })),
);
const OverrideModal = lazy(() =>
  import('./components/Modals').then((m) => ({ default: m.OverrideModal })),
);
const NewDealModal = lazy(() =>
  import('./components/Modals').then((m) => ({ default: m.NewDealModal })),
);
import type {
  AssumptionNode,
  AuditVerificationResult,
  MacroShockPreset,
  ShockDelta,
  SimulationResult,
  SiteBootstrapResponse,
  SnapshotDiffResult,
  ThesisBundle,
} from './types';

export function App() {
  const previewTheme = (
    window as unknown as { __HURDLE_PREVIEW_THEME__?: 'light' | 'dark' }
  ).__HURDLE_PREVIEW_THEME__;
  const [theme, setTheme] = useState<'light' | 'dark'>(previewTheme ?? 'light');
  const [bootstrap, setBootstrap] = useState<SiteBootstrapResponse | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'portfolio' | 'deal'>('portfolio');
  const [bundle, setBundle] = useState<ThesisBundle | null>(null);
  const [reviewDiff, setReviewDiff] = useState<SnapshotDiffResult | null>(null);
  const [previewResult, setPreviewResult] = useState<SimulationResult | null>(null);
  const [isCalculatingPreview, setIsCalculatingPreview] = useState(false);
  const [shocks, setShocks] = useState<Record<string, ShockDelta>>({});
  const [auditCheck, setAuditCheck] = useState<AuditVerificationResult | null>(null);

  const [editingNode, setEditingNode] = useState<AssumptionNode | null>(null);
  const [diligenceNode, setDiligenceNode] = useState<AssumptionNode | null>(null);
  const [showOverrideModal, setShowOverrideModal] = useState(false);
  const [showNewDeal, setShowNewDeal] = useState(false);

  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ kind: 'cleared' | 'drift' | 'blocked'; text: string } | null>(
    null,
  );

  const previewTimerRef = useRef<number | null>(null);
  const previewSeqRef = useRef(0);
  const openDealSeqRef = useRef(0);

  const cancelPendingPreview = useCallback(() => {
    if (previewTimerRef.current !== null) {
      window.clearTimeout(previewTimerRef.current);
      previewTimerRef.current = null;
    }
    previewSeqRef.current += 1;
  }, []);

  useEffect(() => () => cancelPendingPreview(), [cancelPendingPreview]);

  useEffect(() => {
    view.theme.enable().catch(() => {});
    view
      .getContext()
      .then((ctx) => {
        const mode = (ctx as { theme?: { colorMode?: string } })?.theme?.colorMode;
        if (mode === 'light' || mode === 'dark') {
          setTheme(mode);
        }
      })
      .catch(() => {});

    // Sync with host theme updates applied by @forge/bridge view.theme.enable()
    const observer = new MutationObserver(() => {
      const hostMode = document.documentElement.getAttribute('data-color-mode');
      if (hostMode === 'light' || hostMode === 'dark') {
        setTheme((prev) => (prev === hostMode ? prev : hostMode));
      }
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-color-mode'],
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.setAttribute('data-color-mode', theme);
  }, [theme]);

  const openDeal = useCallback(async (thesisId: string) => {
    cancelPendingPreview();
    const seq = ++openDealSeqRef.current;
    setBusyAction('openDeal');
    try {
      const [bundleRes, diffRes] = await Promise.all([
        hurdleApi.getThesisBundle(thesisId),
        hurdleApi.getChangesSinceLastReview(thesisId).catch(() => ({ ok: true, diff: null })),
      ]);
      if (seq !== openDealSeqRef.current) return;
      setBundle(bundleRes.bundle);
      setReviewDiff(diffRes.diff);
      setPreviewResult(null);
      setShocks({});
      setAuditCheck(null);
      setViewMode('deal');
    } catch (err) {
      if (seq !== openDealSeqRef.current) return;
      setNotice({
        kind: 'blocked',
        text: err instanceof Error ? err.message : 'Could not open deal.',
      });
    } finally {
      if (seq === openDealSeqRef.current) {
        setBusyAction(null);
      }
    }
  }, [cancelPendingPreview]);

  const loadWorkspace = useCallback(
    async (preferredDealId?: string) => {
      setLoading(true);
      setLoadError(null);
      try {
        const boot = await hurdleApi.getBootstrap();
        setBootstrap(boot);

        const mod = boot.capabilities.moduleKey;
        const isEmbeddedSurface =
          mod === 'hurdle-issue-context' ||
          mod === 'hurdle-issue-panel' ||
          mod === 'hurdle-memo-macro' ||
          mod === 'hurdle-confluence-byline';

        const targetId = preferredDealId ?? boot.activeThesisId ?? undefined;
        if (targetId && (isEmbeddedSurface || preferredDealId)) {
          await openDeal(targetId);
        } else if (boot.theses.length > 0) {
          setViewMode('portfolio');
          setBundle(null);
        } else {
          setBundle(null);
        }
      } catch (err) {
        setLoadError(err instanceof Error ? err.message : 'Could not load Hurdle.');
      } finally {
        setLoading(false);
      }
    },
    [openDeal],
  );

  useEffect(() => {
    const previewDealId = (
      window as unknown as { __HURDLE_PREVIEW_DEAL_ID__?: string }
    ).__HURDLE_PREVIEW_DEAL_ID__;
    loadWorkspace(previewDealId);
  }, [loadWorkspace]);

  const refreshBootstrap = useCallback(async () => {
    const boot = await hurdleApi.getBootstrap();
    setBootstrap(boot);
  }, []);

  const triggerLivePreview = useCallback(
    (thesisId: string, nextShocks: Record<string, ShockDelta>) => {
      if (previewTimerRef.current !== null) {
        window.clearTimeout(previewTimerRef.current);
      }
      const list = Object.values(nextShocks).filter((s) => Math.abs(s.delta) > 1e-9);
      if (list.length === 0) {
        setPreviewResult(null);
        setIsCalculatingPreview(false);
        return;
      }

      const seq = ++previewSeqRef.current;
      setIsCalculatingPreview(true);
      previewTimerRef.current = window.setTimeout(async () => {
        try {
          const res = await hurdleApi.runShockPreview({ thesisId, shocks: list });
          if (seq === previewSeqRef.current) {
            setPreviewResult(res.result);
            setIsCalculatingPreview(false);
          }
        } catch (err) {
          if (seq === previewSeqRef.current) {
            setIsCalculatingPreview(false);
            setNotice({
              kind: 'blocked',
              text: err instanceof Error ? err.message : 'Scenario preview failed.',
            });
          }
        }
      }, 90);
    },
    [],
  );

  const handleChangeShock = (shock: ShockDelta | null, nodeKey: string) => {
    if (!bundle) return;
    const next = { ...shocks };
    if (!shock) delete next[nodeKey];
    else next[nodeKey] = shock;
    setShocks(next);
    triggerLivePreview(bundle.meta.id, next);
  };

  const handleApplyPreset = (preset: MacroShockPreset) => {
    if (!bundle) return;
    const next: Record<string, ShockDelta> = {};
    for (const s of preset.shocks) next[s.nodeKey] = s;
    setShocks(next);
    triggerLivePreview(bundle.meta.id, next);
  };

  const handleResetSliders = () => {
    cancelPendingPreview();
    setIsCalculatingPreview(false);
    setShocks({});
    setPreviewResult(null);
  };

  const handleCommitScenario = async (note: string, postJiraComment: boolean) => {
    if (!bundle) return;
    cancelPendingPreview();
    setBusyAction('commitShock');
    setNotice(null);
    try {
      const list = Object.values(shocks).filter((s) => Math.abs(s.delta) > 1e-9);
      const res = await hurdleApi.commitShock({
        thesisId: bundle.meta.id,
        shocks: list,
        note: note || undefined,
        postJiraComment,
      });
      setBundle(res.bundle);
      setPreviewResult(null);
      setShocks({});
      const diffRes = await hurdleApi.getChangesSinceLastReview(bundle.meta.id);
      setReviewDiff(diffRes.diff);
      await refreshBootstrap();
      setNotice({ kind: 'cleared', text: 'Scenario saved to audit history.' });
    } catch (err) {
      setNotice({
        kind: 'blocked',
        text: err instanceof Error ? err.message : 'Failed to save scenario.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleSeedDemo = async (params: {
    projectKey?: string;
    spaceId?: string;
    includeConfluence: boolean;
  }) => {
    setBusyAction('seedDemo');
    setNotice(null);
    try {
      const res = await hurdleApi.seedDemoWorkspace(params);
      await refreshBootstrap();
      setViewMode('portfolio');
      setBundle(null);
      setNotice({
        kind: 'cleared',
        text: `Loaded demo portfolio (${res.createdIssueKeys.length} Jira tickets${res.confluencePageId ? ' and Confluence memo' : ''}).`,
      });
    } catch (err) {
      setNotice({
        kind: 'blocked',
        text: err instanceof Error ? err.message : 'Could not load demo portfolio.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleResetDemo = async () => {
    setBusyAction('resetDemo');
    setNotice(null);
    try {
      const res = await hurdleApi.resetDemoWorkspace({
        deleteAtlassianArtifacts: true,
        projectKey: bootstrap?.capabilities.projectKey ?? bootstrap?.projects[0]?.key,
      });
      const pagePart =
        res.deletedPageIds.length > 0
          ? ` and ${res.deletedPageIds.length} Confluence page${res.deletedPageIds.length === 1 ? '' : 's'}`
          : '';
      const warnPart = res.warnings.length > 0 ? ` (${res.warnings[0]})` : '';
      setNotice({
        kind: res.warnings.length > 0 ? 'drift' : 'cleared',
        text: `Removed ${res.removedThesisIds.length} demo deals, ${res.deletedIssueKeys.length} Jira tickets${pagePart}.${warnPart}`,
      });
      await loadWorkspace();
    } catch (err) {
      setNotice({
        kind: 'blocked',
        text: err instanceof Error ? err.message : 'Reset failed.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleDeleteDeal = async (thesisId: string, deleteJiraIssue: boolean) => {
    setBusyAction('deleteDeal');
    setNotice(null);
    try {
      const res = await hurdleApi.deleteThesis({ thesisId, deleteJiraIssue });
      if (bundle?.meta.id === thesisId) {
        setBundle(null);
        setViewMode('portfolio');
      }
      const warnPart = res.warnings.length > 0 ? ` ${res.warnings[0]}` : '';
      setNotice({
        kind: res.warnings.length > 0 ? 'drift' : 'cleared',
        text: `Deleted deal${res.deletedIssueKey ? ` and Jira ticket ${res.deletedIssueKey}` : ''}.${warnPart}`,
      });
      await loadWorkspace();
    } catch (err) {
      setNotice({
        kind: 'blocked',
        text: err instanceof Error ? err.message : 'Could not delete deal.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleSyncJira = async () => {
    if (!bundle) return;
    setBusyAction('syncJira');
    setNotice(null);
    try {
      const res = await hurdleApi.refreshJiraBindings({
        thesisId: bundle.meta.id,
        force: true,
      });
      setBundle(res.bundle);
      setPreviewResult(null);
      const diffRes = await hurdleApi.getChangesSinceLastReview(bundle.meta.id);
      setReviewDiff(diffRes.diff);
      await refreshBootstrap();
      setNotice({
        kind: 'cleared',
        text:
          res.updatedKeys.length > 0
            ? `Synced Jira updates for ${res.updatedKeys.join(', ')}.`
            : 'All linked Jira tickets are current.',
      });
    } catch (err) {
      setNotice({
        kind: 'blocked',
        text: err instanceof Error ? err.message : 'Jira sync failed.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handlePullConfluence = async () => {
    if (!bundle) return;
    setBusyAction('pullConfluence');
    setNotice(null);
    try {
      const res = await hurdleApi.syncFromConfluence({ thesisId: bundle.meta.id });
      setBundle(res.bundle);
      setPreviewResult(null);
      setShocks({});
      const diffRes = await hurdleApi.getChangesSinceLastReview(bundle.meta.id);
      setReviewDiff(diffRes.diff);
      await refreshBootstrap();
      const warnText = res.warnings.length > 0 ? ` ${res.warnings[0]}` : '';
      setNotice({
        kind: 'cleared',
        text: `Updated ${res.updatedNodeKeys.length} drivers from "${res.pageTitle}".${warnText}`,
      });
    } catch (err) {
      setNotice({
        kind: 'blocked',
        text: err instanceof Error ? err.message : 'Confluence sync failed.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleMarkReview = async () => {
    if (!bundle) return;
    setBusyAction('markReview');
    setNotice(null);
    try {
      const res = await hurdleApi.markCommitteeReview({ thesisId: bundle.meta.id });
      setBundle(res.bundle);
      const diffRes = await hurdleApi.getChangesSinceLastReview(bundle.meta.id);
      setReviewDiff(diffRes.diff);
      setNotice({ kind: 'cleared', text: 'Saved current state as committee review baseline.' });
    } catch (err) {
      setNotice({
        kind: 'blocked',
        text: err instanceof Error ? err.message : 'Could not save review baseline.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleRecordOverride = async (reason: string) => {
    if (!bundle) return;
    setBusyAction('override');
    setNotice(null);
    try {
      const res = await hurdleApi.recordCommitteeOverride({
        thesisId: bundle.meta.id,
        reason,
      });
      setBundle(res.bundle);
      setShowOverrideModal(false);
      await refreshBootstrap();
      setNotice({ kind: 'cleared', text: 'Committee override recorded.' });
    } catch (err) {
      setNotice({
        kind: 'blocked',
        text: err instanceof Error ? err.message : 'Override failed.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleClearOverride = async () => {
    if (!bundle) return;
    setBusyAction('override');
    try {
      const res = await hurdleApi.clearCommitteeOverride({ thesisId: bundle.meta.id });
      setBundle(res.bundle);
      await refreshBootstrap();
      setNotice({ kind: 'cleared', text: 'Committee override revoked.' });
    } catch (err) {
      setNotice({
        kind: 'blocked',
        text: err instanceof Error ? err.message : 'Failed to revoke override.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveNode = async (input: {
    nodeKey: string;
    baseValue: number;
    downsideValue: number;
    upsideValue: number;
    stdDev: number;
    ttlDays: number;
    markVerified: boolean;
  }) => {
    if (!bundle) return;
    setBusyAction('editNode');
    setNotice(null);
    try {
      const res = await hurdleApi.updateNodeAssumption({
        thesisId: bundle.meta.id,
        ...input,
      });
      setBundle(res.bundle);
      setPreviewResult(null);
      setShocks({});
      setEditingNode(null);
      const diffRes = await hurdleApi.getChangesSinceLastReview(bundle.meta.id);
      setReviewDiff(diffRes.diff);
      await refreshBootstrap();
      setNotice({ kind: 'cleared', text: 'Driver updated and verified.' });
    } catch (err) {
      setNotice({
        kind: 'blocked',
        text: err instanceof Error ? err.message : 'Failed to update driver.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleCreateDiligence = async (input: {
    nodeKey: string;
    summary: string;
    isCritical: boolean;
  }) => {
    if (!bundle) return;
    setBusyAction('createDiligence');
    setNotice(null);
    try {
      const res = await hurdleApi.createAndBindDiligenceTask({
        thesisId: bundle.meta.id,
        ...input,
      });
      setBundle(res.bundle);
      setPreviewResult(null);
      setDiligenceNode(null);
      const diffRes = await hurdleApi.getChangesSinceLastReview(bundle.meta.id);
      setReviewDiff(diffRes.diff);
      await refreshBootstrap();
      setNotice({ kind: 'cleared', text: `Created Jira check ${res.issueKey}.` });
    } catch (err) {
      setNotice({
        kind: 'blocked',
        text: err instanceof Error ? err.message : 'Failed to create Jira check.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleCreateDeal = async (title?: string, code?: string, projectKey?: string) => {
    setBusyAction('createDeal');
    setNotice(null);
    try {
      const res = await hurdleApi.createThesisFromTemplate({
        template: 'dcf_fx',
        projectKey:
          projectKey ?? bootstrap?.capabilities.projectKey ?? bootstrap?.projects[0]?.key,
        title,
        code,
      });
      setShowNewDeal(false);
      await refreshBootstrap();
      await openDeal(res.bundle.meta.id);
      setNotice({ kind: 'cleared', text: `Created deal ${res.bundle.meta.code}.` });
    } catch (err) {
      setNotice({
        kind: 'blocked',
        text: err instanceof Error ? err.message : 'Failed to create deal.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleVerifyAudit = async () => {
    if (!bundle) return;
    setBusyAction('verifyAudit');
    try {
      const res = await hurdleApi.verifyAuditTrail(bundle.meta.id);
      setAuditCheck(res);
    } catch (err) {
      setNotice({
        kind: 'blocked',
        text: err instanceof Error ? err.message : 'Verification failed.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  useEffect(() => {
    // Only auto-dismiss non-error notices; keep errors/warnings visible until dismissed (WCAG 2.2 AA)
    if (!notice || notice.kind === 'blocked') return;
    const timer = window.setTimeout(() => setNotice(null), 4500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const moduleKey = bootstrap?.capabilities.moduleKey ?? 'hurdle-project-page';

  if (loading) {
    return <SurfaceSkeleton surface={moduleKey} />;
  }

  if (loadError) {
    return <ErrorState message={loadError} onRetry={() => loadWorkspace()} />;
  }

  const noticeBanner = notice ? (
    <div
      className="h-notice"
      role={notice.kind === 'blocked' ? 'alert' : 'status'}
      aria-live={notice.kind === 'blocked' ? 'assertive' : 'polite'}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <span
          className={`h-pill ${
            notice.kind === 'blocked'
              ? 'blocked'
              : notice.kind === 'drift'
                ? 'drift'
                : 'cleared'
          }`}
        >
          <span className="h-pill-dot" />
          {notice.kind === 'blocked'
            ? 'Error'
            : notice.kind === 'drift'
              ? 'Warning'
              : 'Updated'}
        </span>
        <span>{notice.text}</span>
      </div>
      <button className="h-btn h-btn-sm h-btn-subtle" onClick={() => setNotice(null)}>
        Dismiss
      </button>
    </div>
  ) : null;

  // Embedded Surface 1: Jira Issue Context sidebar glance
  if (moduleKey === 'hurdle-issue-context') {
    if (!bundle) {
      return (
        <div className="h-glance h-caption" style={{ color: 'var(--text-subtle)' }}>
          Not linked to a Hurdle deal.
        </div>
      );
    }
    return (
      <IssueContextGlance
        bundle={bundle}
        activeResult={previewResult ?? bundle.latest}
        busyAction={busyAction}
        theme={theme}
        onSyncJira={handleSyncJira}
      />
    );
  }

  // Embedded Surface 2: Jira Issue Panel
  if (moduleKey === 'hurdle-issue-panel') {
    if (!bundle) {
      return (
        <EmptyState
          projects={bootstrap?.projects ?? []}
          defaultProjectKey={bootstrap?.capabilities.projectKey}
          confluenceAvailable={bootstrap?.confluenceAvailable ?? false}
          confluenceSpaces={bootstrap?.confluenceSpaces ?? []}
          busyAction={busyAction}
          onSeedDemo={handleSeedDemo}
          onCreateBlankDeal={(proj) => handleCreateDeal(undefined, undefined, proj)}
        />
      );
    }
    const head = bundle.auditTrail[bundle.auditTrail.length - 1];
    return (
      <>
        {noticeBanner && <div style={{ padding: '12px 16px 0' }}>{noticeBanner}</div>}
        <IssuePanelView
          bundle={bundle}
          activeResult={previewResult ?? bundle.latest}
          busyAction={busyAction}
          theme={theme}
          onSyncJira={handleSyncJira}
          onOpenOverride={() => setShowOverrideModal(true)}
        />
        {showOverrideModal && (
          <Suspense fallback={null}>
            <OverrideModal
              dealCode={bundle.meta.code}
              snapshotSequence={head?.sequence ?? 1}
              busy={busyAction === 'override'}
              onClose={() => setShowOverrideModal(false)}
              onSubmit={handleRecordOverride}
            />
          </Suspense>
        )}
      </>
    );
  }

  // Embedded Surface 3: Confluence Macro & Byline
  if (moduleKey === 'hurdle-memo-macro' || moduleKey === 'hurdle-confluence-byline') {
    if (!bundle) {
      return (
        <div className="h-panel h-body" style={{ color: 'var(--text-subtle)' }}>
          No Hurdle deal is linked to this Confluence page yet. Open Hurdle in Jira to link a deal.
        </div>
      );
    }
    return (
      <>
        {noticeBanner && <div style={{ padding: '12px 16px 0' }}>{noticeBanner}</div>}
        <ConfluenceMacroView
          bundle={bundle}
          activeResult={previewResult ?? bundle.latest}
          busyAction={busyAction}
          theme={theme}
          onSyncJira={handleSyncJira}
          onPullConfluence={handlePullConfluence}
        />
      </>
    );
  }

  // Full Project Page: Empty -> Portfolio -> Deal Detail
  if (!bootstrap || bootstrap.theses.length === 0) {
    return (
      <>
        {noticeBanner && (
          <div className="h-page" style={{ paddingBottom: 0 }}>
            {noticeBanner}
          </div>
        )}
        <EmptyState
          projects={bootstrap?.projects ?? []}
          defaultProjectKey={bootstrap?.capabilities.projectKey}
          confluenceAvailable={bootstrap?.confluenceAvailable ?? false}
          confluenceSpaces={bootstrap?.confluenceSpaces ?? []}
          busyAction={busyAction}
          onSeedDemo={handleSeedDemo}
          onCreateBlankDeal={(proj) => handleCreateDeal(undefined, undefined, proj)}
        />
      </>
    );
  }

  if (viewMode === 'portfolio' || !bundle) {
    return (
      <>
        {noticeBanner && (
          <div className="h-page" style={{ paddingBottom: 0 }}>
            {noticeBanner}
          </div>
        )}
        <PortfolioView
          deals={bootstrap.theses}
          projects={bootstrap.projects}
          defaultProjectKey={bootstrap.capabilities.projectKey}
          validatorHeartbeat={bootstrap.validatorHeartbeat}
          theme={theme}
          busyAction={busyAction}
          onSelectDeal={(id) => openDeal(id)}
          onOpenNewDeal={() => setShowNewDeal(true)}
          onSeedDemo={() =>
            handleSeedDemo({
              projectKey:
                bootstrap.capabilities.projectKey ?? bootstrap.projects[0]?.key,
              includeConfluence: bootstrap.confluenceAvailable,
            })
          }
          onResetDemo={handleResetDemo}
          onDeleteDeal={handleDeleteDeal}
          onAskRovo={async () => {
            const projectKey =
              bootstrap.capabilities.projectKey ?? bootstrap.projects[0]?.key ?? 'DEALS';
            const res = await openHurdleInRovo({
              dealTitle: 'acquisition portfolio',
              dealCode: projectKey,
              prompt:
                'Which deals in our portfolio are blocked or at risk right now, and why?',
            });
            if (!res.ok) {
              setNotice({
                kind: 'blocked',
                text: res.reason ?? 'Rovo is not enabled on this site.',
              });
            }
          }}
          onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
          onToggleAutoRevert={async (enabled) => {
            setBusyAction('toggleGuard');
            try {
              await hurdleApi.setAutoRevertGuard({ thesisId: 'all', enabled });
              await refreshBootstrap();
              setNotice({
                kind: 'cleared',
                text: enabled
                  ? 'Auto-revert guard enabled. Blocked deal tickets moved to Done will be returned automatically.'
                  : 'Auto-revert guard paused. Attach the hard workflow gate to block transitions.',
              });
            } catch (err) {
              setNotice({
                kind: 'blocked',
                text: err instanceof Error ? err.message : 'Could not update auto-revert guard.',
              });
            } finally {
              setBusyAction(null);
            }
          }}
        />
        {showNewDeal && (
          <Suspense fallback={null}>
            <NewDealModal
              projectKey={
                bootstrap.capabilities.projectKey ?? bootstrap.projects[0]?.key ?? 'KAN'
              }
              defaultIssueKey={bootstrap.theses[0]?.icIssueKey}
              busy={busyAction === 'createDeal'}
              onClose={() => setShowNewDeal(false)}
              onCreate={(input) => handleCreateDeal(input.title, input.code)}
              onImported={async (createdBundle) => {
                setShowNewDeal(false);
                setBundle(createdBundle);
                setViewMode('deal');
                await refreshBootstrap();
                setNotice({
                  kind: 'cleared',
                  text: `Imported ${createdBundle.meta.title} (${createdBundle.meta.code}).`,
                });
              }}
            />
          </Suspense>
        )}
      </>
    );
  }

  const activeResult = previewResult ?? bundle.latest;
  const head = bundle.auditTrail[bundle.auditTrail.length - 1];

  return (
    <>
      {noticeBanner && (
        <div className="h-page" style={{ paddingBottom: 0 }}>
          {noticeBanner}
        </div>
      )}

      <Suspense fallback={<SurfaceSkeleton surface="page" />}>
        <DealDetailView
          bundle={bundle}
          activeResult={activeResult}
          isPreviewing={previewResult !== null}
          isCalculatingPreview={isCalculatingPreview}
          presets={bootstrap.macroPresets}
          shocks={shocks}
          reviewDiff={reviewDiff}
          auditCheck={auditCheck}
          confluenceAvailable={bootstrap.confluenceAvailable}
          theme={theme}
          busyAction={busyAction}
          onBackToPortfolio={() => {
            setViewMode('portfolio');
            refreshBootstrap();
          }}
          onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
          onAskRovo={async () => {
            const cleanTitle = bundle.meta.title.replace(/\s*\(Acquisition\)$/i, '');
            const res = await openHurdleInRovo({
              dealTitle: cleanTitle,
              dealCode: bundle.meta.code,
            });
            if (!res.ok) {
              setNotice({
                kind: 'blocked',
                text: res.reason ?? 'Rovo is not enabled on this site.',
              });
            }
          }}
          onSyncJira={handleSyncJira}
          onPullConfluence={handlePullConfluence}
          onMarkReview={handleMarkReview}
          onOpenOverride={() => setShowOverrideModal(true)}
          onClearOverride={handleClearOverride}
          onEditNode={setEditingNode}
          onAddDiligence={setDiligenceNode}
          onChangeShock={handleChangeShock}
          onApplyPreset={handleApplyPreset}
          onResetSliders={handleResetSliders}
          onCommitScenario={handleCommitScenario}
          onVerifyAudit={handleVerifyAudit}
          onUpdateThresholds={async (patch) => {
            setBusyAction('updateThresholds');
            setNotice(null);
            try {
              const res = await hurdleApi.updateGateThresholds({
                thesisId: bundle.meta.id,
                ...patch,
              });
              setBundle(res.bundle);
              setPreviewResult(null);
              await refreshBootstrap();
              setNotice({
                kind: 'cleared',
                text: 'Updated committee rules and re-evaluated gate.',
              });
            } catch (err) {
              setNotice({
                kind: 'blocked',
                text: err instanceof Error ? err.message : 'Could not update committee rules.',
              });
            } finally {
              setBusyAction(null);
            }
          }}
          onSaveMilestone={async (input) => {
            setBusyAction('saveMilestone');
            try {
              const res = await hurdleApi.savePostCloseMilestone({
                thesisId: bundle.meta.id,
                ...input,
              });
              setBundle(res.bundle);
              setNotice({
                kind: 'cleared',
                text: `Saved post-close milestone "${input.title}".`,
              });
            } catch (err) {
              setNotice({
                kind: 'blocked',
                text: err instanceof Error ? err.message : 'Could not save milestone.',
              });
            } finally {
              setBusyAction(null);
            }
          }}
          onSyncMilestones={async () => {
            setBusyAction('syncMilestones');
            try {
              const res = await hurdleApi.syncPostCloseMilestones(bundle.meta.id);
              setBundle(res.bundle);
              setNotice({
                kind: 'cleared',
                text: 'Synced post-close milestones with Jira.',
              });
            } catch (err) {
              setNotice({
                kind: 'blocked',
                text: err instanceof Error ? err.message : 'Could not sync milestones.',
              });
            } finally {
              setBusyAction(null);
            }
          }}
        />
      </Suspense>

      {editingNode && (
        <Suspense fallback={null}>
          <EditNodeModal
            node={editingNode}
            busy={busyAction === 'editNode'}
            onClose={() => setEditingNode(null)}
            onSave={handleSaveNode}
          />
        </Suspense>
      )}

      {diligenceNode && (
        <Suspense fallback={null}>
          <AddDiligenceModal
            node={diligenceNode}
            projectKey={bundle.meta.projectKey}
            busy={busyAction === 'createDiligence'}
            onClose={() => setDiligenceNode(null)}
            onCreate={handleCreateDiligence}
          />
        </Suspense>
      )}

      {showOverrideModal && (
        <Suspense fallback={null}>
          <OverrideModal
            dealCode={bundle.meta.code}
            snapshotSequence={head?.sequence ?? 1}
            busy={busyAction === 'override'}
            onClose={() => setShowOverrideModal(false)}
            onSubmit={handleRecordOverride}
          />
        </Suspense>
      )}
    </>
  );
}

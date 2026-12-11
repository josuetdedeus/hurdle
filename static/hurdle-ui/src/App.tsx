import React, { useCallback, useEffect, useRef, useState } from 'react';
import { view } from '@forge/bridge';
import { hurdleApi } from './api';
import { DealDetailView } from './components/DealDetailView';
import { EmptyState } from './components/EmptyState';
import {
  ConfluenceMacroView,
  IssueContextGlance,
  IssuePanelView,
} from './components/IssueSurfaces';
import {
  AddDiligenceModal,
  EditNodeModal,
  NewDealModal,
  OverrideModal,
} from './components/Modals';
import { PortfolioView } from './components/PortfolioView';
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
  // Default to Atlassian Light Mode; auto-syncs with Jira dark mode via view.theme.enable()
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [bootstrap, setBootstrap] = useState<SiteBootstrapResponse | null>(null);
  const [viewMode, setViewMode] = useState<'portfolio' | 'deal'>('portfolio');
  const [bundle, setBundle] = useState<ThesisBundle | null>(null);
  const [reviewDiff, setReviewDiff] = useState<SnapshotDiffResult | null>(null);
  const [previewResult, setPreviewResult] = useState<SimulationResult | null>(null);
  const [shocks, setShocks] = useState<Record<string, ShockDelta>>({});
  const [auditCheck, setAuditCheck] = useState<AuditVerificationResult | null>(null);

  const [editingNode, setEditingNode] = useState<AssumptionNode | null>(null);
  const [diligenceNode, setDiligenceNode] = useState<AssumptionNode | null>(null);
  const [showOverrideModal, setShowOverrideModal] = useState(false);
  const [showNewDeal, setShowNewDeal] = useState(false);

  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ kind: 'cleared' | 'blocked'; text: string } | null>(
    null,
  );

  const previewTimerRef = useRef<number | null>(null);
  const previewSeqRef = useRef(0);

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
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const openDeal = useCallback(async (thesisId: string) => {
    const [bundleRes, diffRes] = await Promise.all([
      hurdleApi.getThesisBundle(thesisId),
      hurdleApi.getChangesSinceLastReview(thesisId).catch(() => ({ ok: true, diff: null })),
    ]);
    setBundle(bundleRes.bundle);
    setReviewDiff(diffRes.diff);
    setPreviewResult(null);
    setShocks({});
    setAuditCheck(null);
    setViewMode('deal');
  }, []);

  const loadWorkspace = useCallback(
    async (preferredDealId?: string) => {
      setLoading(true);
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
        setNotice({
          kind: 'blocked',
          text: err instanceof Error ? err.message : 'Failed to load Hurdle.',
        });
      } finally {
        setLoading(false);
      }
    },
    [openDeal],
  );

  useEffect(() => {
    loadWorkspace();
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
      const list = Object.values(nextShocks).filter(
        (s) => Math.abs(s.delta) > 1e-9,
      );
      if (list.length === 0) {
        setPreviewResult(null);
        return;
      }

      const seq = ++previewSeqRef.current;
      previewTimerRef.current = window.setTimeout(async () => {
        try {
          const res = await hurdleApi.runShockPreview({ thesisId, shocks: list });
          if (seq === previewSeqRef.current) {
            setPreviewResult(res.result);
          }
        } catch (err) {
          if (seq === previewSeqRef.current) {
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
    setShocks({});
    setPreviewResult(null);
  };

  const handleCommitScenario = async (note: string, postJiraComment: boolean) => {
    if (!bundle) return;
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
      setNotice({
        kind: 'cleared',
        text: `Saved scenario snapshot (#${res.bundle.auditTrail.length}).`,
      });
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
        text: `Seeded 3 acquisition deals (${res.createdIssueKeys.length} Jira issues${res.confluencePageId ? ' + Confluence memo' : ''}).`,
      });
    } catch (err) {
      setNotice({
        kind: 'blocked',
        text: err instanceof Error ? err.message : 'Demo seed failed.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleResetDemo = async () => {
    setBusyAction('resetDemo');
    setNotice(null);
    try {
      const res = await hurdleApi.resetDemoWorkspace({ deleteAtlassianArtifacts: true });
      setNotice({
        kind: 'cleared',
        text: `Removed ${res.removedThesisIds.length} demo deals and ${res.deletedIssueKeys.length} Jira issues.`,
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
            : 'All linked Jira tickets are up to date.',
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
      const warnText = res.warnings.length > 0 ? ` Note: ${res.warnings[0]}` : '';
      setNotice({
        kind: 'cleared',
        text: `Re-read ${res.updatedNodeKeys.length} driver(s) from "${res.pageTitle}".${warnText}`,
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
      setNotice({
        kind: 'cleared',
        text: `Marked Snapshot #${res.bundle.auditTrail.length} as committee review baseline.`,
      });
    } catch (err) {
      setNotice({
        kind: 'blocked',
        text: err instanceof Error ? err.message : 'Could not mark review.',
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
      setNotice({
        kind: 'cleared',
        text: 'Committee override recorded for the current snapshot.',
      });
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
      setNotice({ kind: 'cleared', text: `Updated and verified "${input.nodeKey}".` });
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
      setNotice({
        kind: 'cleared',
        text: `Created Jira check ${res.issueKey} linked to ${input.nodeKey}.`,
      });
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

  const moduleKey = bootstrap?.capabilities.moduleKey ?? 'hurdle-project-page';

  if (loading) {
    return (
      <div className="ads-panel" style={{ color: 'var(--text-subtle)', fontSize: 13 }}>
        Loading Hurdle...
      </div>
    );
  }

  // Embedded Surface 1: Jira Issue Context sidebar glance
  if (moduleKey === 'hurdle-issue-context') {
    if (!bundle) {
      return (
        <div className="ads-glance" style={{ fontSize: 12, color: 'var(--text-subtle)' }}>
          Not linked to a Hurdle deal.
        </div>
      );
    }
    return (
      <IssueContextGlance
        bundle={bundle}
        activeResult={previewResult ?? bundle.latest}
        busyAction={busyAction}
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
        {notice && (
          <div className={`ads-section-msg ${notice.kind}`} style={{ margin: '10px 16px 0' }}>
            <span>{notice.text}</span>
            <button className="ads-btn ads-btn-sm ads-btn-subtle" onClick={() => setNotice(null)}>
              Dismiss
            </button>
          </div>
        )}
        <IssuePanelView
          bundle={bundle}
          activeResult={previewResult ?? bundle.latest}
          busyAction={busyAction}
          onSyncJira={handleSyncJira}
          onOpenOverride={() => setShowOverrideModal(true)}
        />
        {showOverrideModal && (
          <OverrideModal
            dealCode={bundle.meta.code}
            snapshotSequence={head?.sequence ?? 1}
            busy={busyAction === 'override'}
            onClose={() => setShowOverrideModal(false)}
            onSubmit={handleRecordOverride}
          />
        )}
      </>
    );
  }

  // Embedded Surface 3: Confluence Macro & Byline
  if (moduleKey === 'hurdle-memo-macro' || moduleKey === 'hurdle-confluence-byline') {
    if (!bundle) {
      return (
        <div className="ads-panel" style={{ fontSize: 12.5, color: 'var(--text-subtle)' }}>
          No Hurdle deal is linked to this Confluence page yet. Open Hurdle in Jira to seed or
          link a deal.
        </div>
      );
    }
    return (
      <>
        {notice && (
          <div className={`ads-section-msg ${notice.kind}`} style={{ margin: '10px 16px 0' }}>
            <span>{notice.text}</span>
            <button className="ads-btn ads-btn-sm ads-btn-subtle" onClick={() => setNotice(null)}>
              Dismiss
            </button>
          </div>
        )}
        <ConfluenceMacroView
          bundle={bundle}
          activeResult={previewResult ?? bundle.latest}
          busyAction={busyAction}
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
        {notice && (
          <div className="ads-page" style={{ paddingBottom: 0 }}>
            <div className={`ads-section-msg ${notice.kind}`}>
              <span>{notice.text}</span>
              <button className="ads-btn ads-btn-sm ads-btn-subtle" onClick={() => setNotice(null)}>
                Dismiss
              </button>
            </div>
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
        {notice && (
          <div className="ads-page" style={{ paddingBottom: 0 }}>
            <div className={`ads-section-msg ${notice.kind}`}>
              <span>{notice.text}</span>
              <button className="ads-btn ads-btn-sm ads-btn-subtle" onClick={() => setNotice(null)}>
                Dismiss
              </button>
            </div>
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
          onResetDemo={handleResetDemo}
          onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
        />
        {showNewDeal && (
          <NewDealModal
            projectKey={bootstrap.capabilities.projectKey ?? bootstrap.projects[0]?.key ?? 'KAN'}
            busy={busyAction === 'createDeal'}
            onClose={() => setShowNewDeal(false)}
            onCreate={(input) => handleCreateDeal(input.title, input.code)}
          />
        )}
      </>
    );
  }

  const activeResult = previewResult ?? bundle.latest;
  const head = bundle.auditTrail[bundle.auditTrail.length - 1];

  return (
    <>
      {notice && (
        <div className="ads-page" style={{ paddingBottom: 0 }}>
          <div className={`ads-section-msg ${notice.kind}`}>
            <span>{notice.text}</span>
            <button className="ads-btn ads-btn-sm ads-btn-subtle" onClick={() => setNotice(null)}>
              Dismiss
            </button>
          </div>
        </div>
      )}

      <DealDetailView
        bundle={bundle}
        activeResult={activeResult}
        isPreviewing={previewResult !== null}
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
      />

      {editingNode && (
        <EditNodeModal
          node={editingNode}
          busy={busyAction === 'editNode'}
          onClose={() => setEditingNode(null)}
          onSave={handleSaveNode}
        />
      )}

      {diligenceNode && (
        <AddDiligenceModal
          node={diligenceNode}
          projectKey={bundle.meta.projectKey}
          busy={busyAction === 'createDiligence'}
          onClose={() => setDiligenceNode(null)}
          onCreate={handleCreateDiligence}
        />
      )}

      {showOverrideModal && (
        <OverrideModal
          dealCode={bundle.meta.code}
          snapshotSequence={head?.sequence ?? 1}
          busy={busyAction === 'override'}
          onClose={() => setShowOverrideModal(false)}
          onSubmit={handleRecordOverride}
        />
      )}
    </>
  );
}

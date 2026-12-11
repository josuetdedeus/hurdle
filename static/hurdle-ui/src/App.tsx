import React, { useCallback, useEffect, useRef, useState } from 'react';
import { view } from '@forge/bridge';
import { hurdleApi } from './api';
import { CausalFlow } from './components/CausalFlow';
import { CompactPanel } from './components/CompactPanel';
import { EmptyState } from './components/EmptyState';
import {
  AddDiligenceModal,
  EditNodeModal,
  NewDealModal,
} from './components/Modals';
import { QuantDrawer } from './components/QuantDrawer';
import { ShockLabRail } from './components/ShockLabRail';
import { VerdictBar } from './components/VerdictBar';
import type {
  AssumptionNode,
  AuditVerificationResult,
  MacroShockPreset,
  ShockDelta,
  SimulationResult,
  SiteBootstrapResponse,
  ThesisBundle,
  ValuationModelType,
} from './types';

export function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [bootstrap, setBootstrap] = useState<SiteBootstrapResponse | null>(null);
  const [bundle, setBundle] = useState<ThesisBundle | null>(null);
  const [previewResult, setPreviewResult] = useState<SimulationResult | null>(null);
  const [shocks, setShocks] = useState<Record<string, ShockDelta>>({});
  const [activeNodeKey, setActiveNodeKey] = useState<string | null>(null);
  const [showProofs, setShowProofs] = useState(false);
  const [showQuantDrawer, setShowQuantDrawer] = useState(false);
  const [auditCheck, setAuditCheck] = useState<AuditVerificationResult | null>(null);

  const [editingNode, setEditingNode] = useState<AssumptionNode | null>(null);
  const [diligenceNode, setDiligenceNode] = useState<AssumptionNode | null>(null);
  const [showNewDeal, setShowNewDeal] = useState(false);

  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; text: string } | null>(
    null,
  );

  const previewTimerRef = useRef<number | null>(null);
  const previewSeqRef = useRef(0);

  // Sync Atlassian adaptive theme on mount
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

  const loadWorkspace = useCallback(async (preferredThesisId?: string) => {
    setLoading(true);
    try {
      const boot = await hurdleApi.getBootstrap();
      setBootstrap(boot);
      const targetId = preferredThesisId ?? boot.activeThesisId ?? undefined;
      if (targetId) {
        const res = await hurdleApi.getThesisBundle(targetId);
        setBundle(res.bundle);
        setPreviewResult(null);
        setShocks({});
        setAuditCheck(null);
      } else {
        setBundle(null);
        setPreviewResult(null);
        setShocks({});
      }
    } catch (err) {
      setNotice({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Failed to load Hurdle workspace.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  // Debounced live Monte Carlo shock preview (<100ms feel)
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
          const res = await hurdleApi.runShockPreview({
            thesisId,
            shocks: list,
          });
          if (seq === previewSeqRef.current) {
            setPreviewResult(res.result);
          }
        } catch (err) {
          if (seq === previewSeqRef.current) {
            setNotice({
              kind: 'error',
              text: err instanceof Error ? err.message : 'Shock preview failed.',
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
    if (!shock) {
      delete next[nodeKey];
    } else {
      next[nodeKey] = shock;
    }
    setShocks(next);
    triggerLivePreview(bundle.meta.id, next);
  };

  const handleApplyPreset = (preset: MacroShockPreset) => {
    if (!bundle) return;
    const next: Record<string, ShockDelta> = {};
    for (const s of preset.shocks) {
      next[s.nodeKey] = s;
    }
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
      setNotice({
        kind: 'success',
        text: `Committed scenario (${res.bundle.latest.gateStatus}) to SHA-256 audit chain.`,
      });
      const boot = await hurdleApi.getBootstrap();
      setBootstrap(boot);
    } catch (err) {
      setNotice({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Failed to commit scenario.',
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
      setBundle(res.bundle);
      setPreviewResult(null);
      setShocks({});
      const boot = await hurdleApi.getBootstrap();
      setBootstrap(boot);
      const warnSuffix =
        res.warnings.length > 0 ? ` (${res.warnings[0]})` : '';
      setNotice({
        kind: 'success',
        text: `Seeded ${res.bundle.meta.code}: IC ticket ${res.icIssueKey} + ${res.createdIssueKeys.length - 1} Jira diligence checks${res.confluencePageId ? ' + Confluence Memo' : ''}.${warnSuffix}`,
      });
    } catch (err) {
      setNotice({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Demo Seed failed.',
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
      });
      setNotice({
        kind: 'success',
        text: `Demo reset complete. Cleaned ${res.deletedIssueKeys.length} Jira issues and ${res.deletedPageIds.length} Confluence page(s).`,
      });
      await loadWorkspace();
    } catch (err) {
      setNotice({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Demo reset failed.',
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
      setNotice({
        kind: 'success',
        text:
          res.updatedKeys.length > 0
            ? `Synced Jira updates for ${res.updatedKeys.join(', ')}. Gate: ${res.bundle.latest.gateStatus}.`
            : `Jira bindings verified live. Gate: ${res.bundle.latest.gateStatus}.`,
      });
      const boot = await hurdleApi.getBootstrap();
      setBootstrap(boot);
    } catch (err) {
      setNotice({
        kind: 'error',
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
      const res = await hurdleApi.syncFromConfluence({
        thesisId: bundle.meta.id,
      });
      setBundle(res.bundle);
      setPreviewResult(null);
      setShocks({});
      setNotice({
        kind: 'success',
        text: `Pulled ${res.updatedNodeKeys.length} updated & ${res.addedNodeKeys.length} new assumptions from "${res.pageTitle}".`,
      });
    } catch (err) {
      setNotice({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Confluence sync failed.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handlePushConfluence = async () => {
    if (!bundle) return;
    setBusyAction('pushConfluence');
    setNotice(null);
    try {
      const res = await hurdleApi.pushToConfluence({
        thesisId: bundle.meta.id,
      });
      setNotice({
        kind: 'success',
        text: `Updated Confluence memo (version ${res.versionNumber}) with live Gate verdict.`,
      });
    } catch (err) {
      setNotice({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Confluence push failed.',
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
      setNotice({
        kind: 'success',
        text: `Updated & verified "${input.nodeKey}". Gate: ${res.bundle.latest.gateStatus}.`,
      });
    } catch (err) {
      setNotice({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Failed to update node.',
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
      setNotice({
        kind: 'success',
        text: `Created Jira diligence task ${res.issueKey} bound to ${input.nodeKey}.`,
      });
    } catch (err) {
      setNotice({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Failed to create Jira task.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleCreateTemplate = async (
    template: ValuationModelType,
    projectKey?: string,
    title?: string,
    code?: string,
  ) => {
    setBusyAction('createTemplate');
    setNotice(null);
    try {
      const res = await hurdleApi.createThesisFromTemplate({
        template,
        projectKey: projectKey ?? bootstrap?.capabilities.projectKey ?? bootstrap?.projects[0]?.key,
        title,
        code,
      });
      setBundle(res.bundle);
      setPreviewResult(null);
      setShocks({});
      setShowNewDeal(false);
      const boot = await hurdleApi.getBootstrap();
      setBootstrap(boot);
      setNotice({
        kind: 'success',
        text: `Created ${res.bundle.meta.code} (${res.bundle.meta.title}).`,
      });
    } catch (err) {
      setNotice({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Failed to create thesis.',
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
        kind: 'error',
        text: err instanceof Error ? err.message : 'Audit check failed.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const isCompactSurface =
    bootstrap?.capabilities.moduleKey === 'hurdle-issue-panel' ||
    bootstrap?.capabilities.moduleKey === 'hurdle-confluence-byline';

  if (loading) {
    return (
      <div className={isCompactSurface ? 'hurdle-compact' : 'hurdle-shell'}>
        <div className="card">
          <div className="card-body" style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)' }}>
            Loading Hurdle Risk Engine...
          </div>
        </div>
      </div>
    );
  }

  if (!bundle) {
    return (
      <div className={isCompactSurface ? 'hurdle-compact' : 'hurdle-shell'}>
        {notice && (
          <div className={`banner ${notice.kind}`}>
            <span>{notice.text}</span>
            <button className="btn btn-xs btn-ghost" onClick={() => setNotice(null)}>
              ✕
            </button>
          </div>
        )}
        <EmptyState
          projects={bootstrap?.projects ?? []}
          defaultProjectKey={bootstrap?.capabilities.projectKey}
          confluenceAvailable={bootstrap?.confluenceAvailable ?? false}
          confluenceSpaces={bootstrap?.confluenceSpaces ?? []}
          busyAction={busyAction}
          onSeedDemo={handleSeedDemo}
          onCreateTemplate={(tpl, proj) => handleCreateTemplate(tpl, proj)}
        />
      </div>
    );
  }

  const activeResult = previewResult ?? bundle.latest;
  const isPreviewing = previewResult !== null;
  const shockedKeys = new Set(
    Object.values(shocks)
      .filter((s) => Math.abs(s.delta) > 1e-9)
      .map((s) => s.nodeKey),
  );

  if (isCompactSurface) {
    return (
      <>
        {notice && (
          <div className={`banner ${notice.kind}`} style={{ margin: '8px 14px 0' }}>
            <span>{notice.text}</span>
            <button className="btn btn-xs btn-ghost" onClick={() => setNotice(null)}>
              ✕
            </button>
          </div>
        )}
        <CompactPanel
          bundle={bundle}
          activeResult={activeResult}
          presets={bootstrap?.macroPresets ?? []}
          isPreviewing={isPreviewing}
          busyAction={busyAction}
          onApplyPreset={handleApplyPreset}
          onResetSliders={handleResetSliders}
          onSyncJira={handleSyncJira}
          onPullConfluence={
            bootstrap?.confluenceAvailable ? handlePullConfluence : undefined
          }
        />
      </>
    );
  }

  return (
    <div className="hurdle-shell">
      {notice && (
        <div className={`banner ${notice.kind}`}>
          <span>{notice.text}</span>
          <button className="btn btn-xs btn-ghost" onClick={() => setNotice(null)}>
            ✕
          </button>
        </div>
      )}

      <VerdictBar
        bundle={bundle}
        activeResult={activeResult}
        isPreviewing={isPreviewing}
        theses={bootstrap?.theses ?? []}
        theme={theme}
        showProofs={showProofs}
        showQuantDrawer={showQuantDrawer}
        busyAction={busyAction}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onSelectThesis={(id) => loadWorkspace(id)}
        onToggleProofs={() => setShowProofs((v) => !v)}
        onToggleQuantDrawer={() => {
          setShowQuantDrawer((v) => {
            const next = !v;
            if (next && !auditCheck) {
              handleVerifyAudit();
            }
            return next;
          });
        }}
        onSyncJira={handleSyncJira}
        onOpenNewDeal={() => setShowNewDeal(true)}
        onResetDemo={handleResetDemo}
      />

      <div className="workspace-grid">
        <CausalFlow
          bundle={bundle}
          activeResult={activeResult}
          activeNodeKey={activeNodeKey}
          shockedKeys={shockedKeys}
          onHoverNode={setActiveNodeKey}
          onEditNode={setEditingNode}
          onAddDiligence={setDiligenceNode}
        />

        <ShockLabRail
          bundle={bundle}
          activeResult={activeResult}
          presets={bootstrap?.macroPresets ?? []}
          shocks={shocks}
          confluenceAvailable={bootstrap?.confluenceAvailable ?? false}
          busyAction={busyAction}
          onChangeShock={handleChangeShock}
          onApplyPreset={handleApplyPreset}
          onResetSliders={handleResetSliders}
          onCommitScenario={handleCommitScenario}
          onPullConfluence={handlePullConfluence}
          onPushConfluence={handlePushConfluence}
          onHoverNode={setActiveNodeKey}
        />
      </div>

      {showQuantDrawer && (
        <QuantDrawer
          bundle={bundle}
          activeResult={activeResult}
          auditCheck={auditCheck}
          busyAction={busyAction}
          onVerifyAudit={handleVerifyAudit}
        />
      )}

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

      {showNewDeal && (
        <NewDealModal
          projectKey={bundle.meta.projectKey}
          busy={busyAction === 'createTemplate'}
          onClose={() => setShowNewDeal(false)}
          onCreate={(input) =>
            handleCreateTemplate(
              input.template,
              bundle.meta.projectKey,
              input.title || undefined,
              input.code || undefined,
            )
          }
        />
      )}
    </div>
  );
}

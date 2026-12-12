import React, { useState } from 'react';
import { NavArrowDown, NavArrowUp } from 'iconoir-react';
import signalBg from '../brand/signal-bg.jpg';
import type { ConfluenceSpaceInfo, SiteProject } from '../types';
import { BrandAsset } from './BrandAssets';
import { CornerCrosshairs } from './CornerCrosshairs';
import { GlassSurface } from './GlassSurface';

interface EmptyStateProps {
  projects: SiteProject[];
  defaultProjectKey?: string;
  confluenceAvailable: boolean;
  confluenceSpaces: ConfluenceSpaceInfo[];
  busyAction: string | null;
  onSeedDemo: (params: {
    projectKey?: string;
    spaceId?: string;
    includeConfluence: boolean;
  }) => void;
  onCreateBlankDeal: (projectKey?: string) => void;
}

/**
 * Signal Empty State:
 * Brand green backdrop, official white mark, thin corner crosshairs,
 * one line of copy, and one primary button ("Load the demo portfolio").
 */
export const EmptyState: React.FC<EmptyStateProps> = ({
  projects,
  defaultProjectKey,
  confluenceAvailable,
  confluenceSpaces,
  busyAction,
  onSeedDemo,
  onCreateBlankDeal,
}) => {
  const hurdleSpace = confluenceSpaces.find(
    (s) => /hurdle/i.test(s.name) || /hurdle/i.test(s.key),
  );
  const [selectedProject, setSelectedProject] = useState(
    defaultProjectKey ?? projects[0]?.key ?? '',
  );
  const [selectedSpace, setSelectedSpace] = useState(hurdleSpace?.id ?? '');
  const [includeConfluence, setIncludeConfluence] = useState(
    confluenceAvailable && Boolean(hurdleSpace),
  );
  const [showOptions, setShowOptions] = useState(projects.length > 1);

  return (
    <div className="h-page" style={{ maxWidth: 864, paddingTop: 40 }}>
      <div
        className="h-hero-band"
        style={{
          backgroundImage: `url(${signalBg})`,
          padding: '64px 48px',
          minHeight: 420,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          marginBottom: 16,
        }}
      >
        <CornerCrosshairs tone="light" inset={20} />

        <div className="h-hero-inner" style={{ maxWidth: 560, width: '100%' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 32 }}>
            <BrandAsset variant="lockup-white" height={32} alt="Hurdle" />
          </div>

          <h1
            className="h-h1"
            style={{
              margin: '0 0 32px',
              color: 'var(--signal-mist)',
              fontWeight: 500,
            }}
          >
            Stop acquisition deals in Jira when market shifts or diligence checks break the numbers.
          </h1>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
            <button
              className="h-btn h-btn-hero-primary"
              style={{ height: 40, padding: '0 24px' }}
              disabled={busyAction !== null}
              onClick={() =>
                onSeedDemo({
                  projectKey: selectedProject || undefined,
                  spaceId: includeConfluence && selectedSpace ? selectedSpace : undefined,
                  includeConfluence: includeConfluence && Boolean(selectedSpace),
                })
              }
            >
              {busyAction === 'seedDemo' ? 'Loading demo portfolio...' : 'Load the demo portfolio'}
            </button>

            <button
              className="h-btn h-btn-hero-ghost"
              style={{ height: 40, padding: '0 16px' }}
              disabled={busyAction !== null}
              onClick={() => onCreateBlankDeal(selectedProject || undefined)}
            >
              Create blank deal
            </button>
          </div>

          {(projects.length > 0 || confluenceSpaces.length > 0) && (
            <div style={{ marginTop: 32 }}>
              <button
                type="button"
                className="h-btn-link h-caption"
                style={{ color: 'rgba(243, 245, 238, 0.84)' }}
                onClick={() => setShowOptions((v) => !v)}
              >
                Demo target: {selectedProject || 'Current Jira project'}
                {includeConfluence ? ' + Confluence memo' : ' (Jira only)'}
                {showOptions ? (
                  <NavArrowUp width={16} height={16} strokeWidth={1.5} />
                ) : (
                  <NavArrowDown width={16} height={16} strokeWidth={1.5} />
                )}
              </button>

              {showOptions && (
                <GlassSurface
                  variant="clear"
                  style={{
                    marginTop: 16,
                    textAlign: 'left',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                    gap: 16,
                  }}
                >
                  <div className="h-field" style={{ marginBottom: 0 }}>
                    <label style={{ color: 'rgba(243, 245, 238, 0.84)' }}>Jira project</label>
                    <select
                      className="h-select"
                      value={selectedProject}
                      onChange={(e) => setSelectedProject(e.target.value)}
                    >
                      {projects.map((p) => (
                        <option key={p.id} value={p.key}>
                          {p.key} · {p.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {confluenceAvailable && confluenceSpaces.length > 0 && (
                    <div className="h-field" style={{ marginBottom: 0 }}>
                      <label style={{ color: 'rgba(243, 245, 238, 0.84)' }}>
                        Confluence memo (optional)
                      </label>
                      <label
                        className="h-caption"
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          marginTop: 4,
                          marginBottom: includeConfluence ? 8 : 0,
                          color: 'var(--signal-mist)',
                          cursor: 'pointer',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={includeConfluence}
                          onChange={(e) => setIncludeConfluence(e.target.checked)}
                        />
                        Also create a sample Confluence memo
                      </label>
                      {includeConfluence && (
                        <select
                          className="h-select"
                          value={selectedSpace}
                          onChange={(e) => setSelectedSpace(e.target.value)}
                          aria-label="Confluence space"
                        >
                          <option value="">Choose a Confluence space...</option>
                          {confluenceSpaces.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.key} · {s.name}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  )}
                </GlassSurface>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="h-footer" style={{ marginTop: 16 }}>
        <span>All calculations stay inside your Atlassian site.</span>
      </div>
    </div>
  );
};

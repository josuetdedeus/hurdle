import React from 'react';

interface SkeletonProps {
  surface?: string;
}

/**
 * Layout-shaped skeleton loader for Hurdle surfaces.
 * Uses calm neutral shimmer respecting `prefers-reduced-motion`.
 */
export const SurfaceSkeleton: React.FC<SkeletonProps> = ({ surface = 'hurdle-project-page' }) => {
  if (surface === 'hurdle-issue-context') {
    return (
      <div className="h-glance" aria-busy="true" aria-label="Loading Hurdle gate">
        <div className="h-skel" style={{ width: 96, height: 22, borderRadius: 9999, marginBottom: 8 }} />
        <div className="h-skel" style={{ width: '92%', height: 14, marginBottom: 8 }} />
        <div className="h-skel" style={{ width: '70%', height: 12 }} />
      </div>
    );
  }

  if (surface === 'hurdle-issue-panel' || surface === 'hurdle-memo-macro' || surface === 'hurdle-confluence-byline') {
    return (
      <div className="h-panel" aria-busy="true" aria-label="Loading Hurdle gate">
        <div className="h-card" style={{ padding: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div className="h-skel" style={{ width: 104, height: 24, borderRadius: 9999 }} />
              <div className="h-skel" style={{ width: 220, height: 18 }} />
            </div>
            <div className="h-skel" style={{ width: 108, height: 32, borderRadius: 6 }} />
          </div>
          <div className="h-skel" style={{ width: '78%', height: 14, marginBottom: 16 }} />
          <div className="h-metric-grid" style={{ marginBottom: 16 }}>
            <div className="h-skel" style={{ height: 84, borderRadius: 10 }} />
            <div className="h-skel" style={{ height: 84, borderRadius: 10 }} />
            <div className="h-skel" style={{ height: 84, borderRadius: 10 }} />
          </div>
          <div className="h-skel" style={{ height: 148, borderRadius: 10 }} />
        </div>
      </div>
    );
  }

  return (
    <div className="h-page" aria-busy="true" aria-label="Loading Hurdle">
      <div className="h-skel" style={{ height: 136, borderRadius: 16, marginBottom: 24 }} />
      <div className="h-metric-grid" style={{ marginBottom: 24 }}>
        <div className="h-skel" style={{ height: 96, borderRadius: 10 }} />
        <div className="h-skel" style={{ height: 96, borderRadius: 10 }} />
        <div className="h-skel" style={{ height: 96, borderRadius: 10 }} />
      </div>
      <div className="h-skel" style={{ height: 260, borderRadius: 10, marginBottom: 24 }} />
      <div className="h-skel" style={{ height: 220, borderRadius: 10 }} />
    </div>
  );
};

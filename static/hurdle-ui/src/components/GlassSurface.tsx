import React from 'react';
import { Glass } from 'glisse';

interface GlassSurfaceProps {
  children: React.ReactNode;
  variant?: 'clear' | 'regular';
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Liquid Glass container backed by Glisse (`glisse`), scoped strictly to surfaces
 * over the Signal green header backdrop (floating verdict bar, scenario rail).
 * Includes CSS solid fallback for `prefers-reduced-transparency` and browsers
 * without `backdrop-filter`.
 */
export const GlassSurface: React.FC<GlassSurfaceProps> = ({
  children,
  variant = 'clear',
  className = '',
  style,
}) => (
  <Glass
    variant={variant}
    className={`h-glass-surface ${className}`.trim()}
    style={style}
  >
    {children}
  </Glass>
);

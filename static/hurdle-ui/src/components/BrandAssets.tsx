import React from 'react';
import appIconSvg from '../brand/hurdle-app-icon.svg';
import markDeepSvg from '../brand/hurdle-mark-deep.svg';
import markMistSvg from '../brand/hurdle-mark-mist.svg';
import markWhiteSvg from '../brand/hurdle-mark-white.svg';
import lockupDeepSvg from '../brand/hurdle-lockup-deep.svg';
import lockupMistSvg from '../brand/hurdle-lockup-mist.svg';
import lockupWhiteSvg from '../brand/hurdle-lockup-white.svg';

interface BrandAssetProps {
  height?: number;
  variant?: 'app-icon' | 'mark-deep' | 'mark-mist' | 'mark-white' | 'lockup-deep' | 'lockup-mist' | 'lockup-white';
  alt?: string;
}

const SRC_MAP: Record<NonNullable<BrandAssetProps['variant']>, string> = {
  'app-icon': appIconSvg,
  'mark-deep': markDeepSvg,
  'mark-mist': markMistSvg,
  'mark-white': markWhiteSvg,
  'lockup-deep': lockupDeepSvg,
  'lockup-mist': lockupMistSvg,
  'lockup-white': lockupWhiteSvg,
};

/**
 * Renders official Signal brand kit SVG files directly without redrawing.
 */
export const BrandAsset: React.FC<BrandAssetProps> = ({
  height = 24,
  variant = 'app-icon',
  alt = 'Hurdle',
}) => (
  <img
    src={SRC_MAP[variant]}
    alt={alt}
    height={height}
    style={{
      height,
      width: 'auto',
      display: 'block',
      flexShrink: 0,
      userSelect: 'none',
    }}
    draggable={false}
  />
);

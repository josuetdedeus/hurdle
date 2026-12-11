import React from 'react';

interface CornerCrosshairsProps {
  tone?: 'light' | 'dark';
  inset?: number;
}

/**
 * Thin corner crosshair marks (+) as specified in the Signal brand guide.
 * The sole decorative device across Hurdle hero bands and empty states.
 */
export const CornerCrosshairs: React.FC<CornerCrosshairsProps> = ({
  tone = 'light',
  inset = 16,
}) => {
  const stroke = tone === 'light' ? 'rgba(243, 245, 238, 0.42)' : 'rgba(15, 36, 16, 0.28)';
  const corners: Array<React.CSSProperties> = [
    { top: inset, left: inset },
    { top: inset, right: inset },
    { bottom: inset, left: inset },
    { bottom: inset, right: inset },
  ];

  return (
    <>
      {corners.map((pos, idx) => (
        <svg
          key={idx}
          width="11"
          height="11"
          viewBox="0 0 11 11"
          aria-hidden="true"
          style={{
            position: 'absolute',
            ...pos,
            pointerEvents: 'none',
            zIndex: 2,
          }}
        >
          <line x1="5.5" y1="0" x2="5.5" y2="11" stroke={stroke} strokeWidth="1" />
          <line x1="0" y1="5.5" x2="11" y2="5.5" stroke={stroke} strokeWidth="1" />
        </svg>
      ))}
    </>
  );
};

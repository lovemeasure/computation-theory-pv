import React from 'react';
import {Easing, interpolate} from 'remotion';
import {b, clamp} from '../lib/anim';
import {LABEL} from '../lib/fonts';
import {DARK_DIM, INK, WHITE} from '../lib/palette';

export type Theme = 'dark' | 'light';

export const THEME = {
  dark: {fg: WHITE, dim: DARK_DIM, bg: 'rgba(4,6,11,0.9)'},
  light: {fg: INK, dim: '#7a7a7a', bg: 'rgba(243,242,238,0.96)'},
} as const;

export type PanelRow = {k: string; v: React.ReactNode; at: number};

// SCP-style object header in the top-left corner.
export const Panel: React.FC<{
  frame: number;
  rows: PanelRow[];
  theme: Theme;
  // Beat at which the whole panel slides away.
  until?: number;
}> = ({frame, rows, theme, until}) => {
  const c = THEME[theme];
  const out = until === undefined ? 0 : interpolate(frame, [b(until) - 4, b(until)], [0, 1], clamp);
  // nothing (not even the bar) until the first row arrives
  if (out >= 1 || rows.every((r) => frame < b(r.at))) return null;
  return (
    <div
      style={{
        position: 'absolute',
        left: 64,
        top: 56,
        padding: '18px 28px',
        borderLeft: `6px solid ${c.fg}`,
        background: c.bg,
        fontFamily: LABEL,
        fontSize: 31,
        lineHeight: 1.6,
        whiteSpace: 'nowrap',
        display: 'grid',
        gridTemplateColumns: 'auto auto',
        columnGap: 28,
        opacity: 1 - out,
        transform: `translateX(${-out * 40}px)`,
      }}
    >
      {rows.map((r) => {
        const t = interpolate(frame, [b(r.at), b(r.at) + 6], [0, 1], {
          ...clamp,
          easing: Easing.out(Easing.cubic),
        });
        // rows not shown yet still take their width (with no height), so the columns never shift when they arrive
        const hidden: React.CSSProperties = t <= 0 ? {height: 0, overflow: 'hidden', visibility: 'hidden'} : {};
        return (
          <React.Fragment key={r.k}>
            <div style={{color: c.dim, opacity: t, transform: `translateX(${(1 - t) * -30}px)`, ...hidden}}>{r.k}</div>
            <div style={{color: c.fg, opacity: t, transform: `translateX(${(1 - t) * -30}px)`, ...hidden}}>{r.v}</div>
          </React.Fragment>
        );
      })}
    </div>
  );
};

export const Sup: React.FC<{children: React.ReactNode}> = ({children}) => (
  <sup style={{fontSize: '0.6em'}}>{children}</sup>
);
export const Sub: React.FC<{children: React.ReactNode}> = ({children}) => (
  <sub style={{fontSize: '0.6em'}}>{children}</sub>
);
export const Dim: React.FC<{theme: Theme; children: React.ReactNode}> = ({theme, children}) => (
  <span style={{color: THEME[theme].dim, fontSize: '0.75em'}}>{children}</span>
);

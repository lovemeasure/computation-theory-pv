import React from 'react';
import {Easing, interpolate} from 'remotion';
import {b, clamp} from '../lib/anim';
import {BEAT_FRAMES} from '../lib/beats';
import {LABEL, SERIF, TITLE} from '../lib/fonts';

// Keep text above this line: the bottom of the frame is covered by the player's seek bar.
export const SAFE_BOTTOM = 950;

// SCP-style "item name / object class" label.
export const ClassLabel: React.FC<{
  frame: number;
  at: number;
  until: number;
  name: React.ReactNode;
  cls: string;
  color: string;
  accent?: string;
  // Anchor: bottom-right corner by default, or centre for big moments.
  big?: boolean;
  // Top-right corner instead of bottom-right, when the bottom of the picture is busy.
  top?: boolean;
  x?: number;
  y?: number;
  // Backdrop colour, when the label sits over a busy picture.
  bg?: string;
  // The key before the value: CLASS (default), METHOD, …
  kind?: string;
  // Anchor a bottom label by its left edge (so labels in a row line up their bars).
  left?: number;
  // Size relative to the usual (e.g. 1.2 = 20% bigger).
  scale?: number;
  // Shrink in fast, then keep settling slower and slower until it leaves: a sum of two exponential decays, so the
  // speed changes smoothly (no kink, unlike the slam's 5-frame ease).
  settle?: boolean;
}> = ({frame, at, until, name, cls, color, accent, big, top, x, y, bg, kind = 'CLASS', left, scale = 1, settle}) => {
  if (frame < b(at) || frame >= b(until)) return null;
  const d = frame - b(at);
  const popIn = settle
    ? 1 + 0.4 * Math.exp(-d / (BEAT_FRAMES * 0.2)) + 0.12 * Math.exp(-d / (BEAT_FRAMES * 2.5))
    : interpolate(d, [0, 5], [big ? 1.6 : 1.25, 1], {
        ...clamp,
        easing: Easing.out(Easing.back(1.8)),
      });
  const pop = popIn * scale;
  const o = interpolate(frame, [b(until) - 5, b(until)], [1, 0], clamp);
  const a = accent ?? color;
  const pos: React.CSSProperties = big
    ? {left: x ?? 960, top: y ?? 540, transform: `translate(-50%, -50%) scale(${pop})`}
    : top
      ? {right: 70, top: 60, transform: `scale(${pop})`, transformOrigin: 'right top'}
      : left !== undefined
        ? {left, bottom: 1080 - SAFE_BOTTOM, transform: `scale(${pop})`, transformOrigin: 'left bottom'}
        : {right: 70, bottom: 1080 - SAFE_BOTTOM, transform: `scale(${pop})`, transformOrigin: 'right bottom'};
  return (
    <div
      style={{
        position: 'absolute',
        ...pos,
        opacity: o * Math.min(1, d / 2),
        borderLeft: `${big ? 10 : 6}px solid ${a}`,
        padding: big ? '14px 34px' : '8px 22px',
        fontFamily: LABEL,
        color,
        whiteSpace: 'nowrap',
        background: bg,
      }}
    >
      <div style={{fontFamily: `"${SERIF}", "${TITLE}"`, fontWeight: 600, fontSize: big ? 110 : 64, lineHeight: 1.05}}>{name}</div>
      <div style={{fontSize: big ? 40 : 28, letterSpacing: '0.12em', color: a, fontWeight: 700}}>
        {kind}: {cls}
      </div>
    </div>
  );
};

// ACCEPT / REJECT style stamp.
// ACCEPT is green, as an accepted submission is in competitive programming (on paper / on black).
export const AC_GREEN = '#17924a';
export const AC_GREEN_DARK = '#3ddc7a';

export const Stamp: React.FC<{
  frame: number;
  at: number;
  until: number;
  text: string;
  sub?: string;
  color: string;
  bg: string;
  x: number;
  y: number;
  size?: number;
  // extra scale, for a beat-synced bump
  bump?: number;
}> = ({frame, at, until, text, sub, color, bg, x, y, size = 72, bump = 0}) => {
  if (frame < b(at) || frame >= b(until)) return null;
  const d = frame - b(at);
  const pop = interpolate(d, [0, 4], [1.4, 1], {...clamp, easing: Easing.out(Easing.back(2))});
  const o = interpolate(frame, [b(until) - 4, b(until)], [1, 0], clamp);
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        transform: `translate(-50%, -50%) scale(${pop * (1 + bump)})`,
        opacity: o,
        padding: `6px ${size * 0.4}px`,
        border: `${Math.max(4, size / 14)}px solid ${color}`,
        background: bg,
        color,
        fontFamily: LABEL,
        fontWeight: 700,
        fontSize: size,
        letterSpacing: '0.16em',
        textAlign: 'center',
        whiteSpace: 'nowrap',
      }}
    >
      {text}
      {sub ? <div style={{fontSize: size * 0.36, letterSpacing: '0.05em'}}>{sub}</div> : null}
    </div>
  );
};

// Plain caption line.
export const Caption: React.FC<{
  frame: number;
  at: number;
  until: number;
  x: number;
  y: number;
  color: string;
  size?: number;
  weight?: number;
  // gone at once on `until` (no fade)
  cut?: boolean;
  // leaves the way it came in: fades while sliding down, ending on `until`
  slideOut?: boolean;
  children: React.ReactNode;
}> = ({frame, at, until, x, y, color, size = 34, weight = 500, cut = false, slideOut = false, children}) => {
  if (frame < b(at) || frame >= b(until)) return null;
  const t = interpolate(frame, [b(at), b(at) + 6], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  const leave = slideOut ? interpolate(frame, [b(until) - 6, b(until)], [0, 1], {...clamp, easing: Easing.in(Easing.cubic)}) : 0;
  const o = cut ? 1 : slideOut ? 1 - leave : interpolate(frame, [b(until) - 4, b(until)], [1, 0], clamp);
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: Math.min(y, SAFE_BOTTOM - size * 0.75),
        transform: `translate(-50%, -50%) translateY(${(1 - t) * 16 + leave * 16}px)`,
        opacity: t * o,
        fontFamily: LABEL,
        fontSize: size,
        fontWeight: weight,
        letterSpacing: '0.06em',
        color,
        whiteSpace: 'nowrap',
        textAlign: 'center',
      }}
    >
      {children}
    </div>
  );
};

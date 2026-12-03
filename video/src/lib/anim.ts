import {Easing, interpolate} from 'remotion';
import {beatToFrame, frameToBeat} from './beats';

export const b = beatToFrame;
export const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

type EasingFn = (t: number) => number;

// 0→1 between two beats.
export const prog = (
  frame: number,
  b0: number,
  b1: number,
  easing: EasingFn = Easing.out(Easing.cubic),
) => interpolate(frame, [b(b0), b(b1)], [0, 1], {...clamp, easing});

// 0→1 over a number of frames starting at a beat.
export const progF = (
  frame: number,
  beat: number,
  frames: number,
  easing: EasingFn = Easing.out(Easing.cubic),
) => interpolate(frame, [b(beat), b(beat) + frames], [0, 1], {...clamp, easing});

// 1 at the beat, decaying afterwards; 0 before.
export const decay = (frame: number, beat: number, frames = 6) =>
  frame >= b(beat) ? Math.exp(-(frame - b(beat)) / frames) : 0;

export const decayAny = (frame: number, beats: number[], frames = 6) =>
  Math.max(0, ...beats.map((x) => decay(frame, x, frames)));

export const lerp = (a: number, c: number, t: number) => a + (c - a) * t;

export type Pt = {x: number; y: number};

export const quadAt = (p0: Pt, c: Pt, p1: Pt, t: number): Pt => ({
  x: (1 - t) * (1 - t) * p0.x + 2 * (1 - t) * t * c.x + t * t * p1.x,
  y: (1 - t) * (1 - t) * p0.y + 2 * (1 - t) * t * c.y + t * t * p1.y,
});

export const cubicAt = (p0: Pt, c1: Pt, c2: Pt, p1: Pt, t: number): Pt => {
  const u = 1 - t;
  return {
    x: u * u * u * p0.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * p1.x,
    y: u * u * u * p0.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * p1.y,
  };
};

// Deterministic pseudo-random in [0, 1) without string allocation in hot loops.
export const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// Stretches the beats [from, to) onto [oldFrom, oldTo): plays a part written for one span in another.
export const remapFrame = (frame: number, from: number, to: number, oldFrom: number, oldTo: number) =>
  beatToFrame(oldFrom + ((frameToBeat(frame) - from) * (oldTo - oldFrom)) / (to - from));

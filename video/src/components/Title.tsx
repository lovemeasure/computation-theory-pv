import React from 'react';
import {Easing, interpolate} from 'remotion';
import {b, clamp, decay} from '../lib/anim';
import {TITLE} from '../lib/fonts';
import {WHITE} from '../lib/palette';

export const TITLE_TEXT = '計算理論';

// The title, with a glow that bursts on `arrive`.
export const TitleText: React.FC<{
  frame: number;
  arrive: number;
  x: number;
  y: number;
  size: number;
  opacity?: number;
  color?: string;
  // The ending: 「PV」 pops in on the right at `pv`, then the whole 「計算理論PV」 slides left to the centre.
  pv?: number;
}> = ({frame, arrive, x, y, size, opacity = 1, color = WHITE, pv}) => {
  if (frame < b(arrive)) return null;
  const hit = decay(frame, arrive, 10);
  // the box of 「PV」 has a fixed width, so the slide ends exactly centred whatever the glyphs measure
  const PV_W = 1.36;
  const pop = pv === undefined ? 0 : interpolate(frame, [b(pv), b(pv) + 6], [0, 1], {...clamp, easing: Easing.out(Easing.back(2))});
  const slide = pv === undefined ? 0 : interpolate(frame, [b(pv + 0.5), b(pv + 1.25)], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)});
  const pvHit = pv === undefined ? 0 : decay(frame, pv, 10);
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        transform: `translate(-50%, -50%) translateX(${pv === undefined ? 0 : ((1 - slide) * PV_W * size) / 2}px) scale(${1 + hit * 0.08})`,
        fontFamily: TITLE,
        fontWeight: 900,
        fontSize: size,
        lineHeight: 1,
        color,
        opacity,
        whiteSpace: 'nowrap',
        textShadow: `0 0 ${10 + hit * 50}px rgba(190,215,255,${0.55 + hit * 0.45})`,
      }}
    >
      {TITLE_TEXT}
      {pv !== undefined ? (
        <span
          style={{
            display: 'inline-block',
            width: `${PV_W}em`,
            paddingLeft: '0.06em',
            opacity: Math.min(1, pop * 1.5),
            transform: `scale(${1.4 - 0.4 * pop})`,
            transformOrigin: 'left center',
            textShadow: `0 0 ${10 + pvHit * 50}px rgba(190,215,255,${0.55 + pvHit * 0.45})`,
          }}
        >
          PV
        </span>
      ) : null}
    </div>
  );
};

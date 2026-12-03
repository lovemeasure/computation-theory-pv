import React from 'react';
import {AbsoluteFill} from 'remotion';
import {BLACK, INK, INK_DIM, PAPER} from '../lib/palette';
import {LABEL} from '../lib/fonts';

// Backgrounds of the worlds.
export const Paper: React.FC<{children: React.ReactNode}> = ({children}) => <AbsoluteFill style={{backgroundColor: PAPER}}>{children}</AbsoluteFill>;
export const Dark: React.FC<{children: React.ReactNode}> = ({children}) => <AbsoluteFill style={{backgroundColor: BLACK}}>{children}</AbsoluteFill>;

// The theorem card in the top-left corner of the paper world (the same place and shape as the panel).
export const Theorem: React.FC<{statement: React.ReactNode; note?: React.ReactNode; opacity: number}> = ({statement, note, opacity}) => (
  <div style={{position: 'absolute', left: 64, top: 56, padding: '14px 28px', borderLeft: `6px solid ${INK}`, fontFamily: LABEL, color: INK, opacity}}>
    <div style={{fontSize: 26, color: INK_DIM, letterSpacing: '0.1em', fontWeight: 700}}>定理</div>
    <div style={{fontSize: 44, fontWeight: 700}}>{statement}</div>
    {note ? <div style={{fontSize: 28, color: INK_DIM}}>{note}</div> : null}
  </div>
);

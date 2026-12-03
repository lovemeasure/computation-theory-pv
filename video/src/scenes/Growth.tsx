import React from 'react';
import {AbsoluteFill, Easing, interpolate} from 'remotion';
import {Caption, ClassLabel} from '../components/Labels';
import {Sub} from '../components/Panel';
import {b, clamp, decay, lerp, prog} from '../lib/anim';
import {HEIGHT, WIDTH, range} from '../lib/beats';
import {LABEL, MONO, SERIF} from '../lib/fonts';
import {GLOW, GOLD, HOT, NAVY, NAVY_DIM as DIMC, glow} from '../lib/palette';

// Parts of the complexity world.
//  450–470 (scene beats, placed with a shift) polynomial-time reduction 3SAT ≤p CLIQUE,
//          with the example formula from the book
//  450–466 (4:00-version beats) examples of P and NP


// ---------- 3SAT ≤p CLIQUE ----------

type L = {v: number; neg: boolean};
// φ = (x1 ∨ x1 ∨ x2) ∧ (¬x1 ∨ ¬x2 ∨ ¬x2) ∧ (¬x1 ∨ x2 ∨ x2)
const PHI: L[][] = [
  [{v: 1, neg: false}, {v: 1, neg: false}, {v: 2, neg: false}],
  [{v: 1, neg: true}, {v: 2, neg: true}, {v: 2, neg: true}],
  [{v: 1, neg: true}, {v: 2, neg: false}, {v: 2, neg: false}],
];
const GROUPS = [
  {x: 960, y: 340},
  {x: 560, y: 720},
  {x: 1360, y: 720},
];
// a 3-clique: x2 (clause 1), ¬x1 (clause 2), x2 (clause 3) ⇔ x1 = F, x2 = T
const CLIQUE = [
  [0, 2],
  [1, 0],
  [2, 1],
];
const nodePos = (c: number, k: number) => ({x: GROUPS[c].x + (k - 1) * 120, y: GROUPS[c].y});
const litText = (l: L) => `${l.neg ? '¬' : ''}x${'₀₁₂₃₄₅₆₇₈₉'[l.v]}`;
const EDGES = (() => {
  const out: [number, number, number, number][] = [];
  for (let c1 = 0; c1 < 3; c1++)
    for (let c2 = c1 + 1; c2 < 3; c2++)
      for (let k1 = 0; k1 < 3; k1++)
        for (let k2 = 0; k2 < 3; k2++) {
          const a = PHI[c1][k1];
          const d = PHI[c2][k2];
          if (a.v === d.v && a.neg !== d.neg) continue; // contradictory literals are not joined
          out.push([c1, k1, c2, k2]);
        }
  return out;
})();
const inClique = (c: number, k: number) => CLIQUE.some(([cc, kk]) => cc === c && kk === k);

// Scene beats 450–470 (PV 486–506): the clauses land one per beat, become points, get joined, the clique lights up.
export const SatToClique: React.FC<{frame: number}> = ({frame}) => {
  const clause = (c: number) => prog(frame, 450 + c, 450.4 + c, Easing.out(Easing.back(1.8)));
  const clauseHit = (c: number) => decay(frame, 450 + c, 6);
  const fly = prog(frame, 453, 455, Easing.inOut(Easing.cubic));
  const edges = prog(frame, 455, 458);
  const pick = frame >= b(459);
  const hit = decay(frame, 459, 8);
  // the reduction ends at 468 (PV 504); the screen stays empty until P and NP appear on 506
  const end = prog(frame, 467.5, 468);
  return (
    <AbsoluteFill style={{backgroundColor: NAVY}}>
      <AbsoluteFill style={{opacity: 1 - end}}>
      {/* the picture a little larger (× 1.12), scaled about a point high enough to keep it clear of the caption */}
      <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute', transform: 'scale(1.12)', transformOrigin: '960px 400px'}}>
        <g style={{filter: glow(GLOW, 5)}}>
          {EDGES.map(([c1, k1, c2, k2], i) => {
            const p = Math.min(1, Math.max(0, edges * EDGES.length - i * 0.6) / 3);
            if (p <= 0) return null;
            const A = nodePos(c1, k1);
            const B = nodePos(c2, k2);
            const hot = pick && inClique(c1, k1) && inClique(c2, k2);
            return (
              <line
                key={i}
                x1={A.x}
                y1={A.y}
                x2={lerp(A.x, B.x, p)}
                y2={lerp(A.y, B.y, p)}
                stroke={hot ? GOLD : GLOW}
                strokeWidth={hot ? 8 : 2}
                opacity={hot ? 1 : pick ? 0.25 : 0.5}
              />
            );
          })}
          {PHI.map((cl, c) =>
            cl.map((l, k) => {
              const from = {x: 380 + c * 460 + (k - 1) * 96, y: 190};
              const to = nodePos(c, k);
              const x = lerp(from.x, to.x, fly);
              const y = lerp(from.y, to.y, fly);
              const on = pick && inClique(c, k);
              return (
                <g key={`${c}-${k}`} transform={`translate(${x}, ${y}) scale(${(on ? 1 + hit * 0.3 : 1) * lerp(clause(c), 1, fly) * (1 + clauseHit(c) * 0.15 * (1 - fly))})`} opacity={Math.min(1, clause(c) * 2)}>
                  <circle r={44} fill={on ? GOLD : NAVY} stroke={on ? GOLD : GLOW} strokeWidth={4} opacity={fly} />
                  {/* the same size in the formula as in the circle once it is a point */}
                  <text y={14} textAnchor="middle" fontFamily={SERIF} fontSize={40} fill={on ? NAVY : GLOW}>
                    {litText(l)}
                  </text>
                </g>
              );
            }),
          )}
        </g>
        {fly < 1
          ? PHI.map((_, c) => (
              <g key={c} opacity={(1 - fly) * Math.min(1, clause(c) * 2)}>
                <text x={380 + c * 460 - 165} y={204} fontFamily={SERIF} fontSize={44} fill={GLOW}>
                  (
                </text>
                <text x={380 + c * 460 + 145} y={204} fontFamily={SERIF} fontSize={44} fill={GLOW}>
                  ){c < 2 ? ' ∧' : ''}
                </text>
              </g>
            ))
          : null}
      </svg>
      <Caption frame={frame} at={455} until={459} x={960} y={920} color={GLOW} size={34}>
        違う節の点同士を矛盾しなければ繋ぐ
      </Caption>
      <Caption frame={frame} at={459} until={470} x={960} y={920} color={GOLD} size={34} weight={700}>
        式を真にできる ⇔ 3人組のクリークがある（x₁ = F, x₂ = T）
      </Caption>
      {/* top left, clear of the picture */}
      <div style={{position: 'absolute', left: 70, top: 60, fontFamily: LABEL, fontSize: 36, color: GLOW, opacity: interpolate(frame, [b(463), b(463) + 6, b(470) - 5, b(470)], [0, 1, 1, 0], clamp)}}>
        帰着の連鎖：ドミノ倒しでNP完全を証明
      </div>
      <ClassLabel frame={frame} at={461} until={470} top name={<>3SAT ≤<Sub>p</Sub> CLIQUE</>} kind="METHOD" cls="多項式時間帰着 / POLY-TIME REDUCTION" color={GLOW} accent={GOLD} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------- examples of P and NP (4:00 version, PV beats 450–466) ----------

const P_EX = ['最短経路問題', '線形計画問題', '素数判定', '最大マッチング問題', '最大フロー問題', '文字列検索', '最小全域木'];
const NP_EX = ['数独', '素因数分解', '巡回セールスマン問題', 'グラフ彩色', 'ナップサック問題', 'ルービックキューブ', 'テトリス'];
// P lands on the strong beat 454, NP half a beat later; then one pair per beat, the caption on the next strong beat
const HEAD_AT = [454, 454.5];
const EX_FROM = 455;

export const PnpExamples: React.FC<{frame: number}> = ({frame}) => {
  const col = (title: string, sub: string, items: string[], x: number, color: string, first: number, head: number) => {
    const h = prog(frame, head, head + 0.3, Easing.out(Easing.back(1.8)));
    return (
    <div style={{position: 'absolute', left: x, top: 90, width: 760, fontFamily: LABEL, color: GLOW, opacity: Math.min(1, h * 2)}}>
      <div style={{fontFamily: SERIF, fontSize: 120, color, lineHeight: 1, filter: glow(color, 10), transform: `scale(${h * (1 + decay(frame, head, 6) * 0.15)})`, transformOrigin: 'left center'}}>{title}</div>
      <div style={{fontSize: 32, marginTop: 8, color: GLOW, transform: `translateX(${(1 - h) * 40}px)`}}>{sub}</div>
      <div style={{marginTop: 18}}>
        {items.map((it, i) => {
          const at = first + i;
          const p = prog(frame, at, at + 0.4, Easing.out(Easing.back(1.6)));
          if (p <= 0) return null;
          const hit = decay(frame, at, 6);
          return (
            <div key={it} style={{fontSize: 42, fontWeight: 700, lineHeight: 1.3, padding: '6px 24px', marginTop: 10, borderLeft: `6px solid ${color}`, background: `rgba(207,227,255,${0.05 + hit * 0.2})`, transform: `translateX(${(1 - p) * 60}px)`, opacity: p}}>
              {it}
            </div>
          );
        })}
      </div>
    </div>
    );
  };
  return (
    <AbsoluteFill style={{backgroundColor: NAVY}}>
      {col('P', '多項式時間で解ける', P_EX, 140, GOLD, EX_FROM, HEAD_AT[0])}
      {col('NP', 'YES の証拠を多項式時間で検証できる', NP_EX, 1000, GLOW, EX_FROM, HEAD_AT[1])}
      <Caption frame={frame} at={462} until={466} x={960} y={920} color={GOLD} size={38} weight={700}>
        簡単に解ける問題と簡単に検証できる問題がある
      </Caption>
    </AbsoluteFill>
  );
};

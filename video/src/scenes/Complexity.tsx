import React from 'react';
import {AbsoluteFill, Easing, interpolate} from 'remotion';
import {Caption, ClassLabel} from '../components/Labels';
import {Dim, Panel, Sub, Sup} from '../components/Panel';
import {Pt, b, clamp, decay, decayAny, hash, lerp, prog, remapFrame} from '../lib/anim';
import {BEAT_FRAMES, HEIGHT, WIDTH, frameToBeat, range} from '../lib/beats';
import {LABEL, MONO, SERIF, TITLE} from '../lib/fonts';
import {CRED as CRED_C, GLOW, GOLD, NAVY, NAVY_DIM as DIMC, WHITE as WHITE_TEXT, glow} from '../lib/palette';
import {useFrameTime} from '../lib/shutter';

// Complexity world (beats 262–374, 1:40–2:23): navy, glowing points and lines.
//  262–266 "solvable, but not in time"
//  264–282 a search tree explodes; 2^n
//  282–290 sudoku: solving is hard, checking is instant (= NP)
//  290–298 brute-force SAT, Cook–Levin: SAT is NP-complete
//  298–310 P = NP ?
//  310–314 P, NP, NP-hard and NP-complete as a Venn diagram
//  314–330 NP-complete parade on one constellation graph (one problem every 4 beats)
//  330–338 four more on the same graph, one every 2 beats
//  338–346 the classes P ⊆ NP ⊆ PSPACE ⊆ EXPTIME open outwards, with examples
//  346–354 the screen fills with NP-complete problems
//  354–374 the Millennium Prize Problems; P vs NP, $1,000,000, UNSOLVED



// ---------- exploding search tree ----------

const MAX_DEPTH = 10;
const TREE_FROM = 266; // the root splits into 2¹ = 2, then the tree doubles on every beat
const RUN_FROM = TREE_FROM + MAX_DEPTH;
// n runs away faster and faster: 2¹⁰⁰ (the age of the universe), 2³⁰⁰ (the atoms), 2¹⁰²⁴ (RSA-2048 by brute force)
// (each value holds for a beat while its caption is read, then n races on; after 2¹⁰²⁴ it runs on again into the fade)
const RUN_KEYS = [RUN_FROM, 278, 279, 280, 281, 282];
const RUN_N = [MAX_DEPTH, 100, 100, 300, 300, 1024];
const RACE_FROM = 284;
const RACE_MAX = 10_000_000;
// The explosion lingers on 2¹⁰²⁴ until this beat (its own shot in the PV, before the P / NP examples).
const TREE_END = 286;

// Depth on a beat grid: each beat the leaves split, snapping out quickly.
const treeDepth = (beat: number) => {
  const t = Math.max(0, Math.min(MAX_DEPTH, beat - TREE_FROM));
  const k = Math.floor(t);
  return t >= MAX_DEPTH ? MAX_DEPTH : k + Easing.out(Easing.cubic)(Math.min(1, (t - k) / 0.4));
};

const SearchTree: React.FC<{frame: number}> = ({frame}) => {
  const depth = treeDepth(frameToBeat(frame));
  const zoom = lerp(2.2, 0.62, Math.min(1, depth / MAX_DEPTH));
  const spin = frameToBeat(frame) * 2;
  const R = 46;
  const nodes: React.ReactNode[] = [];
  const edges: string[] = [];
  for (let d = 1; d <= Math.min(MAX_DEPTH, Math.ceil(depth)); d++) {
    const p = Math.min(1, depth - (d - 1));
    const n = 2 ** d;
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * Math.PI * 2;
      const pa = ((Math.floor(i / 2) + 0.5) / (n / 2)) * Math.PI * 2;
      const r1 = (d - 1) * R * (1 + (d - 1) * 0.12);
      const r2 = lerp(r1, d * R * (1 + d * 0.12), p);
      const x1 = d === 1 ? 0 : Math.cos(pa) * r1;
      const y1 = d === 1 ? 0 : Math.sin(pa) * r1;
      const x2 = Math.cos(a) * r2;
      const y2 = Math.sin(a) * r2;
      edges.push(`M${x1.toFixed(1)},${y1.toFixed(1)}L${x2.toFixed(1)},${y2.toFixed(1)}`);
      if (d <= 8) nodes.push(<circle key={`${d}-${i}`} cx={x2} cy={y2} r={Math.max(2, 9 - d)} fill={GLOW} />);
    }
  }
  const out = prog(frame, TREE_END - 1, TREE_END);
  const back = 1 - 0.7 * prog(frame, 277.5, 278);
  return (
    <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute', opacity: (1 - out) * back}}>
      <g transform={`translate(${WIDTH / 2 - 200}, ${HEIGHT / 2 + 40}) scale(${zoom}) rotate(${spin})`} style={{filter: glow(GLOW, 4)}}>
        <path d={edges.join('')} stroke={GLOW} strokeWidth={1.2 / zoom} fill="none" opacity={0.55} />
        {nodes}
        <circle r={12} fill={GLOW} />
      </g>
    </svg>
  );
};

const Exponent: React.FC<{frame: number}> = ({frame}) => {
  const beat = frameToBeat(frame);
  const countBeat = frameToBeat(useFrameTime(frame));
  if (beat < TREE_FROM || beat >= TREE_END) return null;
  const out = prog(frame, TREE_END - 1, TREE_END);
  // n follows the drawn depth, then runs away past the number of atoms in the universe.
  // after the hold on 2¹⁰²⁴ the exponent grows exponentially, so even its leading digit races
  const n =
    countBeat < RUN_FROM
      ? Math.floor(countBeat - TREE_FROM) + 1 // the leaves of the level growing on this beat
      : countBeat < RACE_FROM
        ? Math.floor(interpolate(countBeat, RUN_KEYS, RUN_N, clamp))
        : Math.floor(1024 * Math.pow(RACE_MAX / 1024, Easing.in(Easing.quad)(Math.min(1, (countBeat - RACE_FROM) / (TREE_END - RACE_FROM)))));
  // 2ⁿ overflows a double past n = 1023, so the mantissa comes from logarithms
  const e10 = Math.floor(n * Math.log10(2));
  const mant = Math.pow(10, n * Math.log10(2) - e10);
  const value: React.ReactNode =
    n <= 40 ? (
      (2 ** n).toLocaleString('en-US')
    ) : (
      <>
        {mant.toFixed(2)} × 10
        <span style={{fontSize: '0.55em', position: 'relative', top: '-0.75em'}}>{e10}</span>
      </>
    );
  return (
    <div
      style={{
        position: 'absolute',
        right: 80,
        top: 330,
        textAlign: 'right',
        fontFamily: MONO,
        color: GLOW,
        filter: glow(GLOW, 10),
        opacity: 1 - out,
      }}
    >
      <div style={{fontSize: 44, color: DIMC}}>変数 n = {n}</div>
      <div style={{fontSize: 150, fontWeight: 700, lineHeight: 1.1}}>
        2<span style={{fontSize: '0.5em', position: 'relative', top: '-0.85em'}}>{n}</span>
      </div>
      <div
        style={{
          fontSize: 64,
          fontWeight: 700,
          color: n > 20 ? GOLD : GLOW,
        }}
      >
        = {value} 通り
      </div>
    </div>
  );
};

// ---------- sudoku: solve vs check ----------

const SOL = range(0, 9).map((r) => range(0, 9).map((c) => ((r * 3 + Math.floor(r / 3) + c) % 9) + 1));
const GIVEN = range(0, 9).map((r) => range(0, 9).map((c) => hash(r * 9 + c + 0.5) < 0.45));
const SC = 52;

const Grid: React.FC<{
  x: number;
  y: number;
  cell: (r: number, c: number) => {v: string; color: string; bg?: string};
}> = ({x, y, cell}) => (
  <g transform={`translate(${x - SC * 4.5}, ${y - SC * 4.5})`}>
    {range(0, 9).map((r) =>
      range(0, 9).map((c) => {
        const k = cell(r, c);
        return (
          <g key={`${r}-${c}`} transform={`translate(${c * SC}, ${r * SC})`}>
            {k.bg ? <rect width={SC} height={SC} fill={k.bg} /> : null}
            <text x={SC / 2} y={SC * 0.72} textAnchor="middle" fontFamily={MONO} fontSize={32} fill={k.color}>
              {k.v}
            </text>
          </g>
        );
      }),
    )}
    {range(0, 10).map((k) => (
      <g key={k} stroke={GLOW} strokeWidth={k % 3 === 0 ? 4 : 1} opacity={k % 3 === 0 ? 1 : 0.4}>
        <line x1={k * SC} x2={k * SC} y1={0} y2={SC * 9} />
        <line y1={k * SC} y2={k * SC} x1={0} x2={SC * 9} />
      </g>
    ))}
  </g>
);

const Sudoku: React.FC<{frame: number}> = ({frame}) => {
  const countFrame = useFrameTime(frame);
  const enter = prog(frame, 282, 282.75);
  const out = prog(frame, 289.5, 290);
  // Checking: 27 groups (rows, columns, boxes) light up one after another within one beat.
  const check = interpolate(frame, [b(285), b(286)], [0, 27], clamp);
  const ok = frame >= b(286);
  const inGroup = (r: number, c: number, g: number) => (g < 9 ? r === g : g < 18 ? c === g - 9 : Math.floor(r / 3) * 3 + Math.floor(c / 3) === g - 18);
  const tries = Math.floor(Math.max(0, countFrame - b(283)) * 48271.7);
  return (
    <AbsoluteFill style={{opacity: enter * (1 - out)}}>
      <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute'}}>
        <g style={{filter: glow(GLOW, 4)}}>
          <Grid
            x={540}
            y={640}
            cell={(r, c) =>
              GIVEN[r][c]
                ? {v: String(SOL[r][c]), color: GLOW}
                : {
                    v: String(1 + Math.floor(hash(r * 9 + c + Math.floor(frame / 2) * 81) * 9)),
                    color: GOLD,
                  }
            }
          />
          <Grid
            x={1380}
            y={640}
            cell={(r, c) => {
              const g = Math.floor(check);
              const lit = check > 0 && check < 27 && inGroup(r, c, g);
              return {
                v: String(SOL[r][c]),
                color: ok ? GOLD : GLOW,
                bg: lit ? 'rgba(255,200,87,0.45)' : undefined,
              };
            }}
          />
        </g>
      </svg>
      <div
        style={{
          position: 'absolute',
          left: 540,
          top: 240,
          transform: 'translateX(-50%)',
          textAlign: 'center',
          fontFamily: LABEL,
          color: GLOW,
        }}
      >
        <div style={{fontSize: 52, fontWeight: 700}}>解く</div>
        <div style={{fontSize: 28, color: DIMC}}>試した数 {tries.toLocaleString('en-US')}…</div>
      </div>
      <div
        style={{
          position: 'absolute',
          left: 1380,
          top: 240,
          transform: 'translateX(-50%)',
          textAlign: 'center',
          fontFamily: LABEL,
          color: ok ? GOLD : GLOW,
        }}
      >
        <div style={{fontSize: 52, fontWeight: 700}}>確かめる</div>
        <div style={{fontSize: 28, color: ok ? GOLD : DIMC}}>{ok ? '✓ 正しい（一瞬）' : '行・列・ブロックを確認中'}</div>
      </div>
    </AbsoluteFill>
  );
};

// ---------- brute-force SAT ----------

type Lit = [number, boolean]; // variable index, negated
// The first satisfying assignment in counting order is the 12th (x1x2x3x4 = 1011).
const CLAUSES: Lit[][] = [
  [
    [1, false],
    [2, true],
    [3, false],
  ],
  [
    [0, false],
    [2, true],
    [3, true],
  ],
  [
    [0, false],
    [1, true],
    [2, false],
  ],
  [
    [0, false],
    [1, false],
    [2, false],
  ],
  [
    [0, true],
    [1, false],
    [2, false],
  ],
  [
    [0, false],
    [1, true],
    [2, true],
  ],
];
const VARS = 4;
const satisfies = (bits: number, c: Lit[]) => c.some(([v, neg]) => (((bits >> (VARS - 1 - v)) & 1) === 1) !== neg);
const FIRST_SAT = range(0, 2 ** VARS).find((x) => CLAUSES.every((c) => satisfies(x, c)))!;
const SAT_START = 290.5;
const TRY_FRAMES = 3;

const Sat: React.FC<{frame: number}> = ({frame}) => {
  const tried = Math.min(FIRST_SAT, Math.floor(Math.max(0, frame - b(SAT_START)) / TRY_FRAMES));
  const foundAt = b(SAT_START) + FIRST_SAT * TRY_FRAMES;
  const found = frame >= foundAt;
  const foundHit = found ? Math.exp(-(frame - foundAt) / 8) : 0;
  const out = prog(frame, COOK_TO - 0.5, COOK_TO);
  return (
    // a little larger (× 1.15) than it was written
    <AbsoluteFill style={{opacity: prog(frame, 290, 290.5) * (1 - out), transform: 'scale(1.15)'}}>
      <div
        style={{
          position: 'absolute',
          left: 160,
          right: 160,
          top: 300,
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          alignItems: 'center',
          gap: '14px 18px',
          fontFamily: SERIF,
          fontSize: 46,
          color: GLOW,
        }}
      >
        <span>φ =</span>
        {CLAUSES.map((c, i) => {
          const ok = satisfies(tried, c);
          return (
            <span key={i} style={{display: 'flex', alignItems: 'center', gap: 18}}>
              {i > 0 ? <span>∧</span> : null}
              <span
                style={{
                  padding: '0 8px',
                  border: `3px solid ${ok ? GOLD : DIMC}`,
                  color: ok ? GOLD : GLOW,
                }}
              >
                (
                {c.map(([v, neg], k) => (
                  <span key={k}>
                    {k > 0 ? ' ∨ ' : ''}
                    {neg ? '¬' : ''}x<sub style={{fontSize: '0.6em'}}>{v + 1}</sub>
                  </span>
                ))}
                )
              </span>
            </span>
          );
        })}
      </div>
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 560,
          display: 'flex',
          justifyContent: 'center',
          gap: 40,
        }}
      >
        {range(0, VARS).map((v) => {
          const bit = (tried >> (VARS - 1 - v)) & 1;
          return (
            <div
              key={v}
              style={{
                width: 150,
                padding: '14px 0',
                border: `4px solid ${found ? GOLD : GLOW}`,
                textAlign: 'center',
                fontFamily: MONO,
                fontSize: 60,
                color: found ? GOLD : GLOW,
                transform: `scale(${1 + foundHit * 0.15})`,
              }}
            >
              <div style={{fontSize: 30, color: DIMC}}>
                x<sub>{v + 1}</sub>
              </div>
              {bit ? 'T' : 'F'}
            </div>
          );
        })}
      </div>
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 780,
          textAlign: 'center',
          fontFamily: LABEL,
          fontSize: 40,
          color: found ? GOLD : GLOW,
        }}
      >
        {found ? '全ての節が真になった → 充足可能' : `総当たり中…… ${tried + 1} / ${2 ** VARS}`}
      </div>
    </AbsoluteFill>
  );
};

// P and NP come to rest as one circle here; the Venn diagram starts from it
const EQUAL_AT = 309;
const PNP_C = {x: WIDTH / 2, y: HEIGHT / 2 + 40, r: 300};

// ---------- P = NP ? ----------

const PvsNP: React.FC<{
  frame: number;
  from: number;
  to: number;
  wobble: number;
}> = ({frame, from, to, wobble}) => {
  if (frame < b(from) || frame >= b(to)) return null;
  const draw = prog(frame, from, from + 1.5);
  // Oscillates between "P inside NP" (even beats) and "P = NP" (odd beats), starting at rest.
  // it stops on 309 with P = NP, and the Venn diagram takes those circles over
  const w = wobble * (0.5 - 0.5 * Math.cos((Math.min(EQUAL_AT, Math.max(302, frameToBeat(frame))) - 302) * Math.PI));
  const npR = 300;
  const pR = lerp(150, 300, w);
  const px = lerp(-90, 0, w);
  const C = 2 * Math.PI;
  return (
    <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute'}}>
      <g transform={`translate(${PNP_C.x}, ${PNP_C.y})`} style={{filter: glow(GLOW, 10)}}>
        <circle r={npR} fill="none" stroke={GLOW} strokeWidth={6} strokeDasharray={C * npR} strokeDashoffset={C * npR * (1 - draw)} />
        <circle cx={px} r={pR} fill={GOLD} fillOpacity={0.12} stroke={GOLD} strokeWidth={6} strokeDasharray={C * pR} strokeDashoffset={C * pR * (1 - draw)} />
        <text x={px} y={24} textAnchor="middle" fontFamily={SERIF} fontSize={90} fill={GOLD} opacity={draw}>
          P
        </text>
        <text x={npR * 0.78 + 60} y={-npR * 0.78 - 20} textAnchor="middle" fontFamily={SERIF} fontSize={80} fill={GLOW} opacity={draw}>
          NP
        </text>
      </g>
    </svg>
  );
};

// ---------- NP-complete parade on one graph ----------

const GN = 16;
const BASE: Pt[] = range(0, GN).map((i) => ({
  x: 330 + ((i % 4) + hash(i * 3.3) * 0.6) * 340,
  y: 220 + (Math.floor(i / 4) + hash(i * 5.1) * 0.5) * 150,
}));
const CLIQUE = [5, 6, 9, 10];
// The Hamiltonian path snakes down and up the columns; the salesman's tour (TOUR below) goes round the outside and
// back through the middle, so the two problems draw different routes on the same points. (The graph stays
// 3-colourable for the colouring problem.)
// the edges: along the rows (snaking), down and up the columns, and a few diagonals
const SNAKE = [0, 1, 2, 3, 7, 6, 5, 4, 8, 9, 10, 11, 15, 14, 13, 12];
const HAMPATH = [0, 4, 8, 12, 13, 9, 5, 1, 2, 6, 10, 14, 15, 11, 7, 3];
const EXTRA: [number, number][] = [
  [0, 5],
  [2, 7],
  [1, 6],
  [8, 13],
  [10, 15],
  [9, 14],
];
const EDGES: [number, number][] = (() => {
  const set = new Map<string, [number, number]>();
  const add = (a: number, c: number) => set.set(a < c ? `${a}-${c}` : `${c}-${a}`, [Math.min(a, c), Math.max(a, c)]);
  for (const path of [SNAKE, HAMPATH]) for (let i = 0; i + 1 < path.length; i++) add(path[i], path[i + 1]);
  EXTRA.forEach(([a, c]) => add(a, c));
  return [...set.values()];
})();
// The smallest set of points among all 2¹⁶ with property `ok` (ties: the first found).
const smallest = (ok: (s: Set<number>) => boolean) => {
  let best: Set<number> = new Set(range(0, GN));
  for (let m = 0; m < 1 << GN; m++) {
    const s = new Set(range(0, GN).filter((i) => (m >> i) & 1));
    if (s.size < best.size && ok(s)) best = s;
  }
  return best;
};
// A minimum vertex cover: every edge touches a chosen point.
const COVER = smallest((s) => EDGES.every(([a, c]) => s.has(a) || s.has(c)));
// A maximum cut: the side of each point (the first point stays on side 0), so that most edges cross between the sides.
const MAXCUT = (() => {
  let best = -1;
  let side = 0;
  for (let m = 0; m < 1 << (GN - 1); m++) {
    const cut = EDGES.filter(([a, c]) => ((m >> a) & 1) !== ((m >> c) & 1)).length;
    if (cut > best) {
      best = cut;
      side = m;
    }
  }
  return range(0, GN).map((i) => (side >> i) & 1);
})();
// 3SAT gadget layout: nodes regroup into clause triangles.
const TRI: Pt[] = range(0, GN).map((i) => {
  const g = Math.floor(i / 3);
  const k = i % 3;
  const cx = 360 + (g % 3) * 600 + (g >= 3 ? 300 : 0);
  const cy = 330 + Math.floor(g / 3) * 330;
  const a = -Math.PI / 2 + (k * 2 * Math.PI) / 3;
  return i >= 15 ? {x: 1650, y: 690} : {x: cx + Math.cos(a) * 90, y: cy + Math.sin(a) * 90};
});
const SUBSET = [3, 34, 4, 12, 5, 2, 27, 8, 19, 6, 11, 41, 7, 15, 23, 9];
const SUBSET_HIT = new Set([2, 4]); // 4 + 5 = 9
const ROW: Pt[] = range(0, GN).map((i) => ({
  x: 200 + (i % 8) * 220,
  y: 420 + Math.floor(i / 8) * 200,
}));

const PARADE = [
  {
    at: 310,
    name: 'クリーク問題',
    note: '全員が互いにつながった4人組はいるか？',
  },
  {
    at: 318,
    name: 'ハミルトン路問題',
    note: '全ての点を1回ずつ通る道はあるか？',
  },
  {
    at: 320,
    name: '頂点被覆問題',
    note: '少ない点で、全ての辺に触れられるか？',
  },
  {at: 322, name: '3SAT', note: '論理式を真にする割り当てはあるか？'},
  {at: 326, name: '部分和問題', note: '足して 9 になる組はあるか？'},
];
const HAM_AT = 318; // the path sweeps one whole column every half beat (the first with the label), stepping to the next
const COVER_AT = PARADE[2].at;
const SAT3_AT = PARADE[3].at;
const SUBSET_AT = PARADE[4].at;
const SAT3_PICK = SUBSET_AT - 1; // the lights stop on one literal per clause
// how far along HAMPATH the path has got
const hamAt = (beat: number) => {
  let p = 0;
  for (let r = 0; r < 4; r++) {
    const s0 = HAM_AT + r * 0.5;
    if (beat < s0) break; // columns not yet reached do not count
    p = Math.max(p, 4 * r + 3 * Easing.out(Easing.cubic)(interpolate(beat, [s0, s0 + 0.25], [0, 1], clamp)));
    if (r < 3) p = Math.max(p, 4 * r + 3 + interpolate(beat, [s0 + 0.3, s0 + 0.45], [0, 1], clamp));
  }
  return p;
};

const Parade: React.FC<{frame: number}> = ({frame}) => {
  const beat = frameToBeat(frame);
  const toTri = prog(frame, SAT3_AT, SAT3_AT + 0.5, Easing.inOut(Easing.cubic));
  const toRow = prog(frame, SUBSET_AT, SUBSET_AT + 0.5, Easing.inOut(Easing.cubic));
  const pos = (i: number): Pt => {
    const a = BASE[i];
    const t = TRI[i];
    const r = ROW[i];
    const p1 = {x: lerp(a.x, t.x, toTri), y: lerp(a.y, t.y, toTri)};
    return {x: lerp(p1.x, r.x, toRow), y: lerp(p1.y, r.y, toRow)};
  };
  const appear = (i: number) => prog(frame, 310 + i * 0.06, 310.4 + i * 0.06, Easing.out(Easing.back(2)));
  const edgeOn = prog(frame, 310.5, 311.5);
  const hamP = beat >= HAM_AT ? hamAt(beat) : 0;
  // no pulse while the path is drawn; one when it has passed every point
  const hit = decayAny(frame, [...PARADE.map((p) => p.at), SAT3_PICK, HAM_AT + 1.75], 6);
  const out = prog(frame, 329.5, 330);
  const hot = (a: number, c: number) => {
    if (beat < 318) return CLIQUE.includes(a) && CLIQUE.includes(c);
    if (beat < COVER_AT) {
      for (let i = 0; i + 1 <= hamP && i + 1 < HAMPATH.length; i++) {
        const u = HAMPATH[i];
        const v = HAMPATH[i + 1];
        if ((u === a && v === c) || (u === c && v === a)) return true;
      }
      return false;
    }
    return false;
  };
  const nodeHot = (i: number) => {
    if (beat < 318) return CLIQUE.includes(i);
    if (beat < COVER_AT) return HAMPATH.indexOf(i) <= hamP;
    if (beat < SAT3_AT) return COVER.has(i);
    if (beat < SUBSET_AT) {
      // a light runs round each clause triangle, every half beat; then it stops on one literal per clause
      const g = Math.floor(i / 3);
      const step = beat < SAT3_PICK ? Math.floor(beat * 2) : Math.floor(SAT3_PICK * 2);
      return i < 15 && i % 3 === (step + g) % 3;
    }
    return SUBSET_HIT.has(i);
  };
  return (
    <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute', opacity: 1 - out}}>
      <g style={{filter: glow(GLOW, 6)}}>
        {EDGES.map(([a, c], k) => {
          const A = pos(a);
          const C = pos(c);
          const h = hot(a, c);
          return (
            <line
              key={k}
              x1={A.x}
              y1={A.y}
              x2={lerp(A.x, C.x, edgeOn)}
              y2={lerp(A.y, C.y, edgeOn)}
              stroke={h ? GOLD : GLOW}
              strokeWidth={h ? 7 : 2.5}
              opacity={(h ? 1 : 0.45) * (1 - toRow) * (1 - toTri * 0.85)}
            />
          );
        })}
        {range(0, 5).map((g) =>
          range(0, 3).map((k) => {
            const A = pos(g * 3 + k);
            const C = pos(g * 3 + ((k + 1) % 3));
            return <line key={`t${g}-${k}`} x1={A.x} y1={A.y} x2={C.x} y2={C.y} stroke={GOLD} strokeWidth={4} opacity={toTri * (1 - toRow)} />;
          }),
        )}
        {range(0, GN).map((i) => {
          const p = pos(i);
          const on = nodeHot(i);
          const s = appear(i) * (1 + (on ? hit * 0.4 : 0));
          return (
            <g key={i} transform={`translate(${p.x}, ${p.y}) scale(${s})`}>
              {toRow > 0.5 ? (
                <>
                  <rect x={-70} y={-60} width={140} height={120} fill="none" stroke={on ? GOLD : GLOW} strokeWidth={on ? 6 : 3} />
                  <text y={24} textAnchor="middle" fontFamily={MONO} fontSize={64} fill={on ? GOLD : GLOW}>
                    {SUBSET[i]}
                  </text>
                </>
              ) : (
                <circle r={on ? 20 : 13} fill={on ? GOLD : GLOW} />
              )}
            </g>
          );
        })}
      </g>
    </svg>
  );
};

// The notes sit left of centre, clear of the long problem names in the bottom-right label.
const ParadeLabels: React.FC<{frame: number}> = ({frame}) => (
  <>
    {PARADE.map((p, i) => (
      <React.Fragment key={p.name}>
        <ClassLabel frame={frame} at={p.at} until={Math.min(p.at + 4, i + 1 < PARADE.length ? PARADE[i + 1].at : 330)} name={p.name} cls="NP-COMPLETE" color={GLOW} accent={GOLD} />
        <Caption frame={frame} at={p.at + 0.25} until={Math.min(p.at + 4, i + 1 < PARADE.length ? PARADE[i + 1].at : 330)} x={800} y={920} color={GLOW} size={36}>
          {p.note}
        </Caption>
      </React.Fragment>
    ))}
  </>
);

// ---------- four more NP-complete problems on the same graph ----------

// A proper 3-colouring by backtracking (the graph is drawn so that one exists).
const COLORING = (() => {
  const col = new Array<number>(GN).fill(-1);
  const ok = (v: number, c: number) => EDGES.every(([a, d]) => !((a === v && col[d] === c) || (d === v && col[a] === c)));
  const go = (v: number): boolean => {
    if (v === GN) return true;
    for (let c = 0; c < 3; c++)
      if (ok(v, c)) {
        col[v] = c;
        if (go(v + 1)) return true;
      }
    col[v] = -1;
    return false;
  };
  return go(0) ? col : range(0, GN).map((i) => i % 3);
})();
// A maximum independent set (6 points; checked by brute force over all 2¹⁶ sets). Not the one left white by the
// vertex cover (1, 4, 7, 9, 12, 15), so the two problems light different points.
const INDEP = new Set([1, 3, 4, 9, 11, 12]);
// A closed tour along the graph's edges that never crosses itself (a crossing tour is visibly not the shortest).
const TOUR = [0, 4, 8, 12, 13, 14, 15, 11, 7, 3, 2, 6, 10, 9, 5, 1, 0];
const PALETTE = [GOLD, '#ff6b7a', '#7fd8ff'];

const PARADE2 = [
  {
    at: 330,
    name: 'グラフ3彩色問題',
    note: '隣どうしが違う色になるよう、3色で塗れるか？',
  },
  {
    at: 332,
    name: '独立集合問題',
    note: '互いにつながっていない点を、たくさん選べるか？',
  },
  {
    at: 334,
    name: '巡回セールスマン問題',
    note: '全ての都市を回って戻る、短い道はあるか？',
  },
  {
    at: 336,
    name: '最大カット問題',
    note: '点を2組に分けて、組をまたぐ辺を多くできるか？',
  },
];

const Parade2: React.FC<{frame: number}> = ({frame}) => {
  const beat = frameToBeat(frame);
  const enter = prog(frame, 330, 330.4);
  const out = prog(frame, 337.75, 338);
  const tourP = interpolate(frame, [b(334.1), b(335.8)], [0, TOUR.length - 1], clamp);
  const hit = decayAny(
    frame,
    PARADE2.map((p) => p.at),
    6,
  );
  const inTour = (a: number, c: number) => {
    for (let i = 0; i + 1 <= tourP && i + 1 < TOUR.length; i++) if ((TOUR[i] === a && TOUR[i + 1] === c) || (TOUR[i] === c && TOUR[i + 1] === a)) return true;
    return false;
  };
  const edgeStyle = (a: number, c: number) => {
    if (beat >= 336) return MAXCUT[a] !== MAXCUT[c] ? {color: GOLD, w: 5, o: 0.9} : {color: GLOW, w: 2, o: 0.3};
    if (beat >= 334) return inTour(a, c) ? {color: GOLD, w: 7, o: 1} : {color: GLOW, w: 2, o: 0.3};
    return {color: GLOW, w: 2.5, o: 0.45};
  };
  const nodeColor = (i: number) => {
    if (beat >= 336) return PALETTE[MAXCUT[i] ? 1 : 2];
    if (beat >= 334) return TOUR.indexOf(i) <= tourP ? GOLD : GLOW;
    if (beat >= 332) return INDEP.has(i) ? GOLD : GLOW;
    return PALETTE[COLORING[i]];
  };
  const big = (i: number) => (beat >= 332 && beat < 334 ? INDEP.has(i) : true);
  return (
    <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute', opacity: enter * (1 - out)}}>
      <g style={{filter: glow(GLOW, 6)}}>
        {EDGES.map(([a, c], k) => {
          const st = edgeStyle(a, c);
          return <line key={k} x1={BASE[a].x} y1={BASE[a].y} x2={BASE[c].x} y2={BASE[c].y} stroke={st.color} strokeWidth={st.w} opacity={st.o} />;
        })}
        {beat >= 334 && beat < 336 && tourP >= TOUR.length - 1.01 ? (
          <line x1={BASE[TOUR[TOUR.length - 2]].x} y1={BASE[TOUR[TOUR.length - 2]].y} x2={BASE[TOUR[0]].x} y2={BASE[TOUR[0]].y} stroke={GOLD} strokeWidth={7} />
        ) : null}
        {range(0, GN).map((i) => (
          <circle key={i} cx={BASE[i].x} cy={BASE[i].y} r={(big(i) ? 18 : 11) * (1 + hit * 0.3)} fill={nodeColor(i)} />
        ))}
      </g>
    </svg>
  );
};

const Parade2Labels: React.FC<{frame: number}> = ({frame}) => (
  <>
    {PARADE2.map((p) => (
      <React.Fragment key={p.name}>
        <ClassLabel frame={frame} at={p.at} until={p.at + 2} name={p.name} cls="NP-COMPLETE" color={GLOW} accent={GOLD} />
        <Caption frame={frame} at={p.at + 0.1} until={p.at + 2} x={800} y={920} color={GLOW} size={36}>
          {p.note}
        </Caption>
      </React.Fragment>
    ))}
  </>
);

// ---------- class rings ----------

const RINGS = [
  {
    at: 338,
    name: 'P',
    r: 150,
    color: GOLD,
    ex: ['最短経路', 'ソート', '素数判定'],
  },
  {
    at: 340,
    name: 'NP',
    r: 280,
    color: GLOW,
    ex: ['充足可能性', 'クリーク', '数独', '巡回セールスマン'],
  },
  {
    at: 342,
    name: 'PSPACE',
    r: 420,
    color: '#9fb6ff',
    ex: ['TQBF', '一般化オセロ', '一般化地理ゲーム'],
  },
  {
    at: 344,
    name: 'EXPTIME',
    r: 570,
    color: '#b99cff',
    ex: ['一般化チェス', '一般化将棋', '一般化囲碁（日本ルール）'],
  },
];
const RINGS_END = 346;
// under the list of classes on the right
const RINGS_NOTE = {x: 1630, y: 890};

const Rings: React.FC<{frame: number}> = ({frame}) => {
  const k = RINGS.filter((r) => frame >= b(r.at)).length;
  const zoomTarget = [1.6, 1.6, 1.2, 0.9, 0.72][k];
  const zoomPrev = [1.6, 1.6, 1.6, 1.2, 0.9][k];
  const lastAt = k > 0 ? RINGS[k - 1].at : RINGS[0].at;
  const zoom = lerp(zoomPrev, zoomTarget, prog(frame, lastAt, lastAt + 0.75, Easing.out(Easing.cubic)));
  const out = prog(frame, RINGS_END - 0.25, RINGS_END);
  return (
    <AbsoluteFill style={{opacity: 1 - out}}>
      <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute'}}>
        <g transform={`translate(${WIDTH / 2 - 220}, ${HEIGHT / 2}) scale(${zoom})`} style={{filter: glow(GLOW, 6)}}>
          {[...RINGS].reverse().map((r) => {
            const p = prog(frame, r.at, r.at + 0.75, Easing.out(Easing.back(1.4)));
            if (p <= 0) return null;
            return (
              <g key={r.name}>
                <circle r={r.r * p} fill={r.color} fillOpacity={0.06} stroke={r.color} strokeWidth={5 / zoom} />
                <text y={-r.r * p + 64} textAnchor="middle" fontFamily={SERIF} fontSize={60} fill={r.color}>
                  {r.name}
                </text>
              </g>
            );
          })}
        </g>
      </svg>
      {/* as for the map of language classes: what this picture is, in the corner */}
      <Panel frame={frame} theme="dark" until={RINGS_END} rows={[{k: 'MAP', v: <>計算量クラスの包含関係</>, at: 338}]} />
      {/* the examples, as a legend on the right */}
      <div style={{position: 'absolute', left: 1380, top: 170, width: 500}}>
        {RINGS.map((r) => {
          const p = prog(frame, r.at + 0.2, r.at + 0.6, Easing.out(Easing.back(1.4)));
          if (p <= 0) return null;
          return (
            <div
              key={r.name}
              style={{
                marginBottom: 26,
                borderLeft: `6px solid ${r.color}`,
                padding: '4px 20px',
                opacity: p,
                transform: `translateX(${(1 - p) * 40}px)`,
              }}
            >
              <div
                style={{
                  fontFamily: SERIF,
                  fontSize: 52,
                  color: r.color,
                  lineHeight: 1.1,
                }}
              >
                {r.name}
              </div>
              <div
                style={{
                  fontFamily: LABEL,
                  fontSize: 30,
                  fontWeight: 700,
                  color: WHITE_TEXT,
                }}
              >
                {r.ex.join('・')}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// ---------- the screen fills with NP-complete problems ----------

const NPC_NAMES = [
  '充足可能性問題', '3SAT', 'クリーク問題', '独立集合問題', '頂点被覆問題', 'ハミルトン閉路問題', 'ハミルトン路問題', '巡回セールスマン問題',
  'グラフ3彩色問題', '部分和問題', 'ナップサック問題', '分割問題', 'ビンパッキング問題', '集合被覆問題', '正確被覆問題', '3次元マッチング',
  '最大カット問題', 'ジョブショップ・スケジューリング', '整数計画問題', '最長路問題', 'シュタイナー木問題', '支配集合問題', 'フィードバック頂点集合', '部分グラフ同型問題',
  '彩色数問題', 'NAE-3SAT', '1-in-3 SAT', '3分割問題', '最短共通超文字列', '多数の文字列の最長共通部分列', '帯域幅問題', '有向ハミルトン閉路',
  'ヒッティング集合問題', 'MAX-2SAT', '二次ディオファントス方程式', '集合分割問題', 'フィードバック弧集合', '最大葉全域木', '次数制約全域木', '部分集合積問題',
  '最小テスト集合', 'クラスタ編集問題', '二次割当問題', 'k-センター問題', '最小エッジ支配集合', '辺彩色問題', '最大共通部分グラフ', 'マインスイーパー整合性問題',
  '回路の充足可能性', '最小極大マッチング', '平面3彩色', 'グラフ分割問題', 'クリーク被覆', '集合パッキング問題',
];
const FILL_FROM = 346;
const FILL_TO = 354;

// Boxes land big on top and then recede (smaller, dimmer), so the screen fills up and there seem to be endlessly many.
const NpcFill: React.FC<{frame: number}> = ({frame}) => {
  const beat = frameToBeat(frame);
  const out = prog(frame, FILL_TO - 0.25, FILL_TO);
  // slow at first, then faster and faster: in the last moment the screen is packed
  const atOf = (i: number) => FILL_FROM + (FILL_TO - 1.2 - FILL_FROM) * Math.pow(i / NPC_NAMES.length, 1.7);
  return (
    <AbsoluteFill style={{opacity: 1 - out}}>
      {NPC_NAMES.map((n, i) => {
        const at = atOf(i);
        if (beat < at) return null;
        const land = prog(frame, at, at + 0.15, Easing.out(Easing.cubic));
        const age = beat - at;
        // recede gently, so the screen fills up instead of emptying
        const recede = 1 / (1 + age * 0.12);
        // an even spread (R2 sequence) rather than clumps, so little of the background is left
        const x = 180 + ((0.5 + i * 0.7548776662) % 1) * 1560;
        const y = 100 + ((0.5 + i * 0.5698402910) % 1) * 780;
        return (
          <div
            key={n}
            style={{
              position: 'absolute',
              left: x,
              top: y,
              transform: `translate(-50%, -50%) scale(${lerp(1.6, 1, land) * (0.72 + 0.28 * recede)})`,
              padding: '20px 40px',
              border: `5px solid ${GOLD}`,
              background: `rgba(${Math.round(lerp(60, 14, 1 - recede))},${Math.round(lerp(48, 24, 1 - recede))},${Math.round(lerp(16, 40, 1 - recede))},0.96)`,
              color: GOLD,
              opacity: 0.35 + 0.65 * recede,
              fontFamily: LABEL,
              fontWeight: 700,
              fontSize: 70,
              whiteSpace: 'nowrap',
              boxShadow: `0 0 ${20 * recede}px rgba(255,200,87,0.6)`,
            }}
          >
            {n}
          </div>
        );
      })}
      <Caption frame={frame} at={FILL_FROM + 5} until={FILL_TO} x={960} y={900} color={WHITE_TEXT} size={44} weight={700}>
        <span style={{background: 'rgba(6,16,40,0.95)', padding: '8px 30px'}}>どれか1つでも速く解ければ、全てが速く解ける</span>
      </Caption>
    </AbsoluteFill>
  );
};

// ---------- P, NP, NP-hard, NP-complete ----------

const VENN_FROM = 310;
const VENN_FLIP = 314;
const VENN_TO = 318; // the parade then starts on the accent (PV 526)

// Two worlds, starting from the circle P = NP left by the question. If P = NP, the circle touches the
// edge of NP-hard from inside (NP-hard fades in around it). On the beat the world flips to P ≠ NP:
// P shrinks inside NP and NP-hard is flung back (anticipation, then overshoot), leaving NP-complete
// as the overlap.
const FLING = Easing.bezier(0.6, -0.45, 0.25, 1.35);
// the serif of 「P = NP」, with a Mincho for the kanji
const VENN_FONT = `"${SERIF}", "${TITLE}", serif`;
const Venn: React.FC<{frame: number}> = ({frame}) => {
  const slideIn = prog(frame, VENN_FROM - 0.5, VENN_FROM + 0.5, Easing.inOut(Easing.cubic));
  const hardIn = prog(frame, VENN_FROM, VENN_FROM + 1.25, Easing.inOut(Easing.quad));
  const hardDraw = prog(frame, VENN_FROM, VENN_FROM + 1.5, Easing.inOut(Easing.cubic));
  const labels = prog(frame, VENN_FROM, VENN_FROM + 0.5);
  const flip = frame >= b(VENN_FLIP);
  const m = prog(frame, VENN_FLIP, VENN_FLIP + 1, Easing.inOut(Easing.cubic));
  const comp = prog(frame, VENN_FLIP + 1, VENN_FLIP + 1.3, Easing.out(Easing.back(1.6)));
  const out = prog(frame, VENN_TO - 0.25, VENN_TO);
  const hit = decay(frame, VENN_FLIP, 8);
  const hit2 = decay(frame, VENN_FLIP + 1, 8);
  const NPC = {x: lerp(PNP_C.x, 700, slideIn), y: lerp(PNP_C.y, 540, slideIn), r: PNP_C.r};
  const P = {x: lerp(NPC.x, 600, m), y: NPC.y, r: lerp(NPC.r, 185, m)};
  // P = NP world: NP-hard's left end coincides with the circle's (internally tangent; ry² ≥ rx·r)
  const HARD = {x: lerp(NPC.x + 420, 1400, m), y: NPC.y, rx: lerp(720, 560, m), ry: lerp(470, 420, m)};
  const RED_H = '#ff6b7a';
  return (
    <AbsoluteFill style={{opacity: 1 - out}}>
      <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute'}}>
        <defs>
          <clipPath id="np-clip">
            <circle cx={NPC.x} cy={NPC.y} r={NPC.r} />
          </clipPath>
        </defs>
        <g style={{filter: glow(GLOW, 8)}}>
          <ellipse cx={HARD.x} cy={HARD.y} rx={HARD.rx} ry={HARD.ry} fill={RED_H} fillOpacity={0.08 * hardIn} stroke={RED_H} strokeWidth={5 + hit * 6} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - hardDraw} />
          <circle cx={NPC.x} cy={NPC.y} r={NPC.r} fill={GLOW} fillOpacity={0.05} stroke={GLOW} strokeWidth={6} />
          <circle cx={P.x} cy={P.y} r={P.r} fill={GOLD} fillOpacity={0.12} stroke={GOLD} strokeWidth={6} />
          {/* NP ∩ NP-hard */}
          {comp > 0 ? <ellipse cx={HARD.x} cy={HARD.y} rx={HARD.rx} ry={HARD.ry} fill={GOLD} fillOpacity={0.45 * comp} clipPath="url(#np-clip)" /> : null}
        </g>
        <text x={P.x} y={P.y + 26} textAnchor="middle" fontFamily={SERIF} fontSize={flip ? 72 : 96} fill={GOLD}>
          {flip ? 'P' : 'P = NP'}
        </text>
        {flip ? (
          // inside the circle, in the gap above P (clear of the circle's edge and of NP-hard)
          <text x={NPC.x} y={NPC.y - 210} textAnchor="middle" fontFamily={SERIF} fontSize={66} fill={GLOW} opacity={m}>
            NP
          </text>
        ) : null}
        <text x={1560} y={260} textAnchor="middle" fontFamily={VENN_FONT} fontSize={72} fill={RED_H} opacity={hardIn}>
          NP<tspan fontSize="0.8em">困難</tspan>
        </text>
      </svg>
      {/* which world: P = NP, then (on the beat) P ≠ NP */}
      <div style={{position: 'absolute', left: 80, top: 70, fontFamily: SERIF, fontSize: 84, color: flip ? RED_H : WHITE_TEXT, opacity: labels, transform: `scale(${1 + hit * 0.25})`, transformOrigin: 'left center', whiteSpace: 'nowrap', filter: glow(flip ? RED_H : GLOW, 10)}}>
        {flip ? 'P ≠ NP' : 'P = NP'}
        <span style={{fontFamily: LABEL, fontSize: 36, marginLeft: 16, color: GLOW}}>なら</span>
      </div>
      {comp > 0 ? (
        <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute', opacity: comp}}>
          <line x1={905} y1={205} x2={925} y2={360} stroke={GOLD} strokeWidth={4} />
          <circle cx={925} cy={365} r={8} fill={GOLD} />
        </svg>
      ) : null}
      {comp > 0 ? (
        <div style={{position: 'absolute', left: 905, top: 130, transform: `translate(-50%, -50%) scale(${comp * (1 + hit2 * 0.2)})`, textAlign: 'center', fontFamily: LABEL, color: WHITE_TEXT, whiteSpace: 'nowrap'}}>
          <div style={{fontFamily: VENN_FONT, fontSize: 80, filter: glow(GOLD, 14)}}>NP<span style={{fontSize: '0.8em'}}>完全</span></div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

// ---------- the Millennium Prize Problems ----------

const MILLENNIUM: {name: string; solved: boolean}[] = [
  {name: 'P対NP問題', solved: false},
  {name: 'リーマン予想', solved: false},
  {name: 'ポアンカレ予想', solved: true},
  {name: 'ホッジ予想', solved: false},
  {name: 'ナビエ–ストークス方程式の解の存在と滑らかさ', solved: false},
  {name: 'ヤン–ミルズ方程式と質量ギャップ問題', solved: false},
  {name: 'バーチ・スウィンナートン＝ダイアー予想', solved: false},
];
const MIL_FROM = 354;
const FOCUS = 362;

const Millennium: React.FC<{frame: number}> = ({frame}) => {
  const countFrame = useFrameTime(frame);
  const head = prog(frame, MIL_FROM, MIL_FROM + 0.75);
  // the list clears out first, then P vs NP comes forward (no crossfade between the two)
  const listOut = prog(frame, FOCUS, FOCUS + 0.35);
  const focus = prog(frame, FOCUS + 0.3, FOCUS + 1, Easing.inOut(Easing.cubic));
  const move = prog(frame, 363, 364, Easing.inOut(Easing.cubic));
  const prize = prog(frame, 364, 364.5, Easing.out(Easing.back(1.4)));
  const unsolved = frame >= b(372);
  const uHit = decay(frame, 372, 10);
  // the prize counts up digit by digit: each beat adds a power of ten
  // one more digit on every beat: $1 on 364 … $1,000,000 on 370
  const money = Math.floor(Math.pow(10, interpolate(countFrame, [b(364), b(370)], [0, 6], clamp)) + 1e-6);
  const moneyHit = decay(frame, 370, 10);
  // P and NP breathe slowly behind: never settling
  const breathe = 0.5 + 0.5 * Math.sin((frame - b(MIL_FROM)) / 40);
  const pR = lerp(170, 230, breathe);
  return (
    <AbsoluteFill>
      <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute', opacity: focus * 0.55 * (1 - 0.8 * prize)}}>
        <g transform="translate(960, 470)" style={{filter: glow(GLOW, 10)}}>
          <circle r={300} fill="none" stroke={GLOW} strokeWidth={5} />
          <circle cx={lerp(-80, -40, breathe)} r={pR} fill={GOLD} fillOpacity={0.1} stroke={GOLD} strokeWidth={5} />
        </g>
      </svg>
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 70,
          textAlign: 'center',
          fontFamily: LABEL,
          color: WHITE_TEXT,
          opacity: head * (1 - listOut),
        }}
      >
        <div style={{fontSize: 56, fontWeight: 700, letterSpacing: '0.1em'}}>ミレニアム懸賞問題</div>
      </div>
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: 170,
          // a fixed width: the boxes never grow as longer names arrive
          width: 1360,
          transform: 'translateX(-50%)',
          opacity: 1 - listOut,
        }}
      >
        {MILLENNIUM.map((m, i) => {
          const at = MIL_FROM + 1 + i;
          const p = prog(frame, at, at + 0.3, Easing.out(Easing.back(1.6)));
          if (p <= 0) return null;
          const top = i === 0;
          return (
            <div
              key={m.name}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '20px 30px',
                marginBottom: 12,
                border: `${top ? 4 : 2}px solid ${top ? GOLD : DIMC}`,
                fontFamily: LABEL,
                fontSize: top ? 46 : 36,
                fontWeight: 700,
                color: top ? GOLD : WHITE_TEXT,
                transform: `translateX(${(1 - p) * 80}px)`,
                opacity: p,
              }}
            >
              <span style={{whiteSpace: 'nowrap'}}>{m.name}</span>
              <span
                style={{
                  fontSize: 30,
                  color: m.solved ? DIMC : CRED_C,
                  letterSpacing: '0.05em',
                  whiteSpace: 'nowrap',
                  marginLeft: 24,
                }}
              >
                {m.solved ? '解決（2003年、ペレルマン）' : '未解決'}
              </span>
            </div>
          );
        })}
      </div>
      {/* P vs NP leaves the list for the top-left corner; the prize takes the middle */}
      {focus > 0 ? (
        <div
          style={{
            position: 'absolute',
            left: lerp(960, 90, move),
            top: lerp(330, 60, move),
            transform: `translateX(${lerp(-50, 0, move)}%) scale(${lerp(1, 0.5, move) * (0.8 + focus * 0.2)})`,
            transformOrigin: 'left top',
            textAlign: move > 0.5 ? 'left' : 'center',
            fontFamily: LABEL,
            color: WHITE_TEXT,
            opacity: focus,
            whiteSpace: 'nowrap',
          }}
        >
          <div style={{fontSize: 150, fontWeight: 700, letterSpacing: '0.04em', filter: glow(GOLD, 16)}}>P対NP問題</div>
          <div style={{fontSize: 52, color: GOLD, opacity: move}}>理論計算機科学で最も重要な未解決問題</div>
        </div>
      ) : null}
      {prize > 0 ? (
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 290,
            textAlign: 'center',
            fontFamily: MONO,
            fontSize: 230,
            fontWeight: 700,
            color: GOLD,
            opacity: prize,
            // nudged right: the thin $ and commas make the figure's weight sit left of centre
            transform: `translateX(16px) scale(${0.7 + prize * 0.3})`,
            // reaching $1,000,000 it does not grow; it flares up instead
            textShadow: `0 0 ${30 + moneyHit * 90}px rgba(255,200,87,${0.85 + moneyHit * 0.15})`,
            filter: moneyHit > 0.02 ? `brightness(${1 + moneyHit * 0.6})` : undefined,
          }}
        >
          ${money.toLocaleString('en-US')}
        </div>
      ) : null}
      {unsolved ? (
        <div style={{position: 'absolute', left: '50%', top: 720, transform: `translate(-50%, -50%) rotate(-5deg) scale(${1 + uHit * 0.6})`, padding: '4px 60px 4px calc(60px + 0.25em)', border: `10px solid ${CRED_C}`, color: CRED_C, background: 'rgba(6,16,40,0.85)', fontFamily: LABEL, fontWeight: 700, fontSize: 100, letterSpacing: '0.25em'}}>
          UNSOLVED
        </div>
      ) : null}
      <Caption frame={frame} at={374} until={378} x={960} y={900} color={WHITE_TEXT} size={46} weight={700}>
        50年以上、未解決
      </Caption>
    </AbsoluteFill>
  );
};

// ---------- scene ----------

// "Solvable, but not in time": the search tree explodes, 2ⁿ runs past the atoms of the universe and lingers.
export const Explosion: React.FC<{frame: number}> = ({frame}) => {
  const beat = frameToBeat(frame);
  const titleIn = prog(frame, 262, 262.5, Easing.out(Easing.back(1.5)));
  const titleOut = prog(frame, 265.5, 266);
  const S = ({children}: {children: React.ReactNode}) => <span style={{fontSize: '0.6em', position: 'relative', top: '-0.7em'}}>{children}</span>;
  return (
    <AbsoluteFill style={{backgroundColor: NAVY}}>
      {beat < 266 ? (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            transform: `translate(-50%, -50%) scale(${0.8 + titleIn * 0.2})`,
            opacity: titleIn * (1 - titleOut),
            fontFamily: LABEL,
            fontWeight: 700,
            fontSize: 150,
            color: GLOW,
            whiteSpace: 'nowrap',
            filter: glow(GLOW, 14),
          }}
        >
          解けても、間に合わない
        </div>
      ) : null}
      {beat >= TREE_FROM && beat < TREE_END ? <SearchTree frame={frame} /> : null}
      <Exponent frame={frame} />
      <Caption frame={frame} at={278} until={280} x={960} y={920} color={GOLD} size={40} weight={700}>
        2<S>100</S> 通り：1秒に1兆通り調べても、約400億年（宇宙の年齢の約3倍）
      </Caption>
      <Caption frame={frame} at={280} until={282} x={960} y={920} color={GOLD} size={40} weight={700}>
        2<S>300</S> ≈ 10<S>90</S>：観測可能な宇宙の原子の数（約10<S>80</S>）を超える
      </Caption>
      {/* trial division of a 2048-bit number goes up to its square root, 2¹⁰²⁴ */}
      <Caption frame={frame} at={282} until={TREE_END - 0.5} x={960} y={920} color={GOLD} size={40} weight={700}>
        2<S>1024</S> ≈ 10<S>308</S>：RSA-2048（617桁）の素因数を総当たりで探すときの候補の数
      </Caption>
    </AbsoluteFill>
  );
};

// Sudoku, brute-force SAT (it lingers once satisfied), then 「NP完全」 on its own.
const SatPart: React.FC<{frame: number}> = ({frame}) => {
  const beat = frameToBeat(frame);
  const cook = prog(frame, COOK_AT, COOK_AT + 0.5, Easing.out(Easing.back(1.4))) * (beat < COOK_TO ? 1 : 0);
  // like a screen switching off: flat to a line, then the line to a point
  const offY = prog(frame, COOK_TO - COOK_OFF, COOK_TO - COOK_OFF * 0.4, Easing.in(Easing.cubic));
  const offX = prog(frame, COOK_TO - COOK_OFF * 0.4, COOK_TO, Easing.in(Easing.cubic));
  const spark = beat >= COOK_TO ? decay(frame, COOK_TO, 3) : 0;
  const satLeft = beat < COOK_AT ? 1 : Math.exp(-(beat - COOK_AT) / 0.7);
  return (
    <AbsoluteFill style={{backgroundColor: NAVY}}>
      {beat >= 282 && beat < 290 ? <Sudoku frame={frame} /> : null}
      {/* behind 「NP完全」 the formula lingers faintly, then fades exponentially: gone (scene 299.3, 3:08) before the
          screen switches off */}
      {beat >= 290 && satLeft > 0.01 ? (
        <AbsoluteFill style={{opacity: satLeft}}>
          <Sat frame={frame} />
        </AbsoluteFill>
      ) : null}
      {cook > 0 ? <AbsoluteFill style={{backgroundColor: 'rgba(6,16,40,0.9)', opacity: cook}} /> : null}
      {cook > 0 ? (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 540,
            // a little larger than the cards before it (× 1.15)
            transform: `translate(-50%, -50%) scale(${1.15 * cook * (1 + decay(frame, COOK_AT, 8) * 0.15) * lerp(1, 0.02, offX)}, ${1.15 * cook * (1 + decay(frame, COOK_AT, 8) * 0.15) * lerp(1, 0.012, offY)})`,
            filter: offY > 0 ? `brightness(${1 + offY * 2})` : undefined,
            textAlign: 'center',
            fontFamily: LABEL,
            color: WHITE_TEXT,
            whiteSpace: 'nowrap',
            padding: '24px 70px',
            background: 'rgba(6,16,40,0.92)',
            boxShadow: '0 0 120px 80px rgba(6,16,40,0.92)',
          }}
        >
          <div style={{fontSize: 40}}>充足可能性問題は</div>
          <div style={{fontSize: 170, fontWeight: 700, lineHeight: 1.1, filter: glow(GOLD, 18)}}>NP完全</div>
          <div style={{fontSize: 30, letterSpacing: '0.4em', color: GOLD, fontWeight: 700}}>NP-COMPLETE</div>
          <div style={{fontSize: 36, marginTop: 14}}>
            NP のどの問題も<span style={{color: GOLD}}>充足可能性問題</span>に変換できる
          </div>
          <div style={{fontSize: 26, color: DIMC, marginTop: 8}}>Cook-Levin の定理</div>
        </div>
      ) : null}
      {/* switching off like an old screen: the whole picture flashes, collapses to one bright line across the screen,
          the line to a point, and the point glows out over the empty beat */}
      {offY > 0 && beat < COOK_TO ? (
        <>
          <AbsoluteFill style={{backgroundColor: '#fff', opacity: 0.35 * (1 - offY) + 0.15}} />
          <div style={{position: 'absolute', left: 960 - 960 * lerp(1, 0.004, offX), top: 540 - lerp(60, 3, offY), width: 1920 * lerp(1, 0.004, offX), height: lerp(120, 6, offY), background: '#fff', boxShadow: `0 0 40px 12px ${GOLD}`, opacity: 0.9}} />
        </>
      ) : null}
      {spark > 0.02 ? (
        <div style={{position: 'absolute', left: 960 - 6, top: 540 - 6, width: 12, height: 12, borderRadius: 6, background: '#fff', opacity: spark * 0.8, boxShadow: `0 0 ${10 + spark * 16}px ${2 + spark * 6}px ${GOLD}`}} />
      ) : null}
      <Panel
        frame={frame}
        theme="dark"
        until={290}
        rows={[
          {
            k: 'P',
            v: (
              <>
                多項式時間で解ける
              </>
            ),
            at: 282.5,
          },
          {k: 'NP', v: <>YES の証拠を多項式時間で検証できる</>, at: 286},
        ]}
      />
    </AbsoluteFill>
  );
};

// part 'sat': sudoku → SAT → 「NP完全」 (scene beats 282–302); part 'pnp': P = NP ? to the end (298–).
const COOK_AT = 296;
const COOK_TO = 301; // switched off on the beat; the empty screen holds for a beat, then the clauses land (PV 486)
const COOK_OFF = 0.5; // beats: the flash on the half beat, squeeze to a line, then to a point (gone on the beat)

export const Complexity: React.FC<{frame: number; part: 'sat' | 'pnp'}> = ({frame, part}) => {
  const beat = frameToBeat(frame);
  if (part === 'sat') return <SatPart frame={frame} />;
  // a light pulse on every accent where something lands (the Venn flip, each problem), so the hits read
  const flash = Math.max(decay(frame, 306, 8) * 0.6, decay(frame, 372, 8) * 0.15, decayAny(frame, [...PARADE.slice(1), ...PARADE2].map((p) => p.at), 5) * 0.12);
  return (
    <AbsoluteFill style={{backgroundColor: NAVY}}>
      <AbsoluteFill style={{opacity: 1 - 0.75 * (prog(frame, 306, 306.3) - prog(frame, 309.25, 309.75))}}>
        <PvsNP frame={frame} from={298} to={VENN_FROM - 0.5} wobble={prog(frame, 302, 306)} />
      </AbsoluteFill>
      {beat >= 306 && beat < 309.75 ? (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            transform: `translate(-50%, -50%) scale(${1 + decay(frame, 306, 10) * 0.4})`,
            opacity: 1 - prog(frame, 309.25, 309.75),
            fontFamily: SERIF,
            fontSize: 220,
            color: WHITE_TEXT,
            whiteSpace: 'nowrap',
            filter: glow(GOLD, 20),
          }}
        >
          P = NP ?
        </div>
      ) : null}
      {/* chorus 2: the Venn diagram, then the parades and the rings, played faster than they were written */}
      {beat >= VENN_FROM - 0.5 && beat < VENN_TO ? <Venn frame={frame} /> : null}
      {/* the parade starts on its second problem, so every problem lands on a 4-beat accent */}
      {beat >= VENN_TO && beat < 330 ? (
        <>
          <Parade frame={frame} />
          <ParadeLabels frame={frame} />
        </>
      ) : null}
      {beat >= 330 && beat < 338 ? (
        <>
          <Parade2 frame={frame} />
          <Parade2Labels frame={frame} />
        </>
      ) : null}
      {beat >= 338 && beat < RINGS_END ? <Rings frame={frame} /> : null}
      <Caption frame={frame} at={344.5} until={RINGS_END} x={RINGS_NOTE.x} y={RINGS_NOTE.y} color={GLOW} size={34}>
        P ≠ EXPTIME は証明済み
      </Caption>
      {beat >= FILL_FROM && beat < FILL_TO ? <NpcFill frame={frame} /> : null}
      {beat >= MIL_FROM ? <Millennium frame={frame} /> : null}
      <Panel
        frame={frame}
        theme="dark"
        until={310}
        rows={[
          {
            k: 'P',
            v: (
              <>
                多項式時間で解ける
              </>
            ),
            at: 298,
          },
          {k: 'NP', v: <>YES の証拠を多項式時間で検証できる</>, at: 298.25},
          {k: 'QUESTION', v: <>P と NP は同じか？</>, at: 298.5},
        ]}
      />
      <AbsoluteFill
        style={{
          backgroundColor: '#fff',
          opacity: flash,
          pointerEvents: 'none',
        }}
      />
    </AbsoluteFill>
  );
};

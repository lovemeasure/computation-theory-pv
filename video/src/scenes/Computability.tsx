import React from 'react';
import {AbsoluteFill, Easing, interpolate} from 'remotion';
import {AC_GREEN_DARK, Caption, ClassLabel, Stamp} from '../components/Labels';
import {Tape} from '../components/Tape';
import {RUN_RESULTS} from '../lib/tm';
import {Dim, Panel, Sub} from '../components/Panel';
import {Pt, b, clamp, decay, decayAny, hash, lerp, prog} from '../lib/anim';
import {BEAT_FRAMES, HEIGHT, WIDTH, frameToBeat, range} from '../lib/beats';
import {LABEL, MONO, SERIF, TITLE} from '../lib/fonts';
import {BLACK, CRED, DARK_DIM, WHITE} from '../lib/palette';
import {useShakeFrame} from '../lib/shutter';

// Computability world (beats 158–262, 1:00–1:40): black, white and red.
//  158     the dive into the tape cell lands (see StackLimit): flash, black.
//  158–170 a real Turing machine decides 001122 with its tape.
//  170–190 universal TM: a machine inside a cell of the tape, again and again (infinite zoom).
//  190–198 Church–Turing thesis: every model collapses into one TM.
//  198–206 machines can be numbered, languages cannot: most problems are not computable.
//  206–214 a program that prints itself (quine, recursion theorem).
//  214–222 "does this program halt?" — a table of machines × inputs fills up.
//  222     the diagonal cuts the table; 226 it shatters. The halting problem is undecidable.
//  230–246 reductions spread undecidability; 246–262 Rice's theorem stamps.


// ---------- universal TM: infinite zoom ----------

const CELL = 120;
const NEST = 0.075; // scale of the machine drawn inside a cell
const LEVELS = 5;

const MiniTape: React.FC<{level: number; step: number}> = ({level, step}) => {
  const cells = range(-5, 6);
  return (
    <g>
      {cells.map((k) => {
        if (k === 0) return null;
        const bit = hash(level * 31 + k * 7 + Math.floor(step) * 3) > 0.5 ? '1' : '0';
        const sym = level === 0 && k === 1 ? '#' : bit;
        return (
          <g key={k} transform={`translate(${k * CELL}, 0)`}>
            <rect x={-CELL / 2} y={-CELL / 2} width={CELL} height={CELL} fill="none" stroke={WHITE} strokeWidth={3} />
            <text y={22} textAnchor="middle" fontFamily={MONO} fontSize={62} fill={WHITE}>
              {sym}
            </text>
          </g>
        );
      })}
      {/* the cell under the head holds the next machine */}
      <rect x={-CELL / 2} y={-CELL / 2} width={CELL} height={CELL} fill="none" stroke={CRED} strokeWidth={4} />
      <polygon points={`-22,${-CELL / 2 - 44} 22,${-CELL / 2 - 44} 0,${-CELL / 2 - 12}`} fill={WHITE} />
      <g transform={`translate(0, ${-CELL / 2 - 100})`}>
        <rect x={-74} y={-34} width={148} height={68} fill="none" stroke={WHITE} strokeWidth={3} />
        <text y={16} textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontSize={44} fill={WHITE}>
          q
          <tspan fontSize={28} dy={8}>
            {(Math.floor(step + level) % 7) + 1}
          </tspan>
        </text>
      </g>
    </g>
  );
};

const Utm: React.FC<{frame: number}> = ({frame}) => {
  const zoomSteps = [174, 180, 186];
  const z = zoomSteps.reduce((acc, s) => acc + interpolate(frame, [b(s), b(s + 2)], [0, 1], {...clamp, easing: Easing.inOut(Easing.cubic)}), 0);
  const cam = Math.pow(1 / NEST, z);
  const step = frameToBeat(frame);
  const enter = prog(frame, 170, 171.5);
  const levels: React.ReactNode[] = [];
  for (let L = LEVELS - 1; L >= 0; L--) {
    const s = Math.pow(NEST, L) * cam;
    if (s > 4 || s < 0.003) continue;
    levels.push(
      <g key={L} transform={`scale(${Math.pow(NEST, L)})`} opacity={interpolate(s, [2.5, 4], [1, 0], clamp)}>
        <MiniTape level={L} step={step} />
      </g>,
    );
  }
  return (
    <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute'}}>
      <g transform={`translate(${WIDTH / 2}, ${HEIGHT / 2 + 80 + (1 - enter) * 500}) scale(${cam})`}>{levels}</g>
    </svg>
  );
};

// ---------- Church–Turing thesis ----------

const ICONS: {name: string; draw: React.ReactNode}[] = [
  {
    name: 'DFA',
    draw: (
      <g>
        <circle cx={-50} r={26} /> <circle cx={50} r={26} /> <circle cx={50} r={18} />
        <path d="M-24,0 L24,0" />
      </g>
    ),
  },
  {
    name: 'PDA',
    draw: (
      <g>
        <path d="M-40,-60 L-40,50 L40,50 L40,-60" />
        <rect x={-30} y={20} width={60} height={22} /> <rect x={-30} y={-8} width={60} height={22} />
      </g>
    ),
  },
  {
    name: 'λ計算',
    draw: (
      <text y={30} textAnchor="middle" fontFamily={SERIF} fontSize={90} stroke="none" fill={WHITE}>
        λ
      </text>
    ),
  },
  {
    name: 'PC',
    draw: (
      <g>
        <rect x={-60} y={-50} width={120} height={78} rx={6} />
        <path d="M-80,44 L80,44 L66,28 L-66,28 Z" />
      </g>
    ),
  },
  {
    name: 'スマホ',
    draw: (
      <g>
        <rect x={-32} y={-60} width={64} height={120} rx={12} />
        <circle cy={44} r={6} />
      </g>
    ),
  },
  {
    name: 'プログラム',
    draw: (
      <text y={20} textAnchor="middle" fontFamily={MONO} fontSize={58} stroke="none" fill={WHITE}>
        {'{ }'}
      </text>
    ),
  },
];

const ChurchTuring: React.FC<{frame: number}> = ({frame}) => {
  const merge = prog(frame, 193, 194.5, Easing.in(Easing.cubic));
  const flash = decay(frame, 194.5, 8);
  return (
    <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute'}}>
      {ICONS.map((ic, i) => {
        const a = (i / ICONS.length) * Math.PI * 2 - Math.PI / 2;
        const appear = prog(frame, 190 + i * 0.33, 190.5 + i * 0.33, Easing.out(Easing.back(1.6)));
        const r = lerp(330, 0, merge);
        const x = WIDTH / 2 + Math.cos(a) * r;
        const y = HEIGHT / 2 + 40 + Math.sin(a) * r;
        if (appear <= 0) return null;
        return (
          <g key={i} transform={`translate(${x}, ${y}) scale(${1.6 * appear * (1 - merge * 0.7)})`} opacity={1 - merge}>
            <g fill="none" stroke={WHITE} strokeWidth={4}>
              {ic.draw}
            </g>
            <text y={100} textAnchor="middle" fontFamily={LABEL} fontSize={24} fill={WHITE}>
              {ic.name}
            </text>
          </g>
        );
      })}
      {frame >= b(194.5) ? (
        <g transform={`translate(${WIDTH / 2}, ${HEIGHT / 2 + 40}) scale(${1 + flash * 0.3})`}>
          {range(-3, 4).map((k) => (
            <rect key={k} x={k * 90 - 45} y={-45} width={90} height={90} fill="none" stroke={WHITE} strokeWidth={4} />
          ))}
          <polygon points="-20,-90 20,-90 0,-58" fill={WHITE} />
        </g>
      ) : null}
      <circle cx={WIDTH / 2} cy={HEIGHT / 2 + 40} r={400 * flash} fill={WHITE} opacity={flash * 0.6} />
    </svg>
  );
};

// ---------- a real TM decides 001122 (0^n 1^n 2^n) ----------

const TmRun: React.FC<{frame: number}> = ({frame}) => {
  // after the shards are gone: a moment of darkness, the whole tape rises from below, then the head
  const enter = prog(frame, 159.5, 160.25, Easing.out(Easing.cubic));
  const head = prog(frame, 160.5, 160.85, Easing.out(Easing.back(2)));
  const out = prog(frame, 169.5, 170.5);
  return (
    <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute', opacity: 1 - out}}>
      <g transform={`translate(${WIDTH / 2}, ${620 + (1 - enter) * 760}) scale(1.1)`} opacity={enter > 0 ? 1 : 0}>
        <Tape frame={frame} glow={decay(frame, 162, 6)} inputAppear={() => b(159.5) - 8} outerAppear={() => b(159.5) - 8} headScale={head} />
      </g>
    </svg>
  );
};

// ---------- countable machines, uncountable languages ----------

const Countable: React.FC<{frame: number}> = ({frame}) => {
  const zoom = interpolate(frame, [b(200), b(203)], [1, 0.12], {...clamp, easing: Easing.inOut(Easing.cubic)});
  const sea = prog(frame, 200.5, 202.5);
  const out = prog(frame, 205.5, 206);
  return (
    <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute', opacity: 1 - out}}>
      <defs>
        <pattern id="sea" width={60} height={60} patternUnits="userSpaceOnUse">
          {range(0, 14).map((k) => (
            <circle key={k} cx={hash(k * 2.3) * 60} cy={hash(k * 4.1) * 60} r={1.4 + hash(k) * 1.6} fill={CRED} opacity={0.35 + hash(k * 7) * 0.5} />
          ))}
        </pattern>
      </defs>
      <rect width={WIDTH} height={HEIGHT} fill="url(#sea)" opacity={sea} />
      <g transform={`translate(${WIDTH / 2}, ${HEIGHT / 2}) scale(${zoom})`}>
        {range(0, 9).map((k) => {
          const p = prog(frame, 198 + k * 0.2, 198.4 + k * 0.2, Easing.out(Easing.back(1.6)));
          return (
            <g key={k} transform={`translate(${(k - 4) * 200}, 0) scale(${p})`}>
              <rect x={-80} y={-60} width={160} height={120} fill={BLACK} stroke={WHITE} strokeWidth={4} />
              <text y={14} textAnchor="middle" fontFamily={SERIF} fontSize={44} fill={WHITE}>
                ⟨M
                <tspan fontSize={28} dy={8}>
                  {k + 1}
                </tspan>
                <tspan dy={-8}>⟩</tspan>
              </text>
              <text y={110} textAnchor="middle" fontFamily={MONO} fontSize={40} fill="#7f8aa3">
                {k + 1}
              </text>
            </g>
          );
        })}
        <text x={5 * 200} y={14} textAnchor="middle" fontFamily={MONO} fontSize={60} fill={WHITE} opacity={prog(frame, 199.5, 200)}>
          …
        </text>
      </g>
    </svg>
  );
};

// ---------- a program that prints itself ----------

const QUINE = "s='s=%r;print(s%%s)';print(s%s)";

const Quine: React.FC<{frame: number}> = ({frame}) => {
  const typed = Math.floor(interpolate(frame, [b(206), b(207)], [0, QUINE.length], clamp));
  const depth = interpolate(frame, [b(207.5), b(213)], [0, 9], clamp);
  const out = prog(frame, 213.5, 214);
  const copies: React.ReactNode[] = [];
  for (let k = 1; k <= Math.floor(depth); k++) {
    const s = Math.pow(0.78, k);
    const hit = decay(frame, 207.5 + (k - 1) * (5.5 / 9), 6);
    copies.push(
      <div
        key={k}
        style={{
          position: 'absolute',
          left: '50%',
          top: 470 + ((130 * (1 - Math.pow(0.78, k))) / (1 - 0.78)) * 0.9,
          transform: `translate(-50%, 0) scale(${s})`,
          transformOrigin: 'center top',
          padding: '14px 26px',
          border: `3px solid ${k % 2 ? CRED : WHITE}`,
          fontFamily: MONO,
          fontSize: 46,
          color: WHITE,
          whiteSpace: 'pre',
          opacity: Math.min(1, depth - k + 1) * (0.5 + 0.5 * s),
          boxShadow: hit > 0.1 ? `0 0 ${30 * hit}px ${CRED}` : undefined,
        }}
      >
        <span style={{color: DARK_DIM, fontSize: 30}}>出力 {k}：</span>
        {QUINE}
      </div>,
    );
  }
  return (
    <AbsoluteFill style={{opacity: 1 - out}}>
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: 300,
          transform: 'translate(-50%, 0)',
          padding: '18px 30px',
          border: `4px solid ${WHITE}`,
          fontFamily: MONO,
          fontSize: 50,
          color: WHITE,
          whiteSpace: 'pre',
        }}
      >
        <span style={{color: DARK_DIM, fontSize: 32}}>プログラム：</span>
        {QUINE.slice(0, typed)}
        <span style={{opacity: typed < QUINE.length && Math.floor(frame / 4) % 2 ? 1 : 0}}>▮</span>
      </div>
      {copies}
    </AbsoluteFill>
  );
};

// ---------- halting problem ----------

const N = 6;
const TABLE_X = 700;
const TABLE_Y = 150;
const TC = 100;
const entry = (i: number, j: number) => {
  const h = hash(i * 13 + j * 7 + 1);
  return h < 0.45 ? '✓' : h < 0.8 ? '✗' : '∞';
};
const flip = (s: string) => (s === '✓' ? '✗' : '✓');

const DiagonalTable: React.FC<{frame: number}> = ({frame}) => {
  const shatter = Math.max(0, frame - b(226));
  if (shatter > BEAT_FRAMES * 4) return null;
  const slash = prog(frame, 222, 222.25, Easing.linear);
  const flipped = frame >= b(223);
  const dRow = prog(frame, 223.5, 224.5);
  const cells: React.ReactNode[] = [];
  const cellAt = (key: string, x: number, y: number, content: React.ReactNode, color: string, fill: string, k: number) => {
    let tx = x;
    let ty = y;
    let rot = 0;
    let o = 1;
    if (shatter > 0) {
      const dir = Math.atan2(y - 600, x - 960) + (hash(k) - 0.5);
      tx += Math.cos(dir) * shatter * (20 + hash(k * 3) * 30);
      ty += Math.sin(dir) * shatter * (20 + hash(k * 3) * 30) + shatter * shatter * 0.3;
      rot = (hash(k * 5) - 0.5) * shatter * 12;
      o = 1 - shatter / (BEAT_FRAMES * 4);
    }
    cells.push(
      <g key={key} transform={`translate(${tx}, ${ty}) rotate(${rot})`} opacity={o}>
        <rect x={-TC / 2} y={-TC / 2} width={TC} height={TC} fill={fill} stroke={WHITE} strokeWidth={2} />
        <text y={18} textAnchor="middle" fontFamily={LABEL} fontSize={46} fill={color}>
          {content}
        </text>
      </g>,
    );
  };
  for (let j = 0; j < N; j++) {
    const appear = prog(frame, 214 + j * 0.15, 214.5 + j * 0.15);
    if (appear > 0) cellAt(`h${j}`, TABLE_X + (j + 1) * TC, TABLE_Y, <tspan fontSize={34}>⟨M{'₀₁₂₃₄₅₆₇₈₉'[j + 1]}⟩</tspan>, DARK_DIM, BLACK, 500 + j);
  }
  for (let i = 0; i < N; i++) {
    const appear = prog(frame, 214 + i * 0.15, 214.5 + i * 0.15);
    if (appear > 0) cellAt(`r${i}`, TABLE_X, TABLE_Y + (i + 1) * TC, `M${'₀₁₂₃₄₅₆₇₈₉'[i + 1]}`, DARK_DIM, BLACK, 600 + i);
    for (let j = 0; j < N; j++) {
      const at = 215 + hash(i * 6 + j) * 6;
      if (frame < b(at)) continue;
      const diag = i === j;
      const s = entry(i, j);
      const shown = diag && flipped ? flip(s) : s;
      cellAt(`c${i}-${j}`, TABLE_X + (j + 1) * TC, TABLE_Y + (i + 1) * TC, shown, diag && flipped ? BLACK : WHITE, diag && flipped ? CRED : BLACK, i * N + j);
    }
  }
  if (dRow > 0) {
    const y = TABLE_Y + (N + 1) * TC + (1 - dRow) * 200;
    cellAt('dl', TABLE_X, y, 'D', CRED, BLACK, 900);
    for (let j = 0; j < N; j++) cellAt(`d${j}`, TABLE_X + (j + 1) * TC, y, flip(entry(j, j)), CRED, BLACK, 910 + j);
    cellAt('dq', TABLE_X + (N + 1) * TC, y, '?', BLACK, CRED, 999);
    if (frame >= b(224.5)) cellAt('dh', TABLE_X + (N + 1) * TC, TABLE_Y, <tspan fontSize={34}>⟨D⟩</tspan>, CRED, BLACK, 998);
  }
  const x0 = TABLE_X + TC / 2;
  const y0 = TABLE_Y + TC / 2;
  const len = (N + 0.6) * TC;
  return (
    <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute'}}>
      {cells}
      {slash > 0 && shatter === 0 ? (
        <line x1={x0 - 60} y1={y0 - 60} x2={x0 - 60 + (len + 120) * slash} y2={y0 - 60 + (len + 120) * slash} stroke={CRED} strokeWidth={14} strokeLinecap="round" />
      ) : null}
    </svg>
  );
};

// ---------- reductions and Rice ----------

const PROBLEMS: {name: React.ReactNode; x: number; y: number; at: number}[] = [
  {
    name: (
      <>
        HALT<Sub>TM</Sub>
      </>
    ),
    x: 960,
    y: 560,
    at: 230,
  },
  {
    name: (
      <>
        A<Sub>TM</Sub>
      </>
    ),
    x: 560,
    y: 360,
    at: 231,
  },
  {
    name: (
      <>
        E<Sub>TM</Sub>
      </>
    ),
    x: 1360,
    y: 360,
    at: 231.5,
  },
  {
    name: (
      <>
        EQ<Sub>TM</Sub>
      </>
    ),
    x: 1700,
    y: 520,
    at: 232,
  },
  {
    name: (
      <>
        REGULAR<Sub>TM</Sub>
      </>
    ),
    x: 250,
    y: 520,
    at: 232.5,
  },
  {
    name: (
      <>
        ALL<Sub>CFG</Sub>
      </>
    ),
    x: 960,
    y: 800,
    at: 233,
  },
  {name: <>PCP</>, x: 1460, y: 700, at: 233.5},
  {
    name: (
      <>
        EQ<Sub>CFG</Sub>
      </>
    ),
    x: 470,
    y: 720,
    at: 234,
  },
  // from Sipser too: emptiness for linear bounded automata, infinitely many accepted strings, ambiguity of grammars
  {
    name: (
      <>
        E<Sub>LBA</Sub>
      </>
    ),
    x: 290,
    y: 210,
    at: 234.5,
  },
  {
    name: (
      <>
        INFINITE<Sub>TM</Sub>
      </>
    ),
    x: 960,
    y: 200,
    at: 235,
  },
  {
    name: (
      <>
        AMBIG<Sub>CFG</Sub>
      </>
    ),
    x: 1690,
    y: 850,
    at: 235.5,
  },
];
// Half widths of the problem boxes (for where the arrows stop).
const BOX_HALF = [121, 71, 69, 87, 174, 109, 76, 94, 75, 167, 145]; // measured from the rendered boxes
const BOX_HALF_H = 46; // half the height of a box (padding, line, border)

// each arrow lands with its target box
const REDUCE: [number, number, number][] = [
  [0, 1, 231],
  [0, 2, 231.5],
  [2, 3, 232],
  [0, 4, 232.5],
  [0, 5, 233],
  [0, 6, 233.5],
  [5, 7, 234],
  [1, 8, 234.5],
  [0, 9, 235],
  [6, 10, 235.5],
];

const Reductions: React.FC<{frame: number}> = ({frame}) => {
  const out = prog(frame, 245, 246);
  return (
    <AbsoluteFill style={{opacity: 1 - out}}>
      <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute'}}>
        {REDUCE.map(([f, t, at], i) => {
          const p = prog(frame, at, at + 0.75);
          if (p <= 0) return null;
          const A = PROBLEMS[f];
          const B = PROBLEMS[t];
          const x = lerp(A.x, B.x, p);
          const y = lerp(A.y, B.y, p);
          // stop at the edge of the target box and draw an arrowhead: the reduction goes this way
          const ang = Math.atan2(B.y - A.y, B.x - A.x);
          const hw = BOX_HALF[t];
          const edge = Math.min(Math.abs(hw / Math.cos(ang) || Infinity), Math.abs(BOX_HALF_H / Math.sin(ang) || Infinity));
          const ex = x - Math.cos(ang) * edge * p;
          const ey = y - Math.sin(ang) * edge * p;
          const h = 26;
          return (
            <g key={i}>
              <line x1={A.x} y1={A.y} x2={p >= 1 ? ex - Math.cos(ang) * h * 0.7 : ex} y2={p >= 1 ? ey - Math.sin(ang) * h * 0.7 : ey} stroke={CRED} strokeWidth={5} />
              {p >= 1 ? (
                <polygon points={`${ex},${ey} ${ex - h * Math.cos(ang - 0.4)},${ey - h * Math.sin(ang - 0.4)} ${ex - h * Math.cos(ang + 0.4)},${ey - h * Math.sin(ang + 0.4)}`} fill={CRED} />
              ) : null}
            </g>
          );
        })}
      </svg>
      {PROBLEMS.map((p, i) => {
        const t = prog(frame, p.at, p.at + 0.3, Easing.out(Easing.back(2)));
        if (t <= 0) return null;
        const hit = decay(frame, p.at, 6);
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: p.x,
              top: p.y,
              transform: `translate(-50%, -50%) scale(${t})`,
              padding: '10px 26px',
              border: `4px solid ${i === 0 ? WHITE : CRED}`,
              background: hit > 0.1 ? `rgba(255,59,78,${hit})` : BLACK,
              color: WHITE,
              fontFamily: SERIF,
              fontSize: 52,
              whiteSpace: 'nowrap',
            }}
          >
            {p.name}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

const PROPERTIES = [
  '何も受理しないか？',
  '受理する言語は正規か？',
  '受理する言語は有限か？',
  '受理する言語は文脈自由か？',
  '「hello」を受理するか？',
  '全ての文字列を受理するか？',
  '空文字列を受理するか？',
  '偶数長の文字列だけを受理するか？',
];

const Rice: React.FC<{frame: number}> = ({frame}) => (
  <AbsoluteFill>
    {PROPERTIES.map((p, i) => {
      // one per beat, then twice as fast; each lands on its beat with the stamp
      const at = i < 4 ? 247 + i : 251 + (i - 4) * 0.5;
      if (frame < b(at)) return null;
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 500 + col * 920;
      const y = 240 + row * 140;
      const hit = decay(frame, at, 5);
      return (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: x,
            top: y,
            transform: `translate(-50%, -50%) scale(${1 + hit * 0.06})`,
            width: 860,
            boxSizing: 'border-box',
            padding: '20px 24px',
            border: `3px solid ${CRED}`,
            textAlign: 'left',
            fontFamily: LABEL,
            fontSize: 34,
            color: WHITE,
          }}
        >
          {p}
          <div
            style={{
              position: 'absolute',
              right: 14,
              top: '50%',
              transform: `translateY(-50%) rotate(-6deg) scale(${1 + hit * 0.5})`,
              padding: '2px 14px',
              border: `5px solid ${CRED}`,
              color: CRED,
              background: 'rgba(5,5,7,0.85)',
              fontWeight: 700,
              fontSize: 24,
              letterSpacing: '0.1em',
            }}
          >
            UNDECIDABLE
          </div>
        </div>
      );
    })}
  </AbsoluteFill>
);

// ---------- scene ----------

export const Computability: React.FC<{frame: number}> = ({frame}) => {
  const jf = useShakeFrame(frame);
  const beat = frameToBeat(frame);
  // RGB split around the big hit.
  const rgb = Math.max(decay(frame, 222, 10) * 18, decay(frame, 226, 8) * 24, decayAny(frame, [247, 248, 249, 250, 251, 251.5, 252, 252.5], 4) * 6);
  const shake = decay(frame, 222, 8) * 30 + decay(frame, 226, 8) * 20;
  const sx = (hash(jf) - 0.5) * shake;
  const sy = (hash(jf + 7) - 0.5) * shake;
  return (
    <AbsoluteFill style={{backgroundColor: BLACK}}>
      <svg width={0} height={0} style={{position: 'absolute'}}>
        <filter id="rgbsplit" x="-5%" y="-5%" width="110%" height="110%">
          <feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
          <feOffset in="r" dx={rgb} result="r2" />
          <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0" result="gb" />
          <feOffset in="gb" dx={-rgb} result="gb2" />
          <feBlend in="r2" in2="gb2" mode="screen" />
        </filter>
      </svg>
      <AbsoluteFill
        style={{
          transform: `translate(${sx}px, ${sy}px)`,
          filter: rgb > 0.5 ? 'url(#rgbsplit)' : undefined,
        }}
      >
        {beat >= 158 && beat < 171 ? <TmRun frame={frame} /> : null}
        {beat >= 169.5 && beat < 191 ? <Utm frame={frame} /> : null}
        {beat >= 190 && beat < 198 ? <ChurchTuring frame={frame} /> : null}
        {beat >= 198 && beat < 206 ? <Countable frame={frame} /> : null}
        {beat >= 206 && beat < 214 ? <Quine frame={frame} /> : null}
        {beat >= 214 && beat < 231 ? <DiagonalTable frame={frame} /> : null}
        {beat >= 230 && beat < 246 ? <Reductions frame={frame} /> : null}
        {beat >= 246 ? <Rice frame={frame} /> : null}

        <Panel
          frame={frame}
          theme="dark"
          until={170}
          rows={[
            {
              k: 'OBJECT',
              v: (
                <>
                  チューリングマシン <Dim theme="dark">／ Turing Machine</Dim>
                </>
              ),
              at: 160,
            },
            {
              k: 'MEMORY',
              v: (
                <>
                  無限のテープ <Dim theme="dark">（読み書き自由、左右に動ける）</Dim>
                </>
              ),
              at: 160.5,
            },
            {
              k: 'QUESTION',
              v: (
                <>
                  w は 0<sup style={{fontSize: '0.6em'}}>n</sup>1<sup style={{fontSize: '0.6em'}}>n</sup>2<sup style={{fontSize: '0.6em'}}>n</sup> の形か？{' '}
                  <Dim theme="dark">（PDA には無理だった）</Dim>
                </>
              ),
              at: 161,
            },
            {
              k: 'METHOD',
              v: (
                <>
                  0・1・2を1個ずつ組で消す <Dim theme="dark">（x, y, z = 消した印）</Dim>
                </>
              ),
              at: 161.5,
            },
          ]}
        />
        {RUN_RESULTS[0] ? (
          <Stamp
            frame={frame}
            at={frameToBeat(RUN_RESULTS[0].haltFrame)}
            until={170}
            text="ACCEPT"
            sub="テープがあれば、数えられる"
            color={AC_GREEN_DARK}
            bg="rgba(5,5,7,0.9)"
            x={1450}
            y={380}
            size={60}
          />
        ) : null}
        <Panel
          frame={frame}
          theme="dark"
          until={190}
          rows={[
            {
              k: 'OBJECT',
              v: (
                <>
                  U <Dim theme="dark">／ 万能チューリングマシン</Dim>
                </>
              ),
              at: 170.5,
            },
            {
              k: 'INPUT',
              v: (
                <>
                  ⟨M, w⟩ <Dim theme="dark">＝ 機械の設計図 ＋ 入力</Dim>
                </>
              ),
              at: 171,
            },
            {
              k: 'ABILITY',
              v: (
                <>
                  どんな機械でも模倣できる <Dim theme="dark">＝ コンピュータ</Dim>
                </>
              ),
              at: 172,
            },
          ]}
        />
        <Caption frame={frame} at={174} until={180} x={960} y={980} color={WHITE} size={40}>
          テープの中に、機械がいる
        </Caption>
        <Caption frame={frame} at={180} until={186} x={960} y={980} color={WHITE} size={40}>
          その機械のテープの中にも
        </Caption>
        <Caption frame={frame} at={186} until={190} x={960} y={980} color={WHITE} size={40}>
          どこまでも
        </Caption>
        <ClassLabel frame={frame} at={162} until={190} name="Turing Machine" cls="TURING-RECOGNIZABLE" color={WHITE} />
        <Caption frame={frame} at={194.5} until={198} x={960} y={900} color={WHITE} size={44} weight={700}>
          計算できること ＝ チューリングマシンで計算できること
        </Caption>
        <Caption frame={frame} at={195} until={198} x={960} y={970} color="#7f8aa3" size={30}>
          チャーチ＝チューリングのテーゼ
        </Caption>
        <Caption frame={frame} at={198.5} until={201} x={960} y={860} color={WHITE} size={42} weight={700}>
          機械（プログラム）は、1, 2, 3, … と番号を振れる
        </Caption>
        <Caption frame={frame} at={201} until={203} x={960} y={860} color={WHITE} size={42} weight={700}>
          でも問題（言語）は、番号を振りきれないほど多い
        </Caption>
        <Caption frame={frame} at={203} until={206} x={960} y={860} color={CRED} size={50} weight={700}>
          → 計算できない問題のほうが、圧倒的に多い
        </Caption>
        <Caption frame={frame} at={207.5} until={210} x={960} y={900} color={WHITE} size={38}>
          実行すると、自分自身を出力するプログラム（クワイン）
        </Caption>
        <Caption frame={frame} at={210} until={212} x={960} y={900} color={WHITE} size={38}>
          プログラムは、自分自身について計算できる（再帰定理）
        </Caption>
        <Caption frame={frame} at={212} until={214} x={960} y={900} color={CRED} size={42} weight={700}>
          では、自分が止まるかどうかを問うと――
        </Caption>
        <ClassLabel frame={frame} at={207.5} until={214} name="QUINE" cls="SELF-REFERENCE" color={WHITE} accent={CRED} />
        <Panel
          frame={frame}
          theme="dark"
          until={222}
          rows={[
            {k: 'QUESTION', v: <>プログラムは、自分自身を知ることができるか？</>, at: 206},
            {k: 'HALT?', v: <>このプログラムは、いつか止まるか？</>, at: 214},
            {
              k: 'TABLE',
              v: (
                <>
                  機械 M<Sub>i</Sub> に ⟨M<Sub>j</Sub>⟩ を入れたら？ <Dim theme="dark">✓受理 ✗拒否 ∞止まらない</Dim>
                </>
              ),
              at: 214,
            },
          ]}
        />
        <Caption frame={frame} at={223.5} until={226} x={1300} y={1010} color={WHITE} size={34}>
          D：対角線と逆の答えを出す機械
        </Caption>
        <ClassLabel frame={frame} at={222} until={226} big x={340} y={520} name="対角線論法" cls="DIAGONALIZATION" color={WHITE} accent={CRED} />
        <ClassLabel
          frame={frame}
          at={226}
          until={230}
          big
          name={
            <>
              HALT<Sub>TM</Sub>
            </>
          }
          cls="UNDECIDABLE"
          color={WHITE}
          accent={CRED}
        />
        <Caption frame={frame} at={226.5} until={230} x={960} y={760} color={WHITE} size={40}>
          プログラムが「止まるか？」を判定するプログラムは作れない
        </Caption>
        <Caption frame={frame} at={236.5} until={246} x={960} y={930} color={WHITE} size={36}>
          帰着の連鎖：ドミノ倒しで解けないことを証明
        </Caption>
        <ClassLabel frame={frame} at={246} until={262} name="ライスの定理" cls="UNDECIDABLE" color={WHITE} accent={CRED} />
        <Caption frame={frame} at={254} until={262} x={700} y={880} color={WHITE} size={42} weight={700}>
          受理する言語についての自明でない性質は全て決定不能
        </Caption>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// The question over the hit (PV beats): it comes half a beat early, while the tapes go dark, jolts on the hit, then
// lingers, and fades out while the tape rises (PV 223.5), gone before the panel of the next scene arrives (PV 224).
export const AreYouReady: React.FC<{frame: number}> = ({frame}) => {
  const IN = 221.5;
  const HIT = 222;
  const OUT = [223.5, 224];
  if (frame < b(IN) || frame >= b(OUT[1])) return null;
  const TEXT = 'Are You Ready?';
  const mid = (TEXT.length - 1) / 2;
  // the letters rush in from both sides and land together on the hit
  const t = prog(frame, IN, HIT, Easing.in(Easing.cubic));
  // on the hit the word slams down from big to its size (bang), with a slight undershoot
  const slam = frame < b(HIT) ? 1.3 : interpolate(frame - b(HIT), [0, 3, 7], [1.3, 0.96, 1], {...clamp, easing: Easing.out(Easing.quad)});
  const flash = decay(frame, HIT, 6);
  const o = 1 - prog(frame, OUT[0], OUT[1], Easing.inOut(Easing.quad));
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: 410,
        transform: `translateY(-50%) scale(${slam})`,
        textAlign: 'center',
        whiteSpace: 'pre',
        // the serif of the labels (the names in the bottom-right corner)
        fontFamily: `"${SERIF}", "${TITLE}"`,
        fontWeight: 600,
        fontSize: 140,
        letterSpacing: '0.06em',
        color: WHITE,
        opacity: o,
        // readable over the darkening tapes before the hit
        textShadow: `0 0 24px ${BLACK}, 0 0 48px ${BLACK}, 0 0 8px ${BLACK}${flash > 0.02 ? `, 0 0 ${30 * flash}px rgba(255,255,255,${0.8 * flash})` : ''}`,
      }}
    >
      {TEXT.split('').map((c, k) => {
        const side = k < mid ? -1 : 1;
        const far = 900 + Math.abs(k - mid) * 140;
        return (
          <span
            key={k}
            style={{
              display: 'inline-block',
              transform: `translateX(${side * far * (1 - t)}px)`,
              opacity: Math.min(1, t * 3),
              filter: t < 1 ? `blur(${(1 - t) * 6}px)` : undefined,
            }}
          >
            {c}
          </span>
        );
      })}
    </div>
  );
};

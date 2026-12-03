import React from 'react';
import {AbsoluteFill, Easing, interpolate, interpolateColors} from 'remotion';
import {AC_GREEN, ClassLabel, Caption, Stamp} from '../components/Labels';
import {Dim, Panel, Sup} from '../components/Panel';
import {Pt, b, clamp, cubicAt, decay, decayAny, hash, lerp, prog, quadAt} from '../lib/anim';
import {BEAT_FRAMES, HEIGHT, WIDTH, frameToBeat, range} from '../lib/beats';
import {LABEL, MONO, SERIF} from '../lib/fonts';
import {INK, PAPER, RED} from '../lib/palette';
import {useShakeFrame} from '../lib/shutter';

// Automata world (beats 62–158, 0:24–1:00): white paper, black line art.
//  62–82   DFA: is a binary number divisible by 3? four inputs, accept / reject.
//  82–94   NFA: the token splits at every fork and tries all paths at once.
//  94–124  PDA: a stack decides 0^n 1^n (the question from the intro).
//  122–150 CFG: a parse tree grows while the camera follows it down.
//  148–158 pumping lemma: a DFA loops faster and faster, then breaks (on 158).


const R = 78;

// Horizontal slide-in / slide-out with blur for sub-scene hand-offs.
export const slide = (frame: number, inBeat: number | null, outBeat: number | null) => {
  let x = 0;
  if (inBeat !== null)
    x += interpolate(frame, [b(inBeat), b(inBeat + 1)], [WIDTH, 0], {
      ...clamp,
      easing: Easing.out(Easing.cubic),
    });
  if (outBeat !== null)
    x += interpolate(frame, [b(outBeat), b(outBeat + 1)], [0, -WIDTH], {
      ...clamp,
      easing: Easing.in(Easing.cubic),
    });
  return x;
};

// ---------- shared drawing ----------

export type EdgeGeom = {pts: Pt[]; label: Pt};

export const pairEdge = (a: Pt, c: Pt, bend: number, rFrom: number, rTo: number): EdgeGeom => {
  const dx = c.x - a.x;
  const dy = c.y - a.y;
  const len = Math.hypot(dx, dy);
  const perp = {x: dy / len, y: -dx / len};
  const ctrl = {x: (a.x + c.x) / 2 + perp.x * bend, y: (a.y + c.y) / 2 + perp.y * bend};
  const pts: Pt[] = [];
  for (let i = 0; i <= 40; i++) {
    const p = quadAt(a, ctrl, c, i / 40);
    if (Math.hypot(p.x - a.x, p.y - a.y) < rFrom) continue;
    if (Math.hypot(p.x - c.x, p.y - c.y) < rTo) continue;
    pts.push(p);
  }
  const mid = quadAt(a, ctrl, c, 0.5);
  return {pts, label: {x: mid.x + perp.x * 30, y: mid.y + perp.y * 30}};
};

// Distance from the far end of a self-loop to its label's centre.
const LOOP_LABEL_GAP = 44;

export const loopEdge = (s: Pt, r: number, up = true): EdgeGeom => {
  const k = up ? -1 : 1;
  const p0 = {x: s.x - 34, y: s.y + k * (r - 8)};
  const p1 = {x: s.x + 34, y: s.y + k * (r - 8)};
  const c1 = {x: s.x - 150, y: s.y + k * 290};
  const c2 = {x: s.x + 150, y: s.y + k * 290};
  const pts: Pt[] = [];
  for (let i = 0; i <= 40; i++) pts.push(cubicAt(p0, c1, c2, p1, i / 40));
  // the label clears the far end of the loop by the same gap everywhere
  const reach = Math.max(...pts.map((q) => Math.abs(q.y - s.y)));
  return {pts, label: {x: s.x, y: s.y + k * (reach + LOOP_LABEL_GAP)}};
};

const pathD = (pts: Pt[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

// The point at fraction t of the polyline's length (by length, so a token moves at an even speed).
export const pointOn = (pts: Pt[], t: number): Pt => {
  const lens = pts.slice(1).map((q, i) => Math.hypot(q.x - pts[i].x, q.y - pts[i].y));
  let left = Math.min(1, Math.max(0, t)) * lens.reduce((a, l) => a + l, 0);
  for (let i = 0; i < lens.length; i++) {
    if (left <= lens[i] || i === lens.length - 1) {
      const u = lens[i] ? Math.min(1, left / lens[i]) : 0;
      return {x: lerp(pts[i].x, pts[i + 1].x, u), y: lerp(pts[i].y, pts[i + 1].y, u)};
    }
    left -= lens[i];
  }
  return pts[0];
};

// A token's way from one state to the next: from the centre, along the arrow, to the centre. Moves run back to back
// over the whole spacing (no stop on the states), as smooth as the pumping lemma's lap.
const throughStates = (from: Pt, pts: Pt[], to: Pt) => [from, ...pts, to];

export const Arrow: React.FC<{geom: EdgeGeom; p: number; label?: string; color?: string; width?: number}> = ({
  geom,
  p,
  label,
  color = INK,
  width = 4,
}) => {
  if (p <= 0) return null;
  const n = geom.pts.length;
  const end = geom.pts[n - 1];
  const prev = geom.pts[n - 3];
  const ang = Math.atan2(end.y - prev.y, end.x - prev.x);
  const h = 22;
  const head = [
    end,
    {x: end.x - h * Math.cos(ang - 0.4), y: end.y - h * Math.sin(ang - 0.4)},
    {x: end.x - h * Math.cos(ang + 0.4), y: end.y - h * Math.sin(ang + 0.4)},
  ];
  return (
    <g>
      <path
        d={pathD(geom.pts)}
        fill="none"
        stroke={color}
        strokeWidth={width}
        pathLength={1}
        strokeDasharray={1}
        strokeDashoffset={1 - p}
      />
      {p >= 0.98 ? <polygon points={head.map((q) => `${q.x},${q.y}`).join(' ')} fill={color} /> : null}
      {label && p > 0.6 ? (
        <text
          x={geom.label.x}
          y={geom.label.y + 14}
          textAnchor="middle"
          fontFamily={MONO}
          fontSize={40}
          fill={color}
          opacity={(p - 0.6) / 0.4}
        >
          {label}
        </text>
      ) : null}
    </g>
  );
};

export const StateCircle: React.FC<{
  at: Pt;
  p: number;
  accept?: boolean;
  active: number;
  text?: string;
  r?: number;
  color?: string;
  paper?: string;
}> = ({at, p, accept, active, text, r = R, color = INK, paper = PAPER}) => {
  if (p <= 0) return null;
  return (
    <g transform={`translate(${at.x}, ${at.y}) scale(${1 + active * 0.08})`}>
      <circle r={r} fill={active > 0.05 ? color : paper} fillOpacity={Math.min(1, active * 1.4)} />
      <circle
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={5}
        pathLength={1}
        strokeDasharray={1}
        strokeDashoffset={1 - p}
        transform="rotate(-90)"
      />
      {accept ? (
        <circle
          r={r - 14}
          fill="none"
          stroke={active > 0.5 ? paper : color}
          strokeWidth={4}
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={1 - p}
          transform="rotate(-90)"
        />
      ) : null}
      {text ? (
        <text
          y={20}
          textAnchor="middle"
          fontFamily={SERIF}
          fontSize={60}
          fill={active > 0.5 ? paper : color}
          opacity={p}
        >
          {text}
        </text>
      ) : null}
    </g>
  );
};

export const Token: React.FC<{at: Pt; color?: string; scale?: number}> = ({at, color = RED, scale = 1}) => (
  <g transform={scale === 1 ? undefined : `translate(${at.x} ${at.y}) scale(${scale}) translate(${-at.x} ${-at.y})`}>
    <circle cx={at.x} cy={at.y} r={22} fill={color} opacity={0.25} />
    <circle cx={at.x} cy={at.y} r={12} fill={color} />
  </g>
);

// Input string shown as a row of boxes.
export const InputRow: React.FC<{
  w: string;
  active: number;
  done: number;
  y: number;
  x?: number;
  cell?: number;
  color?: string;
  paper?: string;
}> = ({w, active, done, y, x = WIDTH / 2, cell = 70, color = INK, paper = PAPER}) => {
  const x0 = x - (w.length * cell) / 2;
  return (
    <g>
      {w.split('').map((c, i) => {
        const on = i === active;
        return (
          <g key={i} transform={`translate(${x0 + i * cell}, ${y})`}>
            <rect width={cell - 8} height={cell - 8} fill={on ? color : 'none'} stroke={color} strokeWidth={3} />
            <text
              x={(cell - 8) / 2}
              y={cell * 0.62}
              textAnchor="middle"
              fontFamily={MONO}
              fontSize={cell * 0.6}
              fill={on ? paper : color}
              opacity={i < done && !on ? 0.3 : 1}
            >
              {c}
            </text>
          </g>
        );
      })}
    </g>
  );
};

// ---------- DFA: divisible by 3 ----------

// a little below the middle, so the self-loop labels stay clear of the panel
const DFA_Y = 600;
const DS: Pt[] = [
  {x: 560, y: DFA_Y},
  {x: 960, y: DFA_Y},
  {x: 1360, y: DFA_Y},
];
const dfaDelta = (r: number, c: number) => (2 * r + c) % 3;

// a self-loop with its label clear of the arc's apex

const DFA_EDGES = [
  {from: 0, to: 0, sym: '0', geom: loopEdge(DS[0], R)},
  {from: 0, to: 1, sym: '1', geom: pairEdge(DS[0], DS[1], 110, R + 4, R + 6)},
  {from: 1, to: 0, sym: '1', geom: pairEdge(DS[1], DS[0], 110, R + 4, R + 6)},
  {from: 1, to: 2, sym: '0', geom: pairEdge(DS[1], DS[2], 110, R + 4, R + 6)},
  {from: 2, to: 1, sym: '0', geom: pairEdge(DS[2], DS[1], 110, R + 4, R + 6)},
  {from: 2, to: 2, sym: '1', geom: loopEdge(DS[2], R)},
];
const edgeFor = (from: number, sym: string) => DFA_EDGES.find((e) => e.from === from && e.sym === sym)!;

const DFA_RUNS = ['110', '1001', '111', '10010'].map((w, i) => ({
  w,
  start: 66 + i * 4,
  spacing: 0.5,
}));

// The token enters along the start arrow: it appears at the root, holds there a moment, then runs to the first
// state. Shared by every automaton, so each run visibly starts from the start arrow.
export const enterToken = (frame: number, from: number, to: number, pts: Pt[], hold = 0.3) => (
  <Token at={pointOn(pts, prog(frame, from + hold, to, Easing.inOut(Easing.cubic)))} scale={prog(frame, from, from + hold, Easing.out(Easing.back(2)))} />
);
const ENTRY = 1;
const entering = <T extends {start: number}>(runs: T[], frame: number) =>
  runs.find((r) => frame >= b(r.start - ENTRY) && frame < b(r.start));

const runAt = <T extends {start: number}>(runs: T[], frame: number) => {
  let r: T | null = null;
  for (const x of runs) if (frame >= b(x.start)) r = x;
  return r;
};

// the input on the left, the verdict on its right
const DFA_ROW_X = 760;

const DfaPart: React.FC<{frame: number}> = ({frame}) => {
  const run = runAt(DFA_RUNS, frame);
  let state = 0;
  let token: Pt | null = null;
  let entryToken: React.ReactNode = null;
  let tokenO = 1;
  let activeIdx = -1;
  let done = 0;
  let verdictAt = 0;
  let value = 0;
  if (run) {
    const move = BEAT_FRAMES * run.spacing;
    const path = [0];
    for (const c of run.w) path.push(dfaDelta(path[path.length - 1], Number(c)));
    value = parseInt(run.w, 2);
    verdictAt = run.start + run.w.length * run.spacing + 0.25;
    for (let i = 0; i < run.w.length; i++) {
      const t0 = b(run.start + i * run.spacing);
      if (frame >= t0) {
        activeIdx = i;
        done = i + 1;
        const u = (frame - t0) / move;
        const e = edgeFor(path[i], run.w[i]);
        // the last move eases into the final state, where the token fades
        const last = i === run.w.length - 1;
        if (last && u >= 1) tokenO = Math.max(0, 1 - (u - 1) / 0.4);
        if (u < 1 || (last && u < 1.4)) token = pointOn(throughStates(DS[path[i]], e.geom.pts, DS[path[i + 1]]), last ? Easing.out(Easing.sin)(Math.min(1, u)) : u);
        state = u < 0.85 ? -1 : path[i + 1];
      }
    }
    if (frame >= b(verdictAt)) activeIdx = -1;
  }
  const enter = entering(DFA_RUNS, frame);
  if (enter) {
    entryToken = enterToken(frame, enter.start - ENTRY, enter.start - 0.1, [{x: 300, y: DFA_Y}, DS[0]]);
    state = -1;
  }
  const lastSymbolFrame = run ? b(run.start + (done - 1) * run.spacing) + BEAT_FRAMES * run.spacing * 0.85 : 0;
  return (
    <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute'}}>
      <g>
        <Arrow
          geom={{pts: [{x: 300, y: DFA_Y}, {x: 400, y: DFA_Y}, {x: DS[0].x - R - 4, y: DFA_Y}], label: {x: 0, y: 0}}}
          p={prog(frame, 63.5, 64.2)}
        />
        {DFA_EDGES.map((e, i) => (
          <Arrow key={i} geom={e.geom} p={prog(frame, 63 + i * 0.2, 63.8 + i * 0.2)} label={e.sym} />
        ))}
        {DS.map((s, i) => {
          const arrived = state === i ? Math.max(0.6, 1 - (frame - lastSymbolFrame) / 10) : 0;
          return (
            <StateCircle
              key={i}
              at={s}
              p={prog(frame, 62 + i * 0.4, 62.8 + i * 0.4)}
              accept={i === 0}
              active={arrived}
              text={String(i)}
            />
          );
        })}
        {DS.map((s, i) => (
          <text
            key={`c${i}`}
            x={s.x}
            y={s.y + R + 56}
            textAnchor="middle"
            fontFamily={LABEL}
            fontSize={30}
            fill={INK}
            opacity={prog(frame, 64, 65)}
          >
            余り{i}
          </text>
        ))}
        {entryToken}
        {token ? (
          <g opacity={tokenO}>
            <Token at={token} />
          </g>
        ) : null}
        {run ? (
          <>
            <InputRow w={run.w} active={activeIdx} done={done} y={850} x={DFA_ROW_X} />
            <text
              x={DFA_ROW_X + (run.w.length * 70) / 2 + 30}
              y={900}
              fontFamily={MONO}
              fontSize={44}
              fill={INK}
            >
              = {value}
            </text>
          </>
        ) : null}
      </g>
    </svg>
  );
};

const DfaOverlay: React.FC<{frame: number}> = ({frame}) => {
  const run = runAt(DFA_RUNS, frame);
  if (!run) return null;
  const verdictAt = run.start + run.w.length * run.spacing + 0.25;
  const accept = parseInt(run.w, 2) % 3 === 0;
  return (
    <Stamp
      frame={frame}
      at={verdictAt}
      until={run.start + 4}
      text={accept ? 'ACCEPT' : 'REJECT'}
      sub={accept ? '3の倍数' : '3の倍数ではない'}
      color={accept ? AC_GREEN : RED}
      bg={PAPER}
      x={1440}
      y={847}
      size={62}
    />
  );
};

// ---------- NFA: is the third symbol from the end a 1? ----------

const NFA_Y = 560;
const NS: Pt[] = [
  {x: 420, y: NFA_Y},
  {x: 820, y: NFA_Y},
  {x: 1220, y: NFA_Y},
  {x: 1620, y: NFA_Y},
];
const NFA_ROW_X = 700;
const NFA_EDGES = [
  {from: 0, to: 0, syms: '01', geom: loopEdge(NS[0], R)},
  {from: 0, to: 1, syms: '1', geom: pairEdge(NS[0], NS[1], 0, R + 4, R + 6)},
  {from: 1, to: 2, syms: '01', geom: pairEdge(NS[1], NS[2], 0, R + 4, R + 6)},
  {from: 2, to: 3, syms: '01', geom: pairEdge(NS[2], NS[3], 0, R + 4, R + 6)},
];
const NFA_RUNS = [
  {w: '01101', start: 84, spacing: 0.5},
  {w: '110011', start: 88, spacing: 0.5},
];
const nfaSets = (w: string) => {
  const sets: number[][] = [[0]];
  for (const c of w) {
    const prev = sets[sets.length - 1];
    const next = new Set<number>();
    prev.forEach((q) => NFA_EDGES.filter((e) => e.from === q && e.syms.includes(c)).forEach((e) => next.add(e.to)));
    sets.push([...next].sort());
  }
  return sets;
};
const nfaVerdictAt = (r: {w: string; start: number; spacing: number}) => r.start + r.w.length * r.spacing + 0.25;

const NfaPart: React.FC<{frame: number}> = ({frame}) => {
  const run = runAt(NFA_RUNS, frame);
  const tokens: React.ReactNode[] = [];
  let active: number[] = [0];
  let moving = -1;
  let travelling = 0;
  let idx = -1;
  if (run) {
    const sets = nfaSets(run.w);
    const move = BEAT_FRAMES * run.spacing;
    for (let i = 0; i < run.w.length; i++) if (frame >= b(run.start + i * run.spacing)) idx = i;
    if (idx < 0) active = [0];
    else {
      const u = (frame - b(run.start + idx * run.spacing)) / move;
      const c = run.w[idx];
      const last = idx === run.w.length - 1;
      if (u < 1) {
        const e = last ? Easing.out(Easing.sin)(u) : u;
        sets[idx].forEach((q, k) => {
          const outs = NFA_EDGES.filter((x) => x.from === q && x.syms.includes(c));
          if (outs.length === 0) {
            // no way forward: this copy dies
            tokens.push(
              <g key={`d${k}`} opacity={1 - u}>
                <Token at={NS[q]} color={INK} />
                <text x={NS[q].x} y={NS[q].y - R - 20} textAnchor="middle" fontFamily={MONO} fontSize={44} fill={RED}>
                  ×
                </text>
              </g>,
            );
          }
          outs.forEach((x, j) => {
            travelling++;
            tokens.push(<Token key={`${k}-${j}`} at={pointOn(throughStates(NS[q], x.geom.pts, NS[x.to]), e)} />);
          });
          if (outs.length > 1 && u < 0.5)
            tokens.push(<circle key={`s${k}`} cx={NS[q].x} cy={NS[q].y} r={R + u * 120} fill="none" stroke={RED} strokeWidth={4} opacity={1 - u * 2} />);
        });
        moving = travelling;
        active = [];
      } else active = sets[idx + 1];
    }
  }
  const enter = entering(NFA_RUNS, frame);
  if (enter) {
    tokens.push(<g key="enter">{enterToken(frame, enter.start - ENTRY, enter.start - 0.1, [{x: 180, y: NFA_Y}, NS[0]])}</g>);
    active = [];
  } else if (!run) active = [];
  // the token entering for the next input is the one copy on screen
  const copies = enter ? 1 : moving >= 0 ? moving : active.length;
  return (
    <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute'}}>
      <Arrow geom={{pts: [{x: 180, y: NFA_Y}, {x: 260, y: NFA_Y}, {x: NS[0].x - R - 4, y: NFA_Y}], label: {x: 0, y: 0}}} p={prog(frame, 82.5, 83)} />
      {NFA_EDGES.map((e, i) => (
        <Arrow key={i} geom={e.geom} p={prog(frame, 82.3 + i * 0.2, 83 + i * 0.2)} label={e.syms.split('').join(',')} />
      ))}
      {NS.map((s, i) => (
        <StateCircle key={i} at={s} p={prog(frame, 82 + i * 0.25, 82.6 + i * 0.25)} accept={i === 3} active={active.includes(i) ? 0.8 : 0} />
      ))}
      {tokens}
      {run ? (
        <>
          <InputRow w={run.w} active={frame >= b(nfaVerdictAt(run)) ? -1 : idx} done={idx + 1} y={800} x={NFA_ROW_X} />
          <text x={NFA_ROW_X + (run.w.length * 70) / 2 + 30} y={850} fontFamily={LABEL} fontSize={36} fill={INK}>
            複製 {copies} 個
          </text>
        </>
      ) : null}
    </svg>
  );
};

const NfaOverlay: React.FC<{frame: number}> = ({frame}) => {
  const run = runAt(NFA_RUNS, frame);
  if (!run) return null;
  const sets = nfaSets(run.w);
  const accept = sets[sets.length - 1].includes(3);
  const next = NFA_RUNS[NFA_RUNS.indexOf(run) + 1];
  return (
    <Stamp
      frame={frame}
      at={nfaVerdictAt(run)}
      until={next ? next.start : 94}
      text={accept ? 'ACCEPT' : 'REJECT'}
      sub={accept ? 'どれか1つが受理状態に着いた' : '受理状態に着いた複製がない'}
      color={accept ? AC_GREEN : RED}
      bg={PAPER}
      x={1470}
      y={797}
      size={62}
    />
  );
};

// ---------- PDA: 0^n 1^n with a stack ----------

type PdaRun = {w: string; start: number; spacing: number};
// The 4:00 version shows the PDA for scene beats 104–110: one whole run, from the first symbol to ACCEPT.
const PDA_RUNS: PdaRun[] = [{w: '000111', start: 105, spacing: 0.5}];

const simulatePda = (w: string) => {
  const steps: {action: 'push' | 'pop' | 'fail'; depth: number}[] = [];
  let d = 0;
  for (const c of w) {
    if (c === '0') steps.push({action: 'push', depth: ++d});
    else if (d === 0) {
      steps.push({action: 'fail', depth: 0});
      break;
    } else steps.push({action: 'pop', depth: --d});
  }
  const failed = steps.some((s) => s.action === 'fail');
  return {steps, accept: !failed && d === 0};
};

const pdaVerdict = (r: PdaRun) => {
  const sim = simulatePda(r.w);
  return {sim, at: r.start + sim.steps.length * r.spacing};
};

const STACK_X = 1180;
const PDA_X = 600; // the input row, left of the stack
const STACK_BASE = 820;
const BLOCK_H = 62;

const PdaPart: React.FC<{frame: number}> = ({frame}) => {
  const run = runAt(PDA_RUNS, frame) ?? PDA_RUNS[0];
  const {sim} = pdaVerdict(run);
  let i = -1;
  sim.steps.forEach((_, k) => {
    if (frame >= b(run.start + k * run.spacing)) i = k;
  });
  const depth = i >= 0 ? sim.steps[i].depth : 0;
  const since = i >= 0 ? frame - b(run.start + i * run.spacing) : 999;
  const anim = Math.min(1, since / (BEAT_FRAMES * 0.3));
  const action = i >= 0 ? sim.steps[i].action : null;
  const blocks: React.ReactNode[] = [];
  for (let k = 0; k < depth; k++) {
    const top = k === depth - 1 && action === 'push';
    const y = STACK_BASE - (k + 1) * BLOCK_H + (top ? -(1 - Easing.out(Easing.back(1.5))(anim)) * 260 : 0);
    blocks.push(
      <g key={k} transform={`translate(${STACK_X - 110}, ${y})`}>
        <rect width={220} height={BLOCK_H - 8} fill={INK} />
        <text x={110} y={42} textAnchor="middle" fontFamily={MONO} fontSize={36} fill={PAPER}>
          0
        </text>
      </g>,
    );
  }
  if (action === 'pop' && anim < 1) {
    const y = STACK_BASE - (depth + 1) * BLOCK_H - anim * 300;
    blocks.push(
      <g key="pop" transform={`translate(${STACK_X - 110 + anim * 160}, ${y}) rotate(${anim * 25})`} opacity={1 - anim}>
        <rect width={220} height={BLOCK_H - 8} fill={INK} />
      </g>,
    );
  }
  const actionText = action === 'push' ? 'PUSH' : action === 'pop' ? 'POP' : action === 'fail' ? 'EMPTY!' : '';
  const flash = action ? Math.exp(-since / 5) : 0;
  return (
    <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute'}}>
      {/* stack walls */}
      <path
        d={`M${STACK_X - 130},${STACK_BASE - 470} L${STACK_X - 130},${STACK_BASE} L${STACK_X + 130},${STACK_BASE} L${STACK_X + 130},${STACK_BASE - 470}`}
        fill="none"
        stroke={INK}
        strokeWidth={6}
        pathLength={1}
        strokeDasharray={1}
        strokeDashoffset={1 - prog(frame, 95, 96.5)}
      />
      {blocks}
      <text
        x={STACK_X}
        y={STACK_BASE - depth * BLOCK_H - 40}
        textAnchor="middle"
        fontFamily={MONO}
        fontWeight={700}
        fontSize={44}
        fill={action === 'fail' ? RED : INK}
        opacity={0.35 + flash * 0.65}
      >
        {actionText}
      </text>
      <text x={STACK_X} y={STACK_BASE - 490} textAnchor="middle" fontFamily={LABEL} fontSize={30} fill={INK}>
        スタック
      </text>
      <InputRow w={run.w} active={i} done={i + 1} y={560} x={PDA_X} cell={74} />
      {i >= 0 ? (
        <polygon
          points={`${PDA_X - (run.w.length * 74) / 2 + i * 74 + 33 - 20},520 ${PDA_X - (run.w.length * 74) / 2 + i * 74 + 33 + 20},520 ${PDA_X - (run.w.length * 74) / 2 + i * 74 + 33},548`}
          fill={RED}
        />
      ) : null}
      <text x={PDA_X} y={740} textAnchor="middle" fontFamily={LABEL} fontSize={34} fill={INK} opacity={prog(frame, 96, 97)}>
        0 を読んだら積む ／ 1 を読んだら1個取る
      </text>
    </svg>
  );
};

const PdaOverlay: React.FC<{frame: number}> = ({frame}) => {
  const run = runAt(PDA_RUNS, frame);
  if (!run) return null;
  const {sim, at} = pdaVerdict(run);
  const next = PDA_RUNS[PDA_RUNS.indexOf(run) + 1];
  return (
    <Stamp
      frame={frame}
      at={at}
      until={next ? next.start : 122}
      text={sim.accept ? 'ACCEPT' : 'REJECT'}
      sub={sim.accept ? '0 と 1 が同じ数' : '数が合わない'}
      color={sim.accept ? AC_GREEN : RED}
      bg={PAPER}
      x={PDA_X}
      y={380}
      size={52}
    />
  );
};

// ---------- CFG: parse tree ----------

type TNode = {s: string; c?: TNode[]};
const leaf = (s: string): TNode => ({s});
const chain = (labels: string[], end: TNode): TNode =>
  labels.reduceRight<TNode>((acc, l) => ({s: l, c: [acc]}), end);

const TREE: TNode = {
  s: 'E',
  c: [
    chain(['E', 'T', 'F'], leaf('a')),
    leaf('+'),
    {
      s: 'T',
      c: [
        chain(['T', 'F'], leaf('a')),
        leaf('×'),
        {
          s: 'F',
          c: [
            leaf('('),
            {s: 'E', c: [chain(['E', 'T', 'F'], leaf('a')), leaf('+'), chain(['T', 'F'], leaf('a'))]},
            leaf(')'),
          ],
        },
      ],
    },
  ],
};

type Placed = {s: string; x: number; y: number; depth: number; parent: Placed | null; leaf: boolean};

const placeTree = () => {
  const out: Placed[] = [];
  let leafX = 0;
  const DX = 140;
  const DY = 120;
  const walk = (n: TNode, depth: number, parent: Placed | null): Placed => {
    const p: Placed = {s: n.s, x: 0, y: depth * DY, depth, parent, leaf: !n.c};
    out.push(p);
    if (!n.c) {
      p.x = leafX * DX;
      leafX++;
    } else {
      const kids = n.c.map((k) => walk(k, depth + 1, p));
      p.x = kids.reduce((a, k) => a + k.x, 0) / kids.length;
    }
    return p;
  };
  walk(TREE, 0, null);
  const w = (leafX - 1) * DX;
  out.forEach((p) => (p.x -= w / 2));
  return out;
};
const PLACED = placeTree();
const TREE_DEPTH = Math.max(...PLACED.map((p) => p.depth));

const CfgPart: React.FC<{frame: number}> = ({frame}) => {
  const grow = (d: number) => prog(frame, 124 + d * 0.5, 124.5 + d * 0.5);
  // Camera: close on the root, follow the growth down, then pull back to the whole tree.
  const reveal = interpolate(frame, [b(124), b(124 + TREE_DEPTH * 0.5)], [0, TREE_DEPTH], clamp);
  const pull = prog(frame, 128.5, 130, Easing.inOut(Easing.cubic));
  const scale = lerp(1.25, 0.85, pull);
  const camY = lerp(reveal * 120, (TREE_DEPTH * 120) / 2, pull);
  const leaves = PLACED.filter((p) => p.leaf);
  const glow = decay(frame, 130, 10);
  const code = prog(frame, 138, 139);
  return (
    <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute'}}>
      <g transform={`translate(${WIDTH / 2 + lerp(240, 140, pull)}, ${HEIGHT / 2 + lerp(30, -53, pull)}) scale(${scale}) translate(0, ${-camY})`}>
        {PLACED.map((p, i) =>
          p.parent ? (
            <line
              key={`e${i}`}
              x1={p.parent.x}
              y1={p.parent.y + 26}
              x2={lerp(p.parent.x, p.x, grow(p.depth))}
              y2={lerp(p.parent.y + 26, p.y - 30, grow(p.depth))}
              stroke={INK}
              strokeWidth={3}
              opacity={grow(p.depth) > 0 ? 1 : 0}
            />
          ) : null,
        )}
        {PLACED.map((p, i) => {
          const g = grow(p.depth);
          if (g <= 0) return null;
          return (
            <g key={`n${i}`} transform={`translate(${p.x}, ${p.y}) scale(${g})`}>
              {p.leaf ? (
                <>
                  <rect x={-34} y={-34} width={68} height={68} fill={glow > 0.05 ? INK : PAPER} stroke={INK} strokeWidth={3} />
                  <text y={16} textAnchor="middle" fontFamily={MONO} fontSize={44} fill={glow > 0.05 ? PAPER : INK}>
                    {p.s}
                  </text>
                </>
              ) : (
                <>
                  <circle r={32} fill={PAPER} stroke={INK} strokeWidth={3} />
                  <text y={15} textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontSize={42} fill={INK}>
                    {p.s}
                  </text>
                </>
              )}
            </g>
          );
        })}
      </g>
      {/* the sentence the tree derives, centred in the empty space at the lower left (below the left leaves, left of
          the deep subtree, above the bottom margin); then the same shape as code */}
      <g opacity={prog(frame, 130, 131)}>
        {leaves.map((p, i) => (
          <text
            key={i}
            x={630 + (i - (leaves.length - 1) / 2) * 92}
            y={790}
            textAnchor="middle"
            fontFamily={MONO}
            fontSize={86}
            fill={INK}
          >
            {code > 0.5 ? ['x', '+', 'y', '*', '(', 'z', '+', 'w', ')'][i] : p.s}
          </text>
        ))}
      </g>
    </svg>
  );
};

// ---------- pumping lemma ----------

const RING_C = {x: 960, y: 450};
const RING_R = 220;
const RING_N = 3; // one lap reads three 0s, as the strings below grow by three
const ringPt = (k: number): Pt => {
  const a = Math.PI + (k / RING_N) * Math.PI * 2;
  return {x: RING_C.x + Math.cos(a) * RING_R, y: RING_C.y + Math.sin(a) * RING_R};
};

// Each lap of the loop ends on the grid, faster and faster: 1 beat, then halves, then quarters.
// The shot starts at 150 (the ring is drawn earlier, unseen): the token enters along the start arrow from 150.
const PUMP_ENTER = 150;
const PUMP_FROM = 150.75;
const LAPS = [151.5, 152.5, 153.5, 154.5, 155, 155.5, 156, 156.5, 156.75, 157, 157.25, 157.5, 157.75];
const lapsAt = (beat: number) => LAPS.filter((x) => beat >= x).length;
const lapAngle = (beat: number) => {
  if (beat < PUMP_FROM) return 0;
  const k = lapsAt(beat);
  if (k >= LAPS.length) return (k + (beat - LAPS[k - 1]) / 0.25) * Math.PI * 2;
  const prev = k ? LAPS[k - 1] : PUMP_FROM;
  return (k + (beat - prev) / (LAPS[k] - prev)) * Math.PI * 2;
};
// The accepts the machine should not give turn sour: green → olive → dried blood.
const sour = (k: number) => interpolateColors(k, [0, 5, LAPS.length], [AC_GREEN, '#6e7419', '#5a0d14']);
const pumped = (k: number) => 5 + (k + 1) * 3;
// the unwanted ACCEPTs that pile up on screen: one per lap, then two, then four
const SPAWNS = LAPS.flatMap((at, k) => range(0, k < 4 ? 1 : k < 8 ? 2 : 4).map((j) => ({at, k, j, id: k * 4 + j})));

const PumpPart: React.FC<{frame: number}> = ({frame}) => {
  const jf = useShakeFrame(frame);
  const beat = frameToBeat(frame);
  const theta = lapAngle(beat);
  const loops = lapsAt(beat);
  const ang = Math.PI + theta;
  const token = {x: RING_C.x + Math.cos(ang) * RING_R, y: RING_C.y + Math.sin(ang) * RING_R};
  const shake = interpolate(frame, [b(155), b(158)], [0, 14], clamp);
  const sx = (hash(jf) - 0.5) * shake;
  const sy = (hash(jf + 99) - 0.5) * shake;
  const p = prog(frame, 148, 149.5);
  const zeros = 5 + loops * 3;
  const pulse = decayAny(frame, LAPS, 5);
  const color = sour(loops);
  return (
    <AbsoluteFill>
      <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute'}}>
        <g transform={`translate(${sx}, ${sy})`}>
          <circle cx={RING_C.x} cy={RING_C.y} r={RING_R} fill="none" stroke={INK} strokeWidth={4} strokeDasharray="14 12" opacity={p} />
          {range(0, RING_N).map((k) => (
            <StateCircle key={k} at={ringPt(k)} p={prog(frame, 148 + k * 0.15, 149 + k * 0.15)} active={0} r={46} />
          ))}
          <Arrow geom={{pts: [{x: 420, y: 450}, {x: 560, y: 450}, {x: RING_C.x - RING_R - 50, y: 450}], label: {x: 0, y: 0}}} p={p} />
          {frame >= b(PUMP_FROM) ? <Token at={token} /> : frame >= b(PUMP_ENTER) ? enterToken(frame, PUMP_ENTER, PUMP_FROM, [{x: 420, y: 450}, ringPt(0)], 0.2) : null}
          <text x={RING_C.x} y={RING_C.y + 24} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={64} fill={RED}>
            {frame >= b(PUMP_FROM) ? `×${loops}` : ''}
          </text>
        </g>
      </svg>
      {/* every lap, another string that is not 0ⁿ1ⁿ gets accepted anyway */}
      {SPAWNS.filter((s) => beat >= s.at).map((s) => {
        const d = frame - b(s.at);
        const pop = interpolate(d, [0, 4], [1.6, 1], {...clamp, easing: Easing.out(Easing.back(2))});
        const size = 34 + hash(s.id * 3.7) * 34;
        return (
          <div
            key={s.id}
            style={{
              position: 'absolute',
              left: 140 + hash(s.id * 1.3) * 1640,
              top: 130 + hash(s.id * 2.9) * 700,
              transform: `translate(-50%, -50%) rotate(${(hash(s.id * 5.1) - 0.5) * 34}deg) scale(${pop})`,
              padding: `2px ${size * 0.3}px`,
              border: `${Math.max(3, size / 12)}px solid ${sour(s.k)}`,
              color: sour(s.k),
              background: PAPER,
              fontFamily: LABEL,
              fontWeight: 700,
              fontSize: size,
              letterSpacing: '0.12em',
              textAlign: 'center',
              whiteSpace: 'nowrap',
              opacity: 0.92,
            }}
          >
            ACCEPT
            <div style={{fontFamily: MONO, fontSize: size * 0.34, letterSpacing: 0}}>
              {'0'.repeat(Math.min(pumped(s.k), 26))}
              {pumped(s.k) > 26 ? '…' : ''}11111
            </div>
          </div>
        );
      })}
      {/* the machine's own verdict box swells with every lap */}
      {loops > 0 ? (
        <div
          style={{
            position: 'absolute',
            left: 1560 - loops * 14,
            top: 250,
            transform: `translate(-50%, -50%) scale(${(1 + loops * 0.09) * (1 + pulse * 0.14)})`,
            padding: '6px 22px',
            border: `6px solid ${color}`,
            background: PAPER,
            color,
            fontFamily: LABEL,
            fontWeight: 700,
            fontSize: 56,
            letterSpacing: '0.16em',
            textAlign: 'center',
            whiteSpace: 'nowrap',
            boxShadow: `0 0 ${pulse * 40}px ${color}`,
          }}
        >
          ACCEPT
          <div style={{fontSize: 20, letterSpacing: '0.05em'}}>0ⁿ1ⁿ ではないのに</div>
        </div>
      ) : null}
      {/* the word may shrink as it grows; the sentence under it stays put */}
      <div style={{position: 'absolute', left: 0, right: 0, top: 800, transform: 'translateY(-50%)', textAlign: 'center', opacity: p}}>
        <span style={{display: 'inline-block', background: PAPER, padding: '4px 20px', fontFamily: MONO, fontSize: zeros > 30 ? 30 : 46, color: INK}}>
          {'0'.repeat(Math.min(zeros, 60))}
          {zeros > 60 ? '…' : ''}
          <span style={{color: RED}}>11111</span>
        </span>
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 870, textAlign: 'center', opacity: p}}>
        <span style={{background: PAPER, padding: '4px 20px', fontFamily: LABEL, fontSize: 36, color: INK}}>
          {loops === 0 ? '0の数 5 ＝ 1の数 5：ここまでは正しい' : `0の数 ${zeros} ≠ 1の数 5 なのに、ループを回せば受理されてしまう`}
        </span>
      </div>
    </AbsoluteFill>
  );
};

// ---------- scene ----------

export const Automata: React.FC<{frame: number}> = ({frame}) => {
  const dfaX = slide(frame, null, 81.5);
  const nfaX = slide(frame, 81.5, 94);
  const pdaX = slide(frame, 94, 122);
  const cfgX = slide(frame, 122, 147);
  const pumpX = slide(frame, 147, null);
  return (
    <AbsoluteFill style={{backgroundColor: PAPER}}>
      {frame < b(82.5) ? (
        <AbsoluteFill style={{transform: `translateX(${dfaX}px)`}}>
          <DfaPart frame={frame} />
          <DfaOverlay frame={frame} />
          <Panel
            frame={frame}
            theme="light"
            until={82}
            rows={[
              {k: 'OBJECT', v: <>DFA <Dim theme="light">／ 決定性有限オートマトン</Dim></>, at: 62},
              {k: 'MEMORY', v: <>なし <Dim theme="light">（今の状態だけ）</Dim></>, at: 62.5},
              {k: 'QUESTION', v: <>2進数 w は3の倍数か？</>, at: 63},
              {k: 'METHOD', v: <>状態 ＝ 3で割った余り</>, at: 63.5},
            ]}
          />
          <ClassLabel frame={frame} at={66} until={82} top name="DFA" cls="REGULAR" color={INK} />
        </AbsoluteFill>
      ) : null}
      {frame >= b(81.5) && frame < b(95) ? (
        <AbsoluteFill style={{transform: `translateX(${nfaX}px)`}}>
          <NfaPart frame={frame} />
          <NfaOverlay frame={frame} />
          <Panel
            frame={frame}
            theme="light"
            rows={[
              {k: 'OBJECT', v: <>NFA <Dim theme="light">／ 非決定性有限オートマトン</Dim></>, at: 83},
              {k: 'ABILITY', v: <>分岐で自分を複製。全ての分岐を同時に試す</>, at: 83.5},
              {k: 'QUESTION', v: <>最後から3文字目は 1 か？</>, at: 84},
            ]}
          />
          <ClassLabel frame={frame} at={84.5} until={94} top name="NFA" cls="REGULAR" color={INK} />
          <Caption frame={frame} at={91.5} until={94} x={960} y={930} color={INK} size={34} weight={700}>
            複製しても、DFA と同じ強さ（ただし DFA に直すと状態は最大 2ⁿ 個）
          </Caption>
        </AbsoluteFill>
      ) : null}
      {frame >= b(94) && frame < b(123) ? (
        <AbsoluteFill style={{transform: `translateX(${pdaX}px)`}}>
          <PdaPart frame={frame} />
          <PdaOverlay frame={frame} />
          <Panel
            frame={frame}
            theme="light"
            rows={[
              {k: 'OBJECT', v: <>PDA <Dim theme="light">／ プッシュダウン・オートマトン</Dim></>, at: 94.5},
              {k: 'MEMORY', v: <>スタック <Dim theme="light">（LIFO：Last In, First Out）</Dim></>, at: 95},
              {k: 'QUESTION', v: <>w は 0<Sup>n</Sup>1<Sup>n</Sup> の形か？ <Dim theme="light">（DFA には判定できなかった問題）</Dim></>, at: 95.5},
            ]}
          />
          <ClassLabel frame={frame} at={98} until={122} name="PDA" cls="CONTEXT-FREE" color={INK} />
        </AbsoluteFill>
      ) : null}
      {frame >= b(122) && frame < b(148) ? (
        <AbsoluteFill style={{transform: `translateX(${cfgX}px)`}}>
          <CfgPart frame={frame} />
          <Panel
            frame={frame}
            theme="light"
            rows={[
              {k: 'OBJECT', v: <>CFG <Dim theme="light">／ 文脈自由文法</Dim></>, at: 122.5},
              {k: 'RULE 1', v: <span style={{fontFamily: SERIF}}>E → E + T | T</span>, at: 123},
              {k: 'RULE 2', v: <span style={{fontFamily: SERIF}}>T → T × F | F</span>, at: 123.25},
              {k: 'RULE 3', v: <span style={{fontFamily: SERIF}}>F → ( E ) | a</span>, at: 123.5},
            ]}
          />
          <ClassLabel frame={frame} at={130} until={147} name="CFG" cls="CONTEXT-FREE" color={INK} />
          {/* what the grammar is for, once the whole tree is in view */}
          <div
            style={{
              position: 'absolute',
              right: 70,
              top: 64,
              fontFamily: LABEL,
              fontSize: 34,
              color: INK,
              whiteSpace: 'nowrap',
              opacity: prog(frame, 129.5, 130),
              transform: `translateY(${(1 - prog(frame, 129.5, 130, Easing.out(Easing.cubic))) * 16}px)`,
            }}
          >
            {/* quiet, in the same form as the regular expressions' meaning */}
            <span style={{color: '#8a8a8a', fontSize: 26, marginRight: 14}}>意味</span>
            算術式の構文を定める文法
          </div>
          <Caption frame={frame} at={134} until={147} x={420} y={900} color={INK} size={32}>
            PDA と CFG は同じ強さ
          </Caption>
          <Caption frame={frame} at={138} until={147} x={420} y={950} color={INK} size={28}>
            プログラミング言語の文法も、大枠はCFGで書ける
          </Caption>
        </AbsoluteFill>
      ) : null}
      {frame >= b(147) ? (
        <AbsoluteFill style={{transform: `translateX(${pumpX}px)`}}>
          <PumpPart frame={frame} />
          <Panel
            frame={frame}
            theme="light"
            rows={[
              {k: 'QUESTION', v: <>0<Sup>n</Sup>1<Sup>n</Sup> を DFA で判定できるか？</>, at: 148},
              {k: 'METHOD', v: <>ポンピング補題</>, at: 148.5},
            ]}
          />
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};

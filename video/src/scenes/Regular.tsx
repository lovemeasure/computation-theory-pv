import React from 'react';
import {AbsoluteFill, Easing, interpolate} from 'remotion';
import {AC_GREEN, Caption, ClassLabel} from '../components/Labels';
import {Dim, Panel, Sup} from '../components/Panel';
import {Pt, b, clamp, decay, hash, lerp, prog, remapFrame} from '../lib/anim';
import {BEAT_FRAMES, HEIGHT, WIDTH, frameToBeat, range} from '../lib/beats';
import {LABEL, MONO, SERIF} from '../lib/fonts';
import {Arrow, EdgeGeom, StateCircle, Token, loopEdge, pairEdge, pointOn} from './Automata';
import {Paper, Theorem} from '../components/World';
import {INK, PAPER, RED} from '../lib/palette';

// Languages and regular languages for the 4:00 version (PV beats).
//  62–78   a language is a set of strings: Σ* in shortlex order (alone until 66), three languages light up in turn;
//          a natural language and a programming language are sets too
//  106–118 a regular expression as a sieve: a stream of strings, only the matching ones pass
//  118–142 a proof in three steps: regex → NFA (assemble parts), NFA → DFA (states become sets),
//          DFA → regex (eliminate states); full circle, the three fall into one: 「正規言語」 on 140
//  161–167 the broken DFA grows a stack and becomes a PDA

const GREY = '#8a8a8a';


// ---------- a language is a set of strings ----------

// Σ* in shortlex order: ε, 0, 1, 00, 01, …
// Nine rows; the whole last row is faded evenly: the list goes on forever.
const SIGMA_STAR = ['ε', ...range(1, 7).flatMap((n) => range(0, 2 ** n).map((v) => v.toString(2).padStart(n, '0')))].slice(0, 9 * 9);
const rowFade = (k: number) => (k < 9 * 8 ? 1 : 0.28);
const GCOLS = 9;
const GW = 190;
const GH = 60;
const gridPos = (k: number): Pt => ({
  x: WIDTH / 2 + ((k % GCOLS) - (GCOLS - 1) / 2) * GW,
  y: 232 + Math.floor(k / GCOLS) * (GH + 10),
});

const strOf = (s: string) => (s === 'ε' ? '' : s);
const LANGS: {at: number; name: React.ReactNode; test: (s: string) => boolean}[] = [
  {at: 66, name: <>3の倍数を表す2進数</>, test: (s) => s !== '' && parseInt(s, 2) % 3 === 0},
  {at: 68, name: <>回文（逆から読んでも同じ）</>, test: (s) => s === s.split('').reverse().join('')},
  {
    at: 70,
    name: (
      <>
        0<Sup>n</Sup>1<Sup>n</Sup>（0 が n 個のあとに 1 が n 個）
      </>
    ),
    test: (s) => /^0*1*$/.test(s) && s.split('0').length - 1 === s.split('1').length - 1,
  },
];
const SHRINK = 72;

const OTHER = [
  {
    title: '日本語',
    sub: '文法的に正しい文の集合',
    ins: ['猫が鳴く。', '計算は楽しい。', '明日は晴れる。'],
    outs: ['鳴く猫が。が'],
  },
  {
    title: 'Python',
    sub: '文法的に正しいプログラムの集合',
    ins: ['print(1+2)', 'x = [i*i for i in r]'],
    outs: ['print(1+'],
  },
  {
    title: '数式',
    sub: '括弧の対応がとれた式の集合',
    ins: ['(1+2)*3', '((x))', 'a*(b+c)'],
    outs: ['(1+*2'],
  },
  {
    title: '???',
    sub: 'いつか止まるプログラムの集合',
    ins: ['for i in range(10): print(i)', 'print(42)'],
    outs: [],
  },
];

export const LanguageSets: React.FC<{frame: number}> = ({frame}) => {
  const beat = frameToBeat(frame);
  const lang = [...LANGS].reverse().find((l) => beat >= l.at);
  const shrink = prog(frame, SHRINK, SHRINK + 1, Easing.inOut(Easing.cubic));
  const hit = lang ? decay(frame, lang.at, 6) : 0;
  return (
    <Paper>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: WIDTH,
          height: HEIGHT,
          transformOrigin: '0 0',
          transform: `translate(${shrink * 20}px, ${shrink * 230}px) scale(${lerp(1, 0.5, shrink)})`,
        }}
      >
        <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute'}}>
          {SIGMA_STAR.map((s, k) => {
            const p = gridPos(k);
            const appear = prog(frame, 62.2 + k * 0.02, 62.6 + k * 0.02, Easing.out(Easing.back(1.6)));
            if (appear <= 0) return null;
            const inL = lang ? lang.test(strOf(s)) : false;
            const fill = inL ? INK : PAPER;
            const pop = inL ? 1 + hit * 0.12 : 1;
            return (
              <g key={s} transform={`translate(${p.x}, ${p.y}) scale(${appear * pop})`} opacity={(lang && !inL ? 0.35 : 1) * rowFade(k)}>
                <rect x={-GW / 2 + 8} y={-GH / 2} width={GW - 16} height={GH} fill={fill} stroke={INK} strokeWidth={3} />
                <text y={14} textAnchor="middle" fontFamily={s === 'ε' ? SERIF : MONO} fontStyle={s === 'ε' ? 'italic' : 'normal'} fontSize={36} fill={inL ? PAPER : INK}>
                  {s}
                </text>
              </g>
            );
          })}
        </svg>
        {lang ? (
          <div
            key={lang.at}
            style={{
              position: 'absolute',
              left: WIDTH / 2,
              top: 880,
              transform: `translate(-50%, -50%) scale(${1 + hit * 0.08})`,
              fontFamily: LABEL,
              fontSize: 54,
              fontWeight: 700,
              color: INK,
              whiteSpace: 'nowrap',
            }}
          >
            L ＝ {'{'} {lang.name} {'}'}
          </div>
        ) : (
          <div
            style={{
              position: 'absolute',
              left: WIDTH / 2,
              top: 880,
              transform: 'translate(-50%, -50%)',
              fontFamily: LABEL,
              fontSize: 54,
              fontWeight: 700,
              color: INK,
              whiteSpace: 'nowrap',
              opacity: prog(frame, 62.5, 63.2),
            }}
          >
            Σ* ＝ {'{'} 0 と 1 でできる全ての文字列 {'}'}
          </div>
        )}
      </div>
      {/* other languages: a natural language, a programming language, formulas, and a hint of what is coming */}
      {OTHER.map((o, i) => {
        const at = SHRINK + 1 + i;
        const p = prog(frame, at, at + 0.6, Easing.out(Easing.back(1.4)));
        if (p <= 0) return null;
        const red = o.title === '???';
        const items = [...o.ins.map((x) => ({x, in: true})), ...o.outs.map((x) => ({x, in: false}))];
        return (
          <div
            key={o.title}
            style={{
              position: 'absolute',
              left: 1000,
              top: 150 + i * 190,
              width: 860,
              height: 150,
              boxSizing: 'border-box',
              padding: '10px 24px 12px',
              border: `4px solid ${red ? RED : INK}`,
              background: PAPER,
              fontFamily: LABEL,
              color: INK,
              opacity: p,
              transform: `translateX(${(1 - p) * 60}px)`,
            }}
          >
            <div style={{fontSize: 36, fontWeight: 700, color: red ? RED : INK}}>
              {o.title} <span style={{fontSize: 26, fontWeight: 500, color: GREY}}>＝ {o.sub}</span>
            </div>
            <div style={{display: 'flex', flexWrap: 'wrap', gap: '8px 14px', marginTop: 8, fontFamily: `${MONO}, "Noto Sans JP"`, fontSize: 26}}>
              {items.map((it, k) => {
                const q = prog(frame, at + 0.4 + k * 0.3, at + 0.6 + k * 0.3);
                return it.in ? (
                  <span key={it.x} style={{background: red ? RED : INK, color: PAPER, padding: '2px 12px', opacity: q}}>
                    {it.x}
                  </span>
                ) : (
                  <span key={it.x} style={{color: GREY, textDecoration: 'line-through', padding: '2px 4px', opacity: q}}>
                    {it.x}
                  </span>
                );
              })}
            </div>
          </div>
        );
      })}
      <Caption frame={frame} at={74} until={78} x={500} y={210} color={INK} size={44} weight={700}>
        問題 ＝ 言語 ＝ 文字列の集合
      </Caption>
      <Panel
        frame={frame}
        theme="light"
        until={SHRINK}
        rows={[
          {k: 'OBJECT', v: <>言語 L</>, at: 62},
          {
            k: 'DEFINITION',
            v: (
              <>
                文字列の集合 <Dim theme="light">（Σ* の部分集合）</Dim>
              </>
            ),
            at: 62.5,
          },
        ]}
      />
    </Paper>
  );
};

// ---------- a regular expression as a sieve ----------

const REGEXES = [
  {at: 106, src: '(01)*', js: /^(01)*$/, note: '「01」のくり返し'},
  {at: 112, src: '(0∪1)*1(0∪1)(0∪1)', js: /^[01]*1[01][01]$/, note: '最後から3文字目が 1（さっきの NFA と同じ言語）'},
];
const GATE_X = 960;
const LANE_Y = 620;
const FLOW = 4; // strings per beat
const TRAVEL = 1.6; // beats from the left edge to the gate

const streamString = (k: number) => {
  const r = hash(k * 2.17);
  // mix in strings that match, so both outcomes are visible
  if (r < 0.28) return '01'.repeat(1 + Math.floor(hash(k * 3.1) * 3));
  if (r < 0.5) {
    const pre = range(0, Math.floor(hash(k * 5.3) * 3))
      .map((j) => (hash(k * 7 + j) > 0.5 ? '1' : '0'))
      .join('');
    return `${pre}1${hash(k * 9.1) > 0.5 ? '1' : '0'}${hash(k * 4.4) > 0.5 ? '1' : '0'}`;
  }
  const n = 2 + Math.floor(hash(k * 6.6) * 5);
  return range(0, n)
    .map((j) => (hash(k * 11.3 + j * 1.7) > 0.5 ? '1' : '0'))
    .join('');
};

export const RegexFilter: React.FC<{frame: number}> = ({frame}) => {
  const beat = frameToBeat(frame);
  const rx = [...REGEXES].reverse().find((r) => beat >= r.at) ?? REGEXES[0];
  const swap = decay(frame, rx.at, 6);
  const items: React.ReactNode[] = [];
  let lastPass = -1;
  let lastFail = -1;
  for (let k = 0; k < (120 - 106.4) * FLOW; k++) {
    const t0 = 106.4 + k / FLOW; // enters at the left edge; reaches the gate on a quarter beat
    const tg = t0 + TRAVEL; // reaches the gate
    if (beat < t0) continue;
    const s = streamString(k);
    // the regex in force when it reaches the gate decides
    const r = [...REGEXES].reverse().find((x) => tg >= x.at) ?? REGEXES[0];
    const ok = r.js.test(s);
    if (beat >= tg) {
      if (ok) lastPass = tg;
      else lastFail = tg;
    }
    // five lanes in turn, so strings in the same lane are far apart and never touch
    const lane = LANE_Y + ((k % 5) - 2) * 62;
    let x: number;
    let y = lane;
    let rot = 0;
    let o = 1;
    let color = INK;
    if (beat < tg) {
      x = lerp(-200, GATE_X - 80, (beat - t0) / TRAVEL);
    } else {
      const u = beat - tg;
      if (ok) {
        x = GATE_X + 80 + u * 520;
        color = RED;
        if (x > WIDTH + 200) continue;
      } else {
        x = GATE_X - 80 - u * 120;
        y = lane + u * u * 500;
        rot = -u * 60;
        o = Math.max(0, 1 - u * 2);
        color = GREY;
        if (o <= 0) continue;
      }
    }
    items.push(
      <g key={k} transform={`translate(${x}, ${y}) rotate(${rot})`} opacity={o}>
        <rect x={-s.length * 15 - 14} y={-28} width={s.length * 30 + 28} height={56} fill={color === RED ? RED : PAPER} stroke={color} strokeWidth={3} />
        <text y={12} textAnchor="middle" fontFamily={MONO} fontSize={34} fill={color === RED ? PAPER : color}>
          {s}
        </text>
      </g>,
    );
  }
  const gateOpen = prog(frame, 106, 106.75, Easing.out(Easing.back(1.5)));
  return (
    <Paper>
      <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute'}}>
        {items}
        {/* the gate */}
        <g transform={`translate(${GATE_X}, ${LANE_Y}) scale(${gateOpen})`}>
          <rect x={-70} y={-245} width={140} height={490} fill={INK} />
          <rect x={-70} y={-24} width={140} height={48} fill={PAPER} opacity={0.15 + swap * 0.5} />
        </g>
      </svg>
      <div
        key={rx.at}
        style={{
          position: 'absolute',
          left: GATE_X,
          top: 260,
          transform: `translate(-50%, -50%) scale(${1 + swap * 0.15})`,
          padding: '8px 30px',
          background: INK,
          color: PAPER,
          fontFamily: SERIF,
          fontSize: 76,
          whiteSpace: 'nowrap',
        }}
      >
        {rx.src}
      </div>
      <div key={`n${rx.at}`} style={{position: 'absolute', right: 70, top: 64, fontFamily: LABEL, fontSize: 34, color: INK, whiteSpace: 'nowrap', opacity: prog(frame, rx.at, rx.at + 0.5)}}>
        <span style={{color: GREY, fontSize: 26, marginRight: 14}}>意味</span>
        {rx.note}
      </div>
      {/* faint verdicts on either side of the gate; each lights up as a string is judged */}
      {[
        {text: 'REJECT', x: 420, last: lastFail, color: GREY},
        {text: 'ACCEPT', x: 1500, last: lastPass, color: AC_GREEN},
      ].map((v) => {
        const hit = v.last >= 0 ? Math.exp(-((beat - v.last) * BEAT_FRAMES) / 5) : 0;
        return (
          <div
            key={v.text}
            style={{
              position: 'absolute',
              left: v.x,
              top: 385,
              transform: `translate(-50%, -50%) scale(${1 + hit * 0.14})`,
              padding: '4px 26px',
              border: `5px solid ${v.color}`,
              color: v.color,
              background: PAPER,
              fontFamily: LABEL,
              fontWeight: 700,
              fontSize: 46,
              letterSpacing: '0.16em',
              opacity: (0.22 + hit * 0.78) * gateOpen,
            }}
          >
            {v.text}
          </div>
        );
      })}
      <Caption frame={frame} at={107} until={112} x={960} y={1000} color={INK} size={36}>
        正規表現は文字列をふるいにかける
      </Caption>
      <Caption frame={frame} at={114} until={120} x={960} y={1000} color={INK} size={34}>
        検索・バリデーション・コンパイラの字句解析などに応用
      </Caption>
      <Panel
        frame={frame}
        theme="light"
        rows={[
          // the R and E of the English name are full size and dark: where the short name RE comes from
          {
            k: 'OBJECT',
            v: (
              <>
                正規表現{' '}
                <Dim theme="light">
                  ／ <span style={{fontSize: '1.333em', color: INK}}>R</span>egular <span style={{fontSize: '1.333em', color: INK}}>E</span>xpression
                </Dim>
              </>
            ),
            at: 106,
          },
          {k: 'SYMBOLS', v: <>∪ または　* くり返し　並べる＝つなぐ</>, at: 106.5},
        ]}
      />
      <ClassLabel frame={frame} at={108} until={120} name="RE" cls="REGULAR" color={INK} />
    </Paper>
  );
};

// ---------- the conversions, step by step ----------

type Node = {id: string; at: Pt; label?: string; accept?: boolean; start?: boolean};
type Edge = {from: string; to: string; label: string; bend?: number; loop?: 'up' | 'down'};

const edgeGeom = (nodes: Node[], e: Edge, r: number): EdgeGeom => {
  const A = nodes.find((n) => n.id === e.from)!.at;
  const B = nodes.find((n) => n.id === e.to)!.at;
  if (e.from === e.to) return loopEdge(A, r, e.loop !== 'down');
  return pairEdge(A, B, e.bend ?? 0, r + 4, r + 6);
};

const startArrow = (at: Pt, r: number): EdgeGeom => ({
  pts: [
    {x: at.x - r - 110, y: at.y},
    {x: at.x - r - 60, y: at.y},
    {x: at.x - r - 4, y: at.y},
  ],
  label: {x: 0, y: 0},
});

const Graph: React.FC<{
  nodes: Node[];
  edges: Edge[];
  frame: number;
  nodeAt: (n: Node, i: number) => number;
  edgeAt: (e: Edge, i: number) => number;
  r?: number;
  hot?: string[];
  gone?: Record<string, number>;
  small?: boolean;
}> = ({nodes, edges, frame, nodeAt, edgeAt, r = 56, hot = [], gone = {}, small}) => (
  <g>
    {edges.map((e, i) => {
      const fade = Math.max(gone[e.from] ?? 0, gone[e.to] ?? 0);
      return (
        <g key={`e${i}`} opacity={1 - fade}>
          <Arrow geom={edgeGeom(nodes, e, r)} p={prog(frame, edgeAt(e, i), edgeAt(e, i) + 0.5)} label={e.label} width={small ? 3 : 4} />
        </g>
      );
    })}
    {nodes.map((n, i) => {
      const fade = gone[n.id] ?? 0;
      const p = prog(frame, nodeAt(n, i), nodeAt(n, i) + 0.5, Easing.out(Easing.back(1.6)));
      return (
        <g key={n.id} opacity={1 - fade} transform={`translate(${n.at.x}, ${n.at.y}) scale(${1 - fade * 0.6}) translate(${-n.at.x}, ${-n.at.y})`}>
          {n.start ? <Arrow geom={startArrow(n.at, r)} p={p} /> : null}
          <StateCircle at={n.at} p={p} r={r} accept={n.accept} active={hot.includes(n.id) ? 0.85 : 0} />
          {n.label ? (
            <text x={n.at.x} y={n.at.y + 12} textAnchor="middle" fontFamily={SERIF} fontSize={n.label.length > 4 ? 26 : 34} fill={hot.includes(n.id) ? PAPER : INK} opacity={p}>
              {n.label}
            </text>
          ) : null}
        </g>
      );
    })}
  </g>
);

// 1) regex → NFA: (0∪1)*1, assembled from parts
const T_NODES: Node[] = [
  {id: 's', at: {x: 360, y: 620}, start: true},
  {id: 'u', at: {x: 640, y: 620}},
  {id: 'a0', at: {x: 900, y: 480}},
  {id: 'b0', at: {x: 1160, y: 480}},
  {id: 'a1', at: {x: 900, y: 760}},
  {id: 'b1', at: {x: 1160, y: 760}},
  {id: 'c', at: {x: 1420, y: 620}},
  {id: 'f', at: {x: 1660, y: 620}, accept: true},
];
const T_EDGES: Edge[] = [
  {from: 'a0', to: 'b0', label: '0'},
  {from: 'a1', to: 'b1', label: '1'},
  {from: 'u', to: 'a0', label: 'ε'},
  {from: 'u', to: 'a1', label: 'ε'},
  {from: 'b0', to: 'u', label: 'ε', bend: 230},
  {from: 'b1', to: 'u', label: 'ε', bend: -230},
  {from: 's', to: 'u', label: 'ε'},
  {from: 'u', to: 'c', label: 'ε', bend: 0},
  {from: 'c', to: 'f', label: '1'},
];
// when each part appears: the parts 0 and 1, then ∪, then *, then ·1
const T_NODE_AT: Record<string, number> = {a0: 119, b0: 119, a1: 119.5, b1: 119.5, u: 120, s: 121, c: 122, f: 122};
const T_EDGE_AT = [119.25, 119.75, 120.25, 120.25, 121, 121, 121.25, 122.25, 122.25];
const T_STEPS = [
  {at: 119, text: '0 と 1：1本の矢印'},
  {at: 120, text: '∪（または）：分かれ道'},
  {at: 121, text: '*（くり返し）：戻る道'},
  {at: 122, text: '並べる：つなぐ'},
];

const ToNfa: React.FC<{frame: number}> = ({frame}) => {
  const beat = frameToBeat(frame);
  const step = [...T_STEPS].reverse().find((s) => beat >= s.at);
  const parts = ['(0∪1)', '*', '1'];
  const partOn = [beat >= 120, beat >= 121, beat >= 122];
  return (
    <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute'}}>
      <g transform={`translate(${WIDTH / 2}, 200)`}>
        <text textAnchor="middle" fontFamily={SERIF} fontSize={84} fill={INK}>
          {parts.map((p, i) => (
            <tspan key={i} fill={partOn[i] ? RED : INK}>
              {p}
            </tspan>
          ))}
        </text>
      </g>
      <Graph nodes={T_NODES} edges={T_EDGES} frame={frame} r={44} small nodeAt={(n) => T_NODE_AT[n.id]} edgeAt={(_, i) => T_EDGE_AT[i]} />
      {step ? (
        <text x={WIDTH / 2} y={930} textAnchor="middle" fontFamily={LABEL} fontSize={38} fontWeight={700} fill={INK}>
          {step.text}
        </text>
      ) : null}
    </svg>
  );
};

// 2) NFA → DFA: "ends with 1", the language of the other two corners; DFA states are sets of NFA states.
// The DFA it finds ({a}, {a,b}) is the one the third step turns back into a regular expression (q0, q1).
const N_NODES: Node[] = [
  {id: 'a', at: {x: 260, y: 600}, label: 'a', start: true},
  {id: 'b', at: {x: 600, y: 600}, label: 'b', accept: true},
];
const N_EDGES: Edge[] = [
  {from: 'a', to: 'a', label: '0,1'},
  {from: 'a', to: 'b', label: '1'},
];
const D_NODES: Node[] = [
  {id: 'A', at: {x: 1060, y: 600}, label: '{a}', start: true},
  {id: 'AB', at: {x: 1500, y: 600}, label: '{a,b}', accept: true},
];
const D_EDGES: Edge[] = [
  {from: 'A', to: 'A', label: '0'},
  {from: 'A', to: 'AB', label: '1', bend: 70},
  {from: 'AB', to: 'A', label: '0', bend: 70},
  {from: 'AB', to: 'AB', label: '1', loop: 'down'},
];
// the order the construction discovers things, one step per beat: from a set, read 0 / read 1
const D_NODE_AT = (id: string) => (id === 'A' ? 127 : 129);
const D_EDGE_AT = [128, 129, 130, 131];
// what the NFA is in while each step is taken
const D_HOT: {at: number; set: string[]}[] = [
  {at: 127, set: ['a']},
  {at: 129, set: ['a', 'b']},
  {at: 130, set: ['a']},
  {at: 131, set: ['a', 'b']},
];

const ToDfa: React.FC<{frame: number}> = ({frame}) => {
  const beat = frameToBeat(frame);
  const hot = [...D_HOT].reverse().find((h) => beat >= h.at)?.set ?? [];
  return (
    <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute'}}>
      <text x={430} y={330} textAnchor="middle" fontFamily={LABEL} fontWeight={700} fontSize={36} fill={INK}>
        NFA
      </text>
      <Graph nodes={N_NODES} edges={N_EDGES} frame={frame} r={48} small nodeAt={(_, i) => 126 + i * 0.2} edgeAt={(_, i) => 126.3 + i * 0.2} hot={hot} />
      <text x={1280} y={330} textAnchor="middle" fontFamily={LABEL} fontWeight={700} fontSize={36} fill={INK} opacity={prog(frame, 127, 127.5)}>
        DFA
      </text>
      <line x1={800} y1={300} x2={800} y2={855} stroke={INK} strokeWidth={2} strokeDasharray="10 10" opacity={prog(frame, 126.5, 127)} />
      <Graph nodes={D_NODES} edges={D_EDGES} frame={frame} r={70} nodeAt={(n) => D_NODE_AT(n.id)} edgeAt={(_, i) => D_EDGE_AT[i]} />
      <text x={WIDTH / 2} y={935} textAnchor="middle" fontFamily={LABEL} fontSize={38} fontWeight={700} fill={INK}>
        複製がいる状態の集合を1つの状態にする
      </text>
    </svg>
  );
};

// 3) DFA → regex: "ends with 1"; add a new start and end, then remove states one by one
const E_POS: Record<string, Pt> = {s: {x: 260, y: 600}, q0: {x: 700, y: 600}, q1: {x: 1220, y: 600}, f: {x: 1660, y: 600}};
const ELIM_Q0 = 136.5;
const ELIM_Q1 = 138.75;

const ToRegex: React.FC<{frame: number}> = ({frame}) => {
  const beat = frameToBeat(frame);
  const g0 = prog(frame, ELIM_Q0, ELIM_Q0 + 0.75);
  const g1 = prog(frame, ELIM_Q1, ELIM_Q1 + 0.75);
  const nodes: Node[] = [
    {id: 's', at: E_POS.s, start: true},
    {id: 'q0', at: E_POS.q0, label: 'q₀'},
    {id: 'q1', at: E_POS.q1, label: 'q₁'},
    {id: 'f', at: E_POS.f, accept: true},
  ];
  let edges: Edge[];
  let regex = '';
  if (beat < ELIM_Q0 + 0.75) {
    edges = [
      {from: 's', to: 'q0', label: 'ε'},
      {from: 'q0', to: 'q0', label: '0'},
      {from: 'q0', to: 'q1', label: '1', bend: 90},
      {from: 'q1', to: 'q0', label: '0', bend: 90},
      {from: 'q1', to: 'q1', label: '1'},
      {from: 'q1', to: 'f', label: 'ε'},
    ];
  } else if (beat < ELIM_Q1 + 0.75) {
    edges = [
      {from: 's', to: 'q1', label: '0*1', bend: 160},
      {from: 'q1', to: 'q1', label: '1∪00*1'},
      {from: 'q1', to: 'f', label: 'ε'},
    ];
  } else {
    edges = [{from: 's', to: 'f', label: '', bend: 0}];
    regex = '0*1(1∪00*1)*';
  }
  const appear = beat < ELIM_Q0 + 0.75 ? (_: Edge, i: number) => 134.3 + i * 0.25 : (_: Edge, i: number) => (beat < ELIM_Q1 + 0.75 ? ELIM_Q0 + 0.75 : ELIM_Q1 + 0.75) + i * 0.2;
  const gone = {q0: beat < ELIM_Q0 + 0.75 ? g0 : 1, q1: g1};
  const shown = nodes.filter((n) => (gone[n.id as 'q0' | 'q1'] ?? 0) < 1);
  return (
    <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute'}}>
      <Graph nodes={shown} edges={edges} frame={frame} r={54} nodeAt={(_, i) => 134 + i * 0.15} edgeAt={appear} gone={gone} />
      {/* the removed state flashes red as it goes */}
      {[
        {at: ELIM_Q0, p: g0, pos: E_POS.q0},
        {at: ELIM_Q1, p: g1, pos: E_POS.q1},
      ].map((x, i) => (x.p > 0 && x.p < 1 ? <circle key={i} cx={x.pos.x} cy={x.pos.y} r={60 + x.p * 80} fill="none" stroke={RED} strokeWidth={6} opacity={1 - x.p} /> : null))}
      {regex ? (
        <text x={WIDTH / 2} y={570} textAnchor="middle" fontFamily={SERIF} fontSize={84} fill={RED} opacity={prog(frame, ELIM_Q1 + 0.75, ELIM_Q1 + 1.25)}>
          {regex}
        </text>
      ) : null}
      <text x={WIDTH / 2} y={930} textAnchor="middle" fontFamily={LABEL} fontSize={38} fontWeight={700} fill={INK}>
        {beat < ELIM_Q0 ? '入口と出口を追加する。状態を1つずつ消す' : beat < ELIM_Q1 + 0.75 ? '消した状態への道は矢印のラベル（正規表現）に吸収される' : '最後に残った矢印のラベルが、答えの正規表現'}
      </text>
    </svg>
  );
};

// Each conversion was written for 8 beats; it plays in 7 (remapFrame), leaving time for the conclusion.
const CONV_STEPS = [
  {from: 120, to: 125, old: [119, 124], title: '正規表現 → NFA', how: '部品を組み立てる（トンプソンの構成法）'},
  {from: 125, to: 132, old: [126, 134], title: 'NFA → DFA', how: '状態の集合を1つの状態にする（部分集合構成法）'},
  {from: 132, to: 139, old: [134, 141], title: 'DFA → 正規表現', how: '状態を1つずつ消す（状態消去法）'},
];
const CYCLE = [
  {name: '正規表現', a: -Math.PI / 2},
  {name: 'NFA', a: Math.PI / 6},
  {name: 'DFA', a: (5 * Math.PI) / 6},
];
const CYCLE_AT = 139;
// the three corners fall into the centre and become one word: one class with three faces. The triangle turns from the
// moment it appears and keeps turning faster as it shrinks, so the motion never stops between the cycle and the word.
const MERGE = 139.25;
const WORD = 140;

// An arrow head at `tip`, pointing along (dx, dy).
const head = (tip: Pt, dx: number, dy: number, size: number) => {
  const l = Math.hypot(dx, dy);
  const ux = dx / l;
  const uy = dy / l;
  return `${tip.x},${tip.y} ${tip.x - ux * size - uy * size * 0.55},${tip.y - uy * size + ux * size * 0.55} ${tip.x - ux * size + uy * size * 0.55},${tip.y - uy * size - ux * size * 0.55}`;
};

// The triangle of the theorem, in the corner: the edge being proved glows.
const MINI = {x: 1680, y: 190, r: 125};
const MiniTriangle: React.FC<{frame: number; k: number}> = ({frame, k}) => {
  const p = (i: number) => ({x: MINI.x + Math.cos(CYCLE[i].a) * MINI.r, y: MINI.y + Math.sin(CYCLE[i].a) * MINI.r});
  const hit = decay(frame, CONV_STEPS[k].from, 8);
  return (
    <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute'}}>
      {CYCLE.map((_, i) => {
        const A = p(i);
        const B = p((i + 1) % 3);
        const dx = B.x - A.x;
        const dy = B.y - A.y;
        const l = Math.hypot(dx, dy);
        const a = {x: A.x + (dx / l) * 52, y: A.y + (dy / l) * 52};
        const z = {x: B.x - (dx / l) * 52, y: B.y - (dy / l) * 52};
        const now = i === k;
        const done = i < k;
        const color = now ? RED : done ? INK : '#b9b6ae';
        return (
          <g key={i}>
            <line x1={a.x} y1={a.y} x2={z.x - (dx / l) * 12} y2={z.y - (dy / l) * 12} stroke={color} strokeWidth={now ? 7 + hit * 4 : 3} strokeDasharray={now || done ? undefined : '8 8'} />
            <polygon points={head(z, dx, dy, now ? 24 : 16)} fill={color} />
          </g>
        );
      })}
      {CYCLE.map((c, i) => {
        const at = p(i);
        const lit = i === k || i === (k + 1) % 3;
        return (
          <text key={i} x={at.x} y={at.y + 10} textAnchor="middle" fontFamily={LABEL} fontWeight={700} fontSize={c.name.length > 3 ? 30 : 36} fill={lit ? INK : '#9a978f'}>
            {c.name}
          </text>
        );
      })}
    </svg>
  );
};

export const Conversions: React.FC<{frame: number}> = ({frame}) => {
  const beat = frameToBeat(frame);
  const k = CONV_STEPS.findIndex((s) => beat >= s.from && beat < s.to);
  const step = k >= 0 ? CONV_STEPS[k] : null;
  const local = step ? remapFrame(frame, step.from, step.to, step.old[0], step.old[1]) : frame;
  const enter = interpolate(frame, [b(step ? step.from : 0), b((step ? step.from : 0) + 0.75)], [WIDTH, 0], {...clamp, easing: Easing.out(Easing.cubic)});
  const cycle = prog(frame, CYCLE_AT, CYCLE_AT + 0.4, Easing.out(Easing.back(1.4)));
  const merge = prog(frame, MERGE, WORD, Easing.in(Easing.quad));
  const spin = prog(frame, CYCLE_AT, WORD, Easing.in(Easing.cubic)) * ((2 * Math.PI) / 3);
  const word = prog(frame, WORD, WORD + 0.3, Easing.out(Easing.back(1.6)));
  const flash = decay(frame, WORD, 8);
  const R = 280 * (1 - merge);
  const C = {x: 960, y: 520};
  return (
    <Paper>
      <AbsoluteFill style={{transform: `translateX(${enter}px)`}}>
        {k === 0 ? <ToNfa frame={local} /> : null}
        {k === 1 ? <ToDfa frame={local} /> : null}
        {k === 2 ? <ToRegex frame={local} /> : null}
      </AbsoluteFill>
      {step ? (
        <div style={{position: 'absolute', left: 64, top: 56, padding: '14px 28px', borderLeft: `6px solid ${RED}`, background: 'rgba(243,242,238,0.9)', fontFamily: LABEL, color: INK}}>
          <div style={{fontSize: 26, color: RED, fontWeight: 700, letterSpacing: '0.1em'}}>証明：正規言語の3つの表し方は同値</div>
          <div style={{fontSize: 48, fontWeight: 700}}>{step.title}</div>
          <div style={{fontSize: 28, color: '#6d6d6d'}}>{step.how}</div>
        </div>
      ) : null}
      {step ? <MiniTriangle frame={frame} k={k} /> : null}
      {/* full circle: each can be turned into the next, so all three are equally strong */}
      {beat >= CYCLE_AT && beat < WORD ? (
        <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute'}}>
          {CYCLE.map((c, i) => {
            // an arc along the circle from this node to the next, drawn one after another
            const draw = prog(frame, CYCLE_AT + 0.1 + i * 0.15, CYCLE_AT + 0.3 + i * 0.15, Easing.out(Easing.cubic));
            if (draw <= 0 || R < 120) return null;
            const gap = 105 / R + 0.04;
            const a0 = c.a + spin + gap;
            const a1 = c.a + spin + (2 * Math.PI) / 3 - gap;
            const end = lerp(a0, a1, draw);
            const pts = range(0, 25).map((j) => {
              const a = lerp(a0, end, j / 24);
              return `${C.x + Math.cos(a) * R},${C.y + Math.sin(a) * R}`;
            });
            const tip = {x: C.x + Math.cos(end) * R, y: C.y + Math.sin(end) * R};
            return (
              <g key={`arc${i}`} opacity={1 - merge}>
                <polyline points={pts.join(' ')} fill="none" stroke={RED} strokeWidth={9} />
                <polygon points={head(tip, -Math.sin(end), Math.cos(end), 42)} fill={RED} transform={`translate(${-Math.sin(end) * 18} ${Math.cos(end) * 18})`} />
              </g>
            );
          })}
          {CYCLE.map((c, i) => (
            <g key={i} transform={`translate(${C.x + Math.cos(c.a + spin) * R}, ${C.y + Math.sin(c.a + spin) * R}) scale(${cycle * (1 - merge * 0.4)})`}>
              <circle r={105} fill={PAPER} stroke={INK} strokeWidth={5} />
              <text y={14} textAnchor="middle" fontFamily={LABEL} fontWeight={700} fontSize={c.name.length > 3 ? 34 : 50} fill={INK}>
                {c.name}
              </text>
            </g>
          ))}
        </svg>
      ) : null}
      {beat >= CYCLE_AT && beat < WORD ? (
        <Theorem statement="DFA ＝ NFA ＝ 正規表現" note="一周できる → 3つとも同じ強さ" opacity={cycle * (1 - merge)} />
      ) : null}
      {/* one word: the class they all describe */}
      {beat >= WORD ? (
        <>
          <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute'}}>
            {[0, 1].map((j) => {
              const u = prog(frame, WORD + j * 0.25, WORD + 1.5 + j * 0.25);
              return u > 0 && u < 1 ? <circle key={j} cx={C.x} cy={C.y} r={120 + u * 900} fill="none" stroke={j ? INK : RED} strokeWidth={10 * (1 - u)} opacity={1 - u} /> : null;
            })}
          </svg>
          <div style={{position: 'absolute', left: C.x, top: C.y, transform: `translate(-50%, -50%) scale(${word * (1 + flash * 0.08)})`, textAlign: 'center', whiteSpace: 'nowrap'}}>
            <div style={{fontFamily: MONO, fontWeight: 700, fontSize: 38, letterSpacing: '0.42em', color: RED, marginBottom: 30}}>REGULAR LANGUAGES</div>
            <div style={{fontFamily: SERIF, fontWeight: 900, fontSize: 190, lineHeight: 1.05, color: INK}}>正規言語</div>
            <div style={{fontFamily: LABEL, fontSize: 36, color: '#6d6d6d', marginTop: 18, opacity: prog(frame, WORD + 0.5, WORD + 1)}}>DFA でも、NFA でも、正規表現でも、同じ言語のクラス</div>
          </div>
        </>
      ) : null}
      <AbsoluteFill style={{backgroundColor: INK, opacity: flash * 0.12, pointerEvents: 'none'}} />
    </Paper>
  );
};

// ---------- the broken DFA grows a stack: a PDA ----------

export const StackSprout: React.FC<{frame: number}> = ({frame}) => {
  // the stack grows to its full height and stays there (no overshoot)
  const grow = prog(frame, 161.5, 163.5, Easing.out(Easing.cubic));
  // one push on every half beat: 0, 1, …, 7
  const PUSHES = range(0, 8).map((k) => 162.5 + k * 0.5);
  const blocks = PUSHES.filter((at) => frame >= b(at)).length;
  const label = prog(frame, 164, 164.5);
  const hit = decay(frame, 164, 8);
  // joined to the PDA's screen on its right: both slide by the same amount (PV.tsx)
  const slideOut = -interpolate(frame, [b(166.25), b(167)], [0, WIDTH], {...clamp, easing: Easing.inOut(Easing.cubic)});
  return (
    <Paper>
      <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute', transform: `translateX(${slideOut}px)`}}>
        <g transform={`translate(${lerp(960, 640, grow)}, 520)`}>
          {[-180, 0, 180].map((x, j) => (
            <circle key={j} cx={x} r={70} fill={PAPER} stroke={INK} strokeWidth={6} />
          ))}
          <circle cx={-180} r={56} fill="none" stroke={INK} strokeWidth={4} />
          <path d="M-106,0 L-74,0 M74,0 L106,0" stroke={INK} strokeWidth={5} />
          <text y={150} textAnchor="middle" fontFamily={LABEL} fontSize={36} fill={INK}>
            有限オートマトン
          </text>
        </g>
        {/* the stack grows out of the machine */}
        <g transform={`translate(1320, 760) scale(1, ${grow})`}>
          <path d="M-130,-470 L-130,0 L130,0 L130,-470" fill="none" stroke={INK} strokeWidth={6} />
        </g>
        <path d={`M${lerp(960, 640, grow) + 260},520 L1180,520`} stroke={RED} strokeWidth={5} strokeDasharray="12 8" opacity={grow} />
        {range(0, blocks).map((k) => (
          <g key={k} transform={`translate(1210, ${760 - (k + 1) * 57 - (1 - prog(frame, PUSHES[k], PUSHES[k] + 0.2, Easing.out(Easing.cubic))) * 40})`}>
            <rect width={220} height={50} fill={INK} />
            {/* the stack counts: 0, 1, 2, 3, … */}
            <text x={110} y={37} textAnchor="middle" fontFamily={MONO} fontSize={32} fill={PAPER}>
              {k}
            </text>
          </g>
        ))}
        {/* the answer to the crack, as the intro's 「まずは、いちばん単純な機械から。」 was the start */}
        <text x={960} y={190} textAnchor="middle" fontFamily={LABEL} fontWeight={700} fontSize={76} fill={INK}>
          <tspan opacity={prog(frame, 161, 161.4)}>数えきれないなら</tspan>
          <tspan fill={RED} opacity={prog(frame, 162, 162.3)}>
            積めばいい
          </tspan>
        </text>
        <text
          x={960}
          y={900}
          textAnchor="middle"
          fontFamily={LABEL}
          fontWeight={700}
          fontSize={64}
          fill={INK}
          opacity={label}
          transform={`translate(960 880) scale(${1 + hit * 0.12}) translate(-960 -880)`}
        >
          有限オートマトン ＋ スタック ＝ <tspan fill={RED}>PDA</tspan>
        </text>
      </svg>
    </Paper>
  );
};

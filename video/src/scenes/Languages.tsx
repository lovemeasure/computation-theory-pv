import React from 'react';
import {AbsoluteFill, Easing, interpolate} from 'remotion';
import {AC_GREEN, Caption, ClassLabel, Stamp} from '../components/Labels';
import {Dim, Panel, Sup} from '../components/Panel';
import {Pt, b, clamp, decay, decayAny, hash, lerp, prog} from '../lib/anim';
import {BEAT_FRAMES, HEIGHT, WIDTH, frameToBeat, range} from '../lib/beats';
import {LABEL, MONO, SERIF} from '../lib/fonts';
import {Arrow, StateCircle, Token, enterToken, loopEdge, pairEdge, pointOn} from './Automata';
import {Paper} from '../components/World';
import {BLACK, INK, PAPER, RED} from '../lib/palette';
import {useShakeFrame} from '../lib/shutter';

// Parts of the automata world written for the 3:48 version. Times are 3:48-version PV beats;
// the 4:00 version places them with a shift (see PV.tsx).
//  110–118 the pumping lemma on a regular language: pumping keeps you inside
//  126–129 the crack: 0^n 1^n is not regular
//  145–158 even palindromes: the middle must be guessed (not deterministic)
//  161–188 looking back: DFA fails 0^n 1^n → a stack, PDA; the stack fails on 0^n 1^n 2^n; the stack tips over into a tape;
//          tapes fill the screen


// ---------- the pumping lemma, on a regular language ----------

const PS: Pt[] = [
  {x: 700, y: 520},
  {x: 1220, y: 520},
];
const PUMP_EDGES = [
  {geom: loopEdge(PS[0], 78), label: '0'},
  {geom: pairEdge(PS[0], PS[1], 0, 82, 88), label: '1'},
  {geom: loopEdge(PS[1], 78), label: '1'},
];

export const NormalPump: React.FC<{frame: number}> = ({frame}) => {
  // y = "0" is the loop; x y^i z stays in 0*1* for every i.
  const i = Math.max(1, Math.min(9, 1 + Math.floor((frame - b(111.5)) / BEAT_FRAMES)));
  const loopT = ((frame - b(111.5)) / BEAT_FRAMES) % 1;
  const w = `0${'0'.repeat(i)}11`;
  return (
    <Paper>
      <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute'}}>
        <Arrow
          geom={{
            pts: [
              {x: 420, y: 520},
              {x: 520, y: 520},
              {x: 618, y: 520},
            ],
            label: {x: 0, y: 0},
          }}
          p={prog(frame, 110, 110.5)}
        />
        {PUMP_EDGES.map((e, k) => (
          <Arrow key={k} geom={e.geom} p={prog(frame, 110.2 + k * 0.2, 110.8 + k * 0.2)} label={e.label} color={k === 0 ? RED : INK} width={k === 0 ? 6 : 4} />
        ))}
        {PS.map((s, k) => (
          <StateCircle key={k} at={s} p={prog(frame, 110 + k * 0.3, 110.6 + k * 0.3)} accept active={0} />
        ))}
        {frame >= b(111.5) ? <Token at={pointOn(PUMP_EDGES[0].geom.pts, loopT)} /> : frame >= b(110.5) ? enterToken(frame, 110.5, 111.5, [{x: 420, y: 520}, PS[0], PUMP_EDGES[0].geom.pts[0]]) : null}
        <g transform={`translate(${WIDTH / 2}, 820)`}>
          {w.split('').map((c, k) => {
            const isY = k >= 1 && k <= i;
            const x = (k - (w.length - 1) / 2) * 76;
            return (
              <g key={k} transform={`translate(${x}, 0)`}>
                <rect x={-34} y={-34} width={68} height={68} fill={isY ? RED : PAPER} stroke={INK} strokeWidth={3} />
                <text y={16} textAnchor="middle" fontFamily={MONO} fontSize={44} fill={isY ? PAPER : INK}>
                  {c}
                </text>
              </g>
            );
          })}
        </g>
      </svg>
      <Stamp
        frame={frame}
        at={111.5}
        until={115.5} // a beat after the 鳩の巣論法 label (until 114.5) is gone
        text="ACCEPT"
        sub={`ループ ${i} 周でも、まだ言語の中`}
        color={AC_GREEN}
        bg={PAPER}
        x={1620}
        y={300}
        size={46}
        bump={decayAny(frame, [112.5, 113.5], 5) * 0.22}
      />
      {/* why a long input must go round a loop: more letters than states */}
      <ClassLabel frame={frame} at={111.5} until={114.5} top name="鳩の巣論法" kind="METHOD" cls="PIGEONHOLE PRINCIPLE" color={INK} accent={RED} />
      <Caption frame={frame} at={112} until={114} x={960} y={960} color={INK} size={36}>
        十分に長い文字列を受理するなら、ループ部分を任意回繰り返しても受理する
      </Caption>
      <Caption frame={frame} at={114} until={118} x={960} y={690} color={RED} size={56} weight={700}>
        では、0ⁿ1ⁿ は？
      </Caption>
      <Panel
        frame={frame}
        theme="light"
        rows={[
          {k: 'OBJECT', v: <>ポンピング補題</>, at: 110},
          {
            k: 'LANGUAGE',
            v: (
              <>
                0<Sup>*</Sup>1<Sup>*</Sup> <Dim theme="light">（0 が並んだあとに 1 が並ぶ）</Dim>
              </>
            ),
            at: 110.5,
          },
        ]}
      />
    </Paper>
  );
};

// ---------- the crack: 0^n 1^n is not regular ----------

// The screen full of wrong ACCEPTs cracks from one point on 126, then falls apart in shards; behind it, the verdict.
const IMPACT = {x: 960, y: 450};
const SHARDS = 9;
const crackAngle = (k: number) => (k / SHARDS) * Math.PI * 2 + (hash(k * 2.3) - 0.5) * 0.45;
// a jagged line from the impact point to far off screen
const crackLine = (k: number): Pt[] =>
  range(0, 12).map((j) => {
    const r = j === 0 ? 0 : 40 + j * j * 22;
    const a = crackAngle(k) + (j === 0 ? 0 : (hash(k * 13.1 + j) - 0.5) * 0.22);
    return {x: IMPACT.x + Math.cos(a) * r, y: IMPACT.y + Math.sin(a) * r};
  });
const CRACKS = range(0, SHARDS).map(crackLine);
// short side branches off each crack
const BRANCHES = range(0, SHARDS).flatMap((k) =>
  range(2, 7).map((j) => {
    const from = CRACKS[k][j];
    const a = crackAngle(k) + (hash(k * 7 + j) > 0.5 ? 1 : -1) * (0.5 + hash(k * 3 + j) * 0.5);
    const len = 50 + hash(k * 5 + j) * 110;
    const mid = {x: from.x + Math.cos(a) * len * 0.5 + (hash(k + j * 9) - 0.5) * 20, y: from.y + Math.sin(a) * len * 0.5};
    return [from, mid, {x: from.x + Math.cos(a) * len, y: from.y + Math.sin(a) * len}];
  }),
);
const SHATTER = 126.5;

// Behind the glass, faintly: the strings of 0^n 1^n, in boxes like the table of Σ* at the start, filling the page.
const NN_BOXES = (() => {
  const out: {s: string; x: number; y: number; w: number}[] = [];
  let x = 60;
  let y = 110;
  for (let n = 1; y < 1000; n++) {
    const s = '0'.repeat(n) + '1'.repeat(n);
    const w = s.length * 21.6 + 32;
    if (x + w > WIDTH - 60) {
      x = 60;
      y += 84;
      if (y >= 1000) break;
    }
    out.push({s, x, y, w});
    x += w + 16;
  }
  return out;
})();

export const Crack: React.FC<{frame: number; children: React.ReactNode}> = ({frame, children}) => {
  const jf = useShakeFrame(frame);
  const grow = prog(frame, 126, 126.3, Easing.out(Easing.cubic));
  const shake = decay(frame, 126, 6) * 26;
  const t = Math.max(0, (frame - b(SHATTER)) / BEAT_FRAMES);
  const pts = (p: Pt[]) => p.map((q) => `${q.x}px ${q.y}px`).join(', ');
  return (
    <AbsoluteFill style={{backgroundColor: PAPER}}>
      <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute'}}>
        {NN_BOXES.map((q, k) => {
          const t = prog(frame, SHATTER + 0.25 + k * 0.03, SHATTER + 0.6 + k * 0.03);
          if (t <= 0) return null;
          return (
            <g key={k} opacity={0.13 * t}>
              <rect x={q.x} y={q.y - 30} width={q.w} height={60} fill="none" stroke={INK} strokeWidth={3} />
              <text x={q.x + q.w / 2} y={q.y + 12} textAnchor="middle" fontFamily={MONO} fontSize={36} fill={INK}>
                {q.s}
              </text>
            </g>
          );
        })}
      </svg>
      <Panel
        frame={frame}
        theme="light"
        rows={[
          {k: 'OBJECT', v: <>非正規言語</>, at: SHATTER + 0.5},
          {k: 'EXAMPLE', v: <>0<Sup>n</Sup>1<Sup>n</Sup> <Dim theme="light">（0 と 1 が同じ個数）</Dim></>, at: SHATTER + 0.75},
          {k: 'REASON', v: <>有限の記憶では n を数えきれない</>, at: SHATTER + 1},
        ]}
      />
      {/* behind the glass: the verdict, in the middle of the screen */}
      <ClassLabel
        frame={frame}
        at={SHATTER + 0.5}
        until={129}
        big
        y={460}
        name={
          <>
            {'{'}0<sup style={{fontSize: '0.5em'}}>n</sup>1<sup style={{fontSize: '0.5em'}}>n</sup>
            {'}'}
          </>
        }
        cls="NON-REGULAR"
        color={INK}
        accent={RED}
        bg="rgba(243,242,238,0.92)"
      />
      <Caption frame={frame} at={127.5} until={129} x={960} y={670} color={INK} size={60} weight={700}>
        {/* the paper shows through the faint boxes behind */}
        <span style={{background: 'rgba(243,242,238,0.92)', padding: '4px 28px'}}>
          正規言語ではない言語が<span style={{color: RED}}>存在する</span>
        </span>
      </Caption>
      {/* the glass: one copy of the frozen screen per shard, each clipped to its wedge */}
      <AbsoluteFill style={{transform: `translate(${(hash(jf) - 0.5) * shake}px, ${(hash(jf + 3) - 0.5) * shake}px)`}}>
        {range(0, SHARDS).map((k) => {
          const a = CRACKS[k];
          const c = CRACKS[(k + 1) % SHARDS];
          const mid = (crackAngle(k) + crackAngle((k + 1) % SHARDS) + (k === SHARDS - 1 ? Math.PI * 2 : 0)) / 2;
          // the shards are gone within a beat, before the verdict comes forward
          const delay = hash(k * 4.7) * 0.2;
          const u = Math.max(0, t - delay);
          const dx = Math.cos(mid) * u * 420;
          const dy = Math.sin(mid) * u * 260 + u * u * 2200;
          const rot = (hash(k * 9.3) - 0.5) * u * 90;
          const o = 1 - Math.min(1, u / 0.8);
          if (o <= 0) return null;
          return (
            <AbsoluteFill
              key={k}
              style={{
                clipPath: `polygon(${pts([...a, ...[...c].reverse()])})`,
                transformOrigin: `${IMPACT.x + Math.cos(mid) * 300}px ${IMPACT.y + Math.sin(mid) * 300}px`,
                transform: `translate(${dx}px, ${dy}px) rotate(${rot}deg)`,
                opacity: o,
              }}
            >
              {children}
            </AbsoluteFill>
          );
        })}
        {/* the cracks themselves: dark lines with a light edge, while the glass still holds */}
        <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute', opacity: 1 - prog(frame, SHATTER, SHATTER + 0.25)}}>
          {[...CRACKS, ...BRANCHES].map((p, k) => {
            const n = Math.max(2, Math.ceil(p.length * grow));
            const d = p
              .slice(0, n)
              .map((q) => `${q.x},${q.y}`)
              .join(' ');
            return (
              <g key={k}>
                <polyline points={d} fill="none" stroke="#ffffff" strokeWidth={k < SHARDS ? 9 : 5} opacity={0.8} />
                <polyline points={d} fill="none" stroke={INK} strokeWidth={k < SHARDS ? 4 : 2.5} />
              </g>
            );
          })}
        </svg>
      </AbsoluteFill>
      <AbsoluteFill style={{backgroundColor: '#fff', opacity: decay(frame, 126, 4) * 0.6, pointerEvents: 'none'}} />
    </AbsoluteFill>
  );
};

// ---------- even palindromes: guess the middle ----------

const PAL = '011110';
const IRIS_FROM = 154; // scene beats (PV 193); the next scene starts on 156 (PV 195)
const IRIS_TO = 156;
const DIVE = {x: WIDTH / 2, y: 640}; // the empty stack of the middle copy

const GUESSES = [1, 2, 3, 4, 5];
const simPal = (g: number) => {
  // push the first g symbols, then pop matching symbols; returns per-step stacks and failure step
  const stacks: string[][] = [[]];
  let st: string[] = [];
  let fail = -1;
  for (let k = 0; k < PAL.length; k++) {
    const c = PAL[k];
    if (k < g) st = [...st, c];
    else if (st.length && st[st.length - 1] === c) st = st.slice(0, -1);
    else if (fail < 0) fail = k;
    stacks.push(st);
  }
  const ok = fail < 0 && st.length === 0;
  return {stacks, fail, ok};
};

export const Palindrome: React.FC<{frame: number}> = ({frame}) => {
  // one symbol every half beat, so each step lands on the grid
  const step = Math.max(0, Math.min(PAL.length, Math.floor((frame - b(147)) / (BEAT_FRAMES * 0.5)) + 1));
  const running = frame >= b(147);
  const done = frame >= b(147) + PAL.length * BEAT_FRAMES * 0.5;
  const split = prog(frame, 146, 147, Easing.out(Easing.back(1.4)));
  // the build before the chorus: the page slowly closes in, then rings sweep it away from the centre
  // the camera dives into the empty stack of the copy that guessed right
  const push = Math.exp(Math.log(4) * prog(frame, 151, IRIS_TO, Easing.in(Easing.cubic)));
  // the rings speed up less steeply, and the next scene takes over their motion (PV.tsx), so the cut does not jolt
  const iris = (from: number) => interpolate(frame, [b(from), b(IRIS_TO)], [0, 1180], {...clamp, easing: Easing.in(Easing.quad)});
  return (
    <Paper>
      <AbsoluteFill style={{transform: `scale(${push})`, transformOrigin: `${DIVE.x}px ${DIVE.y}px`}}>
      <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute'}}>
        <g transform={`translate(${WIDTH / 2}, 300)`}>
          {PAL.split('').map((c, k) => (
            <g key={k} transform={`translate(${(k - 2.5) * 86}, 0)`}>
              <rect x={-38} y={-38} width={76} height={76} fill={running && k === step - 1 ? INK : PAPER} stroke={INK} strokeWidth={3} />
              <text y={16} textAnchor="middle" fontFamily={MONO} fontSize={46} fill={running && k === step - 1 ? PAPER : INK}>
                {c}
              </text>
            </g>
          ))}
        </g>
        {GUESSES.map((g, i) => {
          const sim = simPal(g);
          const x = 360 + i * 300;
          const s = sim.stacks[Math.min(step, sim.stacks.length - 1)];
          const failed = sim.fail >= 0 && step > sim.fail;
          const o = split * (failed ? 0.25 : 1);
          return (
            <g key={g} opacity={o} transform={`translate(${x}, 0)`}>
              {/* where this copy thinks the middle is */}
              <line x1={(g - 3) * 86 + WIDTH / 2 - x} y1={346} x2={(g - 3) * 86 + WIDTH / 2 - x} y2={372} stroke={RED} strokeWidth={5} />
              {/* the copy's guess: first half | second half; a red ✗ replaces it when the guess fails */}
              {failed ? (
                <text y={440} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={64} fill={RED}>
                  ✗
                </text>
              ) : (
                <text y={430} textAnchor="middle" fontFamily={MONO} fontSize={34} fill={INK}>
                  {PAL.slice(0, g)}|{PAL.slice(g)}
                </text>
              )}
              <path d="M-70,470 L-70,800 L70,800 L70,470" fill="none" stroke={INK} strokeWidth={4} />
              {s.map((c, k) => (
                <g key={k} transform={`translate(-60, ${800 - (k + 1) * 52})`}>
                  <rect width={120} height={46} fill={INK} />
                  <text x={60} y={34} textAnchor="middle" fontFamily={MONO} fontSize={30} fill={PAPER}>
                    {c}
                  </text>
                </g>
              ))}
              {done && sim.ok ? (
                <text y={860} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={44} fill={AC_GREEN}>
                  ACCEPT
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
      <Panel
        frame={frame}
        theme="light"
        rows={[
          {
            k: 'LANGUAGE',
            v: (
              <>
                w w<Sup>R</Sup> <Dim theme="light">（偶数長の回文）</Dim>
              </>
            ),
            at: 145,
          },
          {k: 'PROBLEM', v: <>読み終わるまで真ん中がわからない</>, at: 145.5},
          {k: 'METHOD', v: <>複製して、今が「真ん中」かを同時に試す</>, at: 146.5},
        ]}
      />
      <Caption frame={frame} at={151} until={156} x={960} y={1010} color={INK} size={36} weight={700}>
        複製なし（決定性）では判定できない → 決定性CFL ⊊ CFL
      </Caption>
      <ClassLabel
        frame={frame}
        at={150.5}
        until={156}
        top
        name={
          <>
            w w<sup style={{fontSize: '0.5em'}}>R</sup>
          </>
        }
        cls="NOT DETERMINISTIC"
        color={INK}
        accent={RED}
      />
      </AbsoluteFill>
      {/* a red ring, then an ink ring with the clean page inside it, cover the screen by the next scene */}
      <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute'}}>
        {[
          {from: IRIS_FROM, color: RED, fill: 'none'},
          {from: IRIS_FROM + 0.5, color: INK, fill: PAPER},
        ].map((r, k) => {
          const rad = iris(r.from);
          return rad > 0 ? <circle key={k} cx={DIVE.x} cy={DIVE.y} r={rad} fill={r.fill} stroke={r.color} strokeWidth={14} /> : null;
        })}
      </svg>
    </Paper>
  );
};

// ---------- DFA ⊂ PDA; the stack fails on 0^n 1^n 2^n; the stack becomes a tape ----------

const W2 = '000111';
const W3 = '001122';
// Scene beats (PV = scene + 34).
const DFA_READ = 161.5; // looking back: the DFA reads 0^n 1^n (a symbol every quarter beat) and cannot count it
const SPROUT = 164; // a stack grows on it: the PDA
const RUN = 166; // the PDA reads 0^n 1^n 2^n, a symbol every half beat
const RECAP_LABEL_X = 1410; // the two class labels of the recap share their left edge
const CLEAR = 171; // everything but the (empty) stack fades; the stack moves to the centre
const TIP = 172.75; // the stack topples over its bottom-right corner and lands on 173.75: its open end faces right
const LAND = 173.75;
const EXTEND = 174; // it runs off to the right, ruled into cells
const OPEN_LEFT = 177; // past its bottom (which stays), the cells run off to the left too
const SWARM = 180; // tapes come in from every direction, faster and faster
const COVER = 188; // the hit: the screen is all tape (PV 222)

// The stack, in its own frame: open at the top (-y), 160 wide, 400 deep.
const SW = 160;
const SD = 400;
const TCELL = 160;
// Where the tape lies (its centre); the stack stands on the same ground, so it falls into this place. Low enough
// that the standing stack (and its corner, rising as it tips) stays clear of the caption above.
const FLAT = {x: WIDTH / 2, y: 680};
// The corner it pivots on: the bottom-right of the standing stack, the bottom-left of the lying one.
const PIVOT = {x: FLAT.x - SD / 2, y: FLAT.y + SW / 2};

// Toppling under gravity: the angle from upright follows θ'' = k sin θ from a slight lean, so it starts slowly and
// falls faster and faster; it lands on 90°, then bounces twice, a little.
const FALL = (() => {
  const out: number[] = [];
  let th = 0.06;
  let w = 0;
  const dt = 0.001;
  while (th < Math.PI / 2) {
    out.push(th);
    w += Math.sin(th) * dt;
    th += w * dt;
  }
  return out.map((x) => (x * 180) / Math.PI);
})();
const fallAngle = (frame: number) => {
  const beat = frameToBeat(frame);
  if (beat < TIP) return 0;
  if (beat < LAND) return FALL[Math.floor(((beat - TIP) / (LAND - TIP)) * (FALL.length - 1))];
  // rebounds: 6°, then 1.5°, each a half sine, over by the time it starts to run (EXTEND)
  const s = beat - LAND;
  if (s < 0.15) return 90 - 6 * Math.sin((s / 0.15) * Math.PI);
  if (s < 0.25) return 90 - 1.5 * Math.sin(((s - 0.15) / 0.1) * Math.PI);
  return 90;
};

// Tapes rushing in: each crosses the screen at its own angle, arriving sooner and sooner.
const SWARM_N = 22;
const SWARM_TAPES = range(0, SWARM_N).map((k) => ({
  at: SWARM + (COVER - SWARM - 0.5) * Math.sqrt(k / SWARM_N),
  angle: hash(k * 3.3) * Math.PI,
  off: (hash(k * 5.7) - 0.5) * 1100,
  from: hash(k * 7.1) > 0.5 ? 1 : -1,
}));

// Then the last gaps are closed: horizontal tapes, one per row of the screen, slam in from alternate sides.
const FILL_ROWS = range(0, Math.ceil(HEIGHT / TCELL) + 1).map((j) => ({
  at: COVER - 3 + j * 0.25,
  y: TCELL / 2 + j * TCELL - 40,
  from: j % 2 ? 1 : -1,
}));

const TapeStrip: React.FC<{len: number; seed: number}> = ({len, seed}) => (
  <g>
    <rect x={-len / 2} y={-TCELL / 2} width={len} height={TCELL} fill={PAPER} stroke={INK} strokeWidth={6} />
    {range(0, Math.ceil(len / TCELL)).map((j) => {
      const x = -len / 2 + j * TCELL;
      const sym = hash(seed * 31 + j * 1.7);
      return (
        <g key={j}>
          <line x1={x} x2={x} y1={-TCELL / 2} y2={TCELL / 2} stroke={INK} strokeWidth={5} />
          {sym < 0.6 ? (
            <text x={x + TCELL / 2} y={30} textAnchor="middle" fontFamily={MONO} fontSize={84} fill={INK}>
              {sym < 0.3 ? '0' : '1'}
            </text>
          ) : null}
        </g>
      );
    })}
  </g>
);

export const StackLimit: React.FC<{frame: number}> = ({frame}) => {
  const jf = useShakeFrame(frame);
  const nest = prog(frame, SPROUT, SPROUT + 1, Easing.inOut(Easing.cubic));
  const dfaIdx = Math.min(W2.length, Math.floor((frame - b(DFA_READ)) / (BEAT_FRAMES * 0.25)));
  const dfaFail = frame >= b(DFA_READ + 1.5) && frame < b(SPROUT + 0.5);
  const k = Math.floor((frame - b(RUN)) / (BEAT_FRAMES * 0.5));
  const idx = Math.max(-1, Math.min(W3.length - 1, k));
  const word = frame >= b(SPROUT + 1) ? W3 : W2;
  const pdaFail = frame >= b(RUN + 2) && frame < b(CLEAR + 0.5);
  const cur = frame >= b(SPROUT + 1) ? idx : dfaIdx < W2.length ? dfaIdx : -1;
  // stack depth after each symbol: push on 0, pop on 1, then 2s find nothing to compare with
  const depthAt = (j: number) => {
    let d = 0;
    for (let q = 0; q <= j; q++) d += W3[q] === '0' ? 1 : W3[q] === '1' ? -1 : 0;
    return Math.max(0, d);
  };
  const depth = idx >= 0 ? depthAt(idx) : 0;
  const lost = idx >= 4;
  const clear = prog(frame, CLEAR, CLEAR + 0.75, Easing.inOut(Easing.cubic));
  const move = prog(frame, CLEAR + 0.5, CLEAR + 1.75, Easing.inOut(Easing.cubic));
  const tip = fallAngle(frame);
  const thud = decay(frame, LAND, 4);
  // how far the walls reach to the right / left of the centre, and how many cell lines are ruled
  const right = interpolate(frame, [b(EXTEND), b(EXTEND + 2)], [SD / 2, 1300], {...clamp, easing: Easing.in(Easing.quad)});
  const left = interpolate(frame, [b(OPEN_LEFT), b(OPEN_LEFT + 1.5)], [SD / 2, 1300], {...clamp, easing: Easing.in(Easing.quad)});
  const bottomHit = decay(frame, OPEN_LEFT, 6);
  const head = prog(frame, 177.5, 178, Easing.out(Easing.back(1.6)));
  const cover = prog(frame, COVER - 1.5, COVER, Easing.in(Easing.cubic));
  // the stack's centre: from its place in the PDA box to where it stands, just left of the middle
  const cx = lerp(1370, PIVOT.x - SW / 2, move);
  const cy = lerp(560, PIVOT.y - SD / 2, move);
  const flat = frame >= b(EXTEND);
  return (
    <Paper>
      <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute'}}>
        <g opacity={1 - clear}>
          {/* PDA box with its stack; the DFA sits inside it */}
          <rect x={360} y={250} width={1200} height={560} rx={30} fill="none" stroke={INK} strokeWidth={5} opacity={nest} />
          <text x={400} y={310} fontFamily={LABEL} fontWeight={700} fontSize={40} fill={INK} opacity={nest}>
            PDA
          </text>
          <g transform={`translate(${lerp(960, 760, nest)}, 530) scale(${lerp(1.3, 0.9, nest)})`} opacity={prog(frame, 161, 161.5)}>
            {[-150, 0, 150].map((x, j) => (
              <circle key={j} cx={x} r={56} fill={PAPER} stroke={INK} strokeWidth={5} />
            ))}
            <circle cx={-150} r={44} fill="none" stroke={INK} strokeWidth={4} />
            <path d="M-94,0 L-56,0 M56,0 L94,0" stroke={INK} strokeWidth={4} />
            <text y={140} textAnchor="middle" fontFamily={LABEL} fontSize={32} fill={INK} opacity={1 - nest}>
              DFA：記憶は今の状態だけ
            </text>
            <text y={140} textAnchor="middle" fontFamily={LABEL} fontSize={32} fill={INK} opacity={nest}>
              有限オートマトン
            </text>
          </g>
          <g opacity={nest}>
            {range(0, depth).map((j) => (
              <g key={j} transform={`translate(1300, ${760 - (j + 1) * 62})`}>
                <rect width={140} height={54} fill={INK} />
                <text x={70} y={38} textAnchor="middle" fontFamily={MONO} fontSize={32} fill={PAPER}>
                  0
                </text>
              </g>
            ))}
            {lost ? (
              <text x={1370} y={330} textAnchor="middle" fontFamily={LABEL} fontWeight={700} fontSize={36} fill={INK}>
                スタックが空に
              </text>
            ) : null}
          </g>
          <g transform={`translate(${WIDTH / 2}, 875)`} opacity={prog(frame, 161, 161.5)}>
            {word.split('').map((c, j) => (
              <g key={j} transform={`translate(${(j - 2.5) * 86}, 0)`}>
                <rect x={-38} y={-38} width={76} height={76} fill={j === cur ? (lost ? RED : INK) : PAPER} stroke={INK} strokeWidth={3} />
                <text y={16} textAnchor="middle" fontFamily={MONO} fontSize={46} fill={j === cur ? PAPER : INK}>
                  {c}
                </text>
              </g>
            ))}
            {/* the DFA cannot count the 0s: a red cross over 0^n 1^n */}
            {dfaFail || pdaFail ? (
              <g transform={`translate(358, -4) scale(${1 + decay(frame, dfaFail ? DFA_READ + 1.5 : RUN + 2, 5) * 0.4})`}>
                <text y={30} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={84} fill={RED}>
                  ✗
                </text>
              </g>
            ) : null}
          </g>
        </g>
        {/* the stack itself: stays, moves to the centre, tips over, and becomes a tape */}
        {!flat ? (
          <g transform={`rotate(${tip}, ${PIVOT.x}, ${PIVOT.y}) translate(${cx}, ${cy}) scale(${lerp(nest * 0.95 + 0.05, 1, move)})`} opacity={nest}>
            <path d={`M${-SW / 2},${-SD / 2} L${-SW / 2},${SD / 2} L${SW / 2},${SD / 2} L${SW / 2},${-SD / 2}`} fill="none" stroke={INK} strokeWidth={5 + move * 1} />
          </g>
        ) : (
          <g transform={`translate(${FLAT.x}, ${FLAT.y + (hash(jf) - 0.5) * thud * 10})`}>
            {/* ruled cells, from the old bottom outwards: each is cut in from the top as the walls pass it */}
            {range(-9, 10).map((j) => {
              const x = -SD / 2 + j * TCELL;
              if (j === 0) return null;
              // the two cells inside the old stack are not passed by the walls: they are cut in one after the other
              // once it has landed, just ahead of the walls
              const passed =
                j > 0 && x < SD / 2 ? interpolate(frame, [b(EXTEND + 0.25 * j), b(EXTEND + 0.25 * j + 0.5)], [0, TCELL * 0.9], clamp) : j > 0 ? right - x : left + x;
              const cut = Easing.out(Easing.cubic)(Math.min(1, Math.max(0, passed / (TCELL * 0.9))));
              if (cut <= 0) return null;
              return <line key={j} x1={x} x2={x} y1={-SW / 2} y2={-SW / 2 + SW * cut} stroke={INK} strokeWidth={5} />;
            })}
            <line x1={-left} x2={right} y1={-SW / 2} y2={-SW / 2} stroke={INK} strokeWidth={6} />
            <line x1={-left} x2={right} y1={SW / 2} y2={SW / 2} stroke={INK} strokeWidth={6} />
            {/* the old bottom of the stack stays, as one wall among the cells; the tape grows on past it to the left */}
            <line x1={-SD / 2} x2={-SD / 2} y1={-SW / 2} y2={SW / 2} stroke={INK} strokeWidth={6 + bottomHit * 6} />
            {head > 0 ? (
              <g transform={`translate(${-SD / 2 + TCELL * 1.5}, ${-SW / 2 - 14}) scale(${head})`}>
                <polygon points="-30,-44 30,-44 0,0" fill={RED} />
              </g>
            ) : null}
          </g>
        )}
        {/* then tapes pour in from everywhere until nothing else is left */}
        {SWARM_TAPES.map((t, k) => {
          const u = prog(frame, t.at, t.at + 0.6, Easing.out(Easing.cubic));
          if (u <= 0) return null;
          const dx = Math.cos(t.angle);
          const dy = Math.sin(t.angle);
          const slideIn = (1 - u) * 2600 * t.from;
          const x = WIDTH / 2 - dy * t.off + dx * slideIn;
          const y = 540 + dx * t.off + dy * slideIn;
          return (
            <g key={k} transform={`translate(${x}, ${y}) rotate(${(t.angle * 180) / Math.PI})`}>
              <TapeStrip len={3200} seed={k} />
            </g>
          );
        })}
        {FILL_ROWS.map((r, j) => {
          const u = prog(frame, r.at, r.at + 0.4, Easing.out(Easing.cubic));
          if (u <= 0) return null;
          return (
            <g key={`f${j}`} transform={`translate(${WIDTH / 2 + (1 - u) * 3400 * r.from}, ${r.y})`}>
              <TapeStrip len={3200} seed={100 + j} />
            </g>
          );
        })}
      </svg>
      <Caption frame={frame} at={DFA_READ} until={SPROUT} x={960} y={190} color={INK} size={40} weight={700}>
        DFA は有限の記憶しかできない
      </Caption>
      <Caption frame={frame} at={SPROUT} until={RUN - 0.5} x={960} y={190} color={INK} size={40} weight={700}>
        PDA は1本のスタックを使い無限に記憶する
      </Caption>
      <Caption frame={frame} at={RUN - 0.5} until={CLEAR} x={960} y={190} color={RED} size={56} weight={700}>
        では、0ⁿ1ⁿ2ⁿ は？
      </Caption>
      {/* the DFA's failure is named, as the PDA's will be */}
      <ClassLabel
        frame={frame}
        at={DFA_READ + 1.5}
        until={SPROUT + 0.5}
        name={
          <>
            {'{'}0<sup style={{fontSize: '0.5em'}}>n</sup>1<sup style={{fontSize: '0.5em'}}>n</sup>
            {'}'}
          </>
        }
        cls="NON-REGULAR"
        color={INK}
        accent={RED}
        left={RECAP_LABEL_X}
      />
      <ClassLabel
        frame={frame}
        at={RUN + 2}
        until={CLEAR + 0.5}
        name={
          <>
            {'{'}0<sup style={{fontSize: '0.5em'}}>n</sup>1<sup style={{fontSize: '0.5em'}}>n</sup>2<sup style={{fontSize: '0.5em'}}>n</sup>
            {'}'}
          </>
        }
        cls="NOT CONTEXT-FREE"
        color={INK}
        accent={RED}
        left={RECAP_LABEL_X}
      />
      <Caption frame={frame} at={CLEAR + 1} until={EXTEND + 2.5} x={960} y={250} color={INK} size={52} weight={700}>
        スタック1本では足りない。もっと自由な記憶を――
      </Caption>
      <Caption frame={frame} at={177.5} until={SWARM + 1} x={960} y={860} color={RED} size={48} weight={700}>
        どこでも読めて、どこにでも書ける、無限のテープ
      </Caption>
      {/* the counterpart of the intro's 「まずは、いちばん単純な機械から。」 */}
      {[
        {at: 182, text: '道具は揃った', y: 440, size: 80},
        {at: 184, text: '次は、いちばん強い機械', y: 600, size: 80, red: true},
      ].map((c) =>
        frame >= b(c.at) ? (
          <div
            key={c.at}
            style={{
              position: 'absolute',
              left: 960,
              top: c.y,
              transform: `translate(-50%, -50%) scale(${1 + decay(frame, c.at, 6) * 0.08})`,
              opacity: prog(frame, c.at, c.at + 0.25) * (1 - prog(frame, COVER - 0.75, COVER - 0.25)),
              padding: '8px 40px',
              background: PAPER,
              border: `6px solid ${c.red ? RED : INK}`,
              fontFamily: LABEL,
              fontWeight: 700,
              fontSize: c.size,
              color: c.red ? RED : INK,
              whiteSpace: 'nowrap',
            }}
          >
            {c.text}
          </div>
        ) : null,
      )}
      <AbsoluteFill style={{backgroundColor: BLACK, opacity: cover, pointerEvents: 'none'}} />
    </Paper>
  );
};

// ---------- theorem: PDA = CFG (PV beats 180–184) ----------

// A machine and a grammar, two faces of the same class: arrows both ways, then the equation lands.
export const PdaCfgTheorem: React.FC<{frame: number}> = ({frame}) => {
  const enter = prog(frame, 180, 180.6, Easing.out(Easing.back(1.4)));
  const right = prog(frame, 180.5, 181.25, Easing.out(Easing.cubic));
  const left = prog(frame, 181, 181.75, Easing.out(Easing.cubic));
  const eq = prog(frame, 182, 182.3, Easing.out(Easing.back(2.2)));
  const hit = decay(frame, 182, 8);
  const out = prog(frame, 183.6, 184);
  const PX = 470;
  const CX = 1450;
  const Y = 440;
  // a small parse tree: E → E + T, E → T → a, T → a
  const tree: {x: number; y: number; s: string; leaf?: boolean; p?: number}[] = [
    {x: 0, y: -120, s: 'E'},
    {x: -110, y: -10, s: 'E', p: 0},
    {x: 0, y: -10, s: '+', leaf: true, p: 0},
    {x: 110, y: -10, s: 'T', p: 0},
    {x: -110, y: 100, s: 'a', leaf: true, p: 1},
    {x: 110, y: 100, s: 'a', leaf: true, p: 3},
  ];
  const arrow = (y: number, p: number, dir: 1 | -1) => {
    const x0 = dir === 1 ? 720 : 1200;
    const x1 = lerp(x0, dir === 1 ? 1180 : 740, p);
    return (
      <g opacity={p > 0 ? 1 : 0}>
        <line x1={x0} y1={y} x2={x1} y2={y} stroke={RED} strokeWidth={8} />
        <polygon points={`${x1 + dir * 26},${y} ${x1 - dir * 4},${y - 18} ${x1 - dir * 4},${y + 18}`} fill={RED} />
      </g>
    );
  };
  return (
    <Paper>
      <AbsoluteFill style={{opacity: 1 - out}}>
        <Panel
          frame={frame}
          theme="light"
          rows={[
            {k: 'OBJECT', v: <>CFL <Dim theme="light">／ 文脈自由言語</Dim></>, at: 180},
            {k: 'DEFINITION', v: <>文脈自由文法で生成できる言語</>, at: 180.25},
          ]}
        />
        <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute'}}>
          {/* the machine: states and a stack */}
          <g transform={`translate(${PX}, ${Y}) scale(${enter})`}>
            {[-150, -30].map((x, j) => (
              <circle key={j} cx={x} r={50} fill={PAPER} stroke={INK} strokeWidth={5} />
            ))}
            <circle cx={-30} r={38} fill="none" stroke={INK} strokeWidth={4} />
            <path d="M-100,0 L-80,0" stroke={INK} strokeWidth={4} />
            <path d="M70,-110 L70,110 L190,110 L190,-110" fill="none" stroke={INK} strokeWidth={5} />
            {[0, 1, 2].map((k) => (
              <rect key={k} x={80} y={100 - (k + 1) * 46} width={100} height={38} fill={INK} />
            ))}
            <text y={210} textAnchor="middle" fontFamily={LABEL} fontWeight={700} fontSize={56} fill={INK}>
              PDA
            </text>
            <text y={262} textAnchor="middle" fontFamily={LABEL} fontSize={32} fill="#6d6d6d">
              機械：スタックを読む
            </text>
          </g>
          {/* the grammar: a parse tree */}
          <g transform={`translate(${CX}, ${Y}) scale(${enter})`}>
            {tree.map((n, i) => (n.p !== undefined ? <line key={`l${i}`} x1={tree[n.p].x} y1={tree[n.p].y + 30} x2={n.x} y2={n.y - 30} stroke={INK} strokeWidth={3} /> : null))}
            {tree.map((n, i) => (
              <g key={i} transform={`translate(${n.x}, ${n.y})`}>
                {n.leaf ? <rect x={-30} y={-30} width={60} height={60} fill={PAPER} stroke={INK} strokeWidth={3} /> : <circle r={30} fill={PAPER} stroke={INK} strokeWidth={3} />}
                <text y={14} textAnchor="middle" fontFamily={n.leaf ? MONO : SERIF} fontStyle={n.leaf ? 'normal' : 'italic'} fontSize={38} fill={INK}>
                  {n.s}
                </text>
              </g>
            ))}
            <text y={210} textAnchor="middle" fontFamily={LABEL} fontWeight={700} fontSize={56} fill={INK}>
              CFG
            </text>
            <text y={262} textAnchor="middle" fontFamily={LABEL} fontSize={32} fill="#6d6d6d">
              文法：規則からの生成
            </text>
          </g>
          {arrow(Y - 50, right, 1)}
          {arrow(Y + 50, left, -1)}
          <text x={960} y={Y - 80} textAnchor="middle" fontFamily={LABEL} fontSize={30} fill={INK} opacity={right}>
            機械を、文法に書き直せる
          </text>
          <text x={960} y={Y + 110} textAnchor="middle" fontFamily={LABEL} fontSize={30} fill={INK} opacity={left}>
            文法から、機械を組み立てられる
          </text>
        </svg>
        {eq > 0 ? (
          <div
            style={{
              position: 'absolute',
              left: 960,
              top: 840,
              transform: `translate(-50%, -50%) scale(${eq * (1 + hit * 0.15)})`,
              fontFamily: LABEL,
              fontWeight: 700,
              fontSize: 120,
              color: INK,
              whiteSpace: 'nowrap',
              letterSpacing: '0.05em',
            }}
          >
            PDA <span style={{color: RED}}>＝</span> CFG
          </div>
        ) : null}
      </AbsoluteFill>
      {frame >= b(182) ? (
        <AbsoluteFill
          style={{
            background: `radial-gradient(circle at 960px 840px, rgba(224,48,63,0.32) 0px, rgba(224,48,63,0.12) ${lerp(80, 900, prog(frame, 182, 183, Easing.out(Easing.cubic)))}px, rgba(224,48,63,0) ${lerp(160, 1400, prog(frame, 182, 183, Easing.out(Easing.cubic)))}px)`,
            opacity: 1 - prog(frame, 182.5, 183.5),
            pointerEvents: 'none',
          }}
        />
      ) : null}
    </Paper>
  );
};

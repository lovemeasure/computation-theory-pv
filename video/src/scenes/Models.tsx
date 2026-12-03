import React from 'react';
import {AbsoluteFill, Easing, interpolate} from 'remotion';
import {AC_GREEN_DARK, Caption, ClassLabel} from '../components/Labels';
import {Dim, Panel} from '../components/Panel';
import {b, clamp, decay, hash, lerp, prog} from '../lib/anim';
import {BEAT_FRAMES, HEIGHT, WIDTH, frameToBeat, range} from '../lib/beats';
import {LABEL, MONO, SERIF, TITLE} from '../lib/fonts';
import {Dark} from '../components/World';
import {BLACK, CRED, DARK_DIM as DIMC, WHITE} from '../lib/palette';

// Models of computation for the 4:00 version (PV beats).
//  234–252 λ-calculus, recursive functions and a Turing machine compute 2 + 3 side by side (the question on top);
//          all three reach 5, then merge into one point (250)
//  250–270 「1936年」 (on 250, held for four beats); the Church–Turing thesis banged in the middle of the screen
//          on 254; every computer falls into it
//  270–296 the universal TM: a machine inside a cell of the tape, 16 levels deep, accelerating
//  296–306 Turing complete: things that can imitate it; the big hit on 306 lands on "this is the computer"



// ---------- three models compute 2 + 3 ----------

// All three move in the same steps; each step is one line of λ-calculus, one line of recursion,
// and one rule of the Turing machine.
const STEP_AT = [236, 238, 239, 240, 242, 244];

const LAMBDA = ['PLUS 2 3', '(λm n f x. m f (n f x)) 2 3', 'λf x. 2 f (3 f x)', 'λf x. 2 f (f (f (f x)))', 'λf x. f (f (f (f (f x))))'];
const RECURSIVE = ['add(2, 3)', 'S(add(2, 2))', 'S(S(add(2, 1)))', 'S(S(S(add(2, 0))))', 'S(S(S(2)))'];
// Unary addition on a tape: 11+111 → the + becomes 1 → erase the last 1.
// Each step shows one transition rule; the head then moves cell by cell, half a beat per cell.
const TM_STEPS: {rule: string; tape: string; heads: number[]}[] = [
  {rule: '', tape: '11+111_', heads: [0]},
  {rule: 'q₀, 1 → q₀, 1, 右', tape: '11+111_', heads: [1, 2]},
  {rule: 'q₀, + → q₀, 1, 右', tape: '111111_', heads: [3]},
  {rule: 'q₀, 1 → q₀, 1, 右', tape: '111111_', heads: [4, 5, 6]},
  {rule: 'q₀, ⊔ → q₁, ⊔, 左', tape: '111111_', heads: [5]},
  {rule: 'q₁, 1 → 停止, ⊔', tape: '11111__', heads: [5]},
];
const tmAt = (beat: number) => {
  const k = Math.max(0, STEP_AT.filter((x) => beat >= x).length - 1);
  const st = TM_STEPS[k];
  const moves = st.heads.filter((_, j) => beat >= STEP_AT[k] + j * 0.5).length;
  const head = moves > 0 ? st.heads[moves - 1] : TM_STEPS[Math.max(0, k - 1)].heads.slice(-1)[0];
  return {k, st, head};
};

const COLS = [
  {name: 'λ計算', who: 'チャーチ（1936）', rule: '関数に関数を渡すだけ'},
  {name: '帰納的関数', who: 'ゲーデル・クリーネ（1930年代）', rule: 'add(x, S(y)) = S(add(x, y))'},
  {name: 'チューリングマシン', who: 'チューリング（1936）', rule: '1の並びで数を表す：11 + 111'},
];
const COL_X = [340, 960, 1580];
const MERGE = 248.5;
const CARD_H = 640;
const FIVE_Y = 455; // the answer sits at the same height on every card, clear of the frame

export const ThreeModels: React.FC<{frame: number}> = ({frame}) => {
  const beat = frameToBeat(frame);
  const step = STEP_AT.filter((x) => beat >= x).length - 1;
  const merge = prog(frame, MERGE, 250, Easing.in(Easing.cubic));
  const done = step >= 5;
  const five = decay(frame, STEP_AT[5], 8);
  const tm = tmAt(beat);
  const ruleIn = prog(frame, STEP_AT[Math.max(0, tm.k)], STEP_AT[Math.max(0, tm.k)] + 0.4);
  return (
    <Dark>
      {COLS.map((c, i) => {
        const p = prog(frame, 234 + i * 0.5, 234.75 + i * 0.5, Easing.out(Easing.back(1.4)));
        if (p <= 0) return null;
        const x = lerp(COL_X[i], 960, merge);
        const lines = i === 0 ? LAMBDA : i === 1 ? RECURSIVE : null;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: x,
              top: 515, // a little high: room for the caption below
              width: 560,
              height: CARD_H,
              transform: `translate(-50%, -50%) scale(${p * (1 - merge * 0.9)})`,
              opacity: 1 - merge,
              border: `3px solid ${WHITE}`,
              background: BLACK,
              color: WHITE,
              fontFamily: LABEL,
              padding: '22px 26px',
              boxSizing: 'border-box',
            }}
          >
            <div style={{fontSize: 46, fontWeight: 700}}>{c.name}</div>
            <div style={{fontSize: 24, color: DIMC}}>{c.who}</div>
            <div style={{fontSize: 24, color: DIMC, marginTop: 6, fontFamily: `${MONO}, "Noto Sans JP"`}}>{c.rule}</div>
            {lines ? (
              <div style={{marginTop: 26, fontFamily: i === 0 ? SERIF : MONO, fontSize: 30, lineHeight: 1.75}}>
                {lines.map((l, k) =>
                  k > Math.min(step, 4) ? null : (
                    <div key={k} style={{color: k === step ? WHITE : DIMC, whiteSpace: 'nowrap'}}>
                      {k > 0 ? '→ ' : ''}
                      {l}
                    </div>
                  ),
                )}
              </div>
            ) : (
              <svg width={508} height={300} style={{position: 'absolute', left: 26, top: 170}}>
                {/* the rule in use rises out of the dark */}
                <text x={254} y={60} textAnchor="middle" fontFamily={`${MONO}, "Noto Sans JP"`} fontSize={34} fill={WHITE} opacity={ruleIn} transform={`translate(0 ${(1 - ruleIn) * 14})`}>
                  {tm.st.rule}
                </text>
                {(() => {
                  const cw = 64;
                  const x0 = 254 - (tm.st.tape.length * cw) / 2;
                  return (
                    <g>
                      {tm.st.tape.split('').map((ch, k) => (
                        <g key={k} transform={`translate(${x0 + k * cw}, 170)`}>
                          <rect width={cw - 6} height={cw - 6} fill={k === tm.head ? 'rgba(255,59,78,0.3)' : 'none'} stroke={WHITE} strokeWidth={3} />
                          <text x={(cw - 6) / 2} y={44} textAnchor="middle" fontFamily={MONO} fontSize={38} fill={ch === '+' ? CRED : WHITE}>
                            {ch === '_' ? '' : ch}
                          </text>
                        </g>
                      ))}
                      <polygon points={`${x0 + tm.head * cw + 29 - 16},134 ${x0 + tm.head * cw + 29 + 16},134 ${x0 + tm.head * cw + 29},160`} fill={CRED} />
                    </g>
                  );
                })()}
              </svg>
            )}
            {done ? (
              <div style={{position: 'absolute', left: 0, right: 0, top: FIVE_Y, textAlign: 'center', fontFamily: MONO, fontSize: 80, fontWeight: 700, color: CRED, transform: `scale(${1 + five * 0.3})`}}>
                {/* the 5 is in the middle of the box; the = hangs to its left */}
                <span style={{position: 'relative'}}>
                  <span style={{position: 'absolute', right: '100%', whiteSpace: 'pre'}}>{'= '}</span>5
                </span>
              </div>
            ) : null}
          </div>
        );
      })}
      {beat >= 246 && merge < 1
        ? [0, 1].map((i) => (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: lerp((COL_X[i] + COL_X[i + 1]) / 2, 960, merge),
                top: 515, // a little high: room for the caption below
                transform: `translate(-50%, -50%) scale(${1 - merge * 0.9})`,
                fontFamily: SERIF,
                fontSize: 90,
                color: CRED,
                opacity: prog(frame, 246, 246.4) * (1 - merge),
              }}
            >
              ≡
            </div>
          ))
        : null}
      {/* the question stays on top while they compute; then the conclusion takes its place */}
      <Caption frame={frame} at={234.5} until={246} x={960} y={115} color={WHITE} size={40} weight={700}>
        同じ問題「2 ＋ 3」を、3つの計算モデルで
      </Caption>
      <Caption frame={frame} at={246} until={MERGE + 0.5} x={960} y={115} color={WHITE} size={44} weight={700}>
        まったく別の考え方なのに、同じ答え
      </Caption>
      <Caption frame={frame} at={247} until={MERGE + 0.75} x={960} y={950} color={CRED} size={56} weight={700}>
        計算できるものは、ぴったり同じ
      </Caption>
    </Dark>
  );
};

// ---------- the Church–Turing thesis ----------

const DEVICES = ['PC', 'スマホ', 'スーパーコンピュータ', '量子コンピュータ', 'Python', 'C言語', 'Excel', 'ゲーム機', 'λ計算', '帰納的関数', 'セル・オートマトン', 'あなたの脳内の手計算'];
const BANG = 254;
const YEAR_AT = 250; // 「1936年」, on the strong beat; held until the thesis bangs in
const RING_RX = 870;
const RING_RY = 300;
// Devices are absorbed faster and faster, and the ring spins up with them.
const ABSORB = [259, 260, 261, 261.5, 262, 262.5, 263, 263.25, 263.5, 263.75, 264, 264.25];
const ringPhase = (beat: number) => {
  const t = Math.max(0, beat - 258);
  return beat * 0.12 + (0.06 * t * t * t) / 3;
};

export const Thesis: React.FC<{frame: number}> = ({frame}) => {
  const beat = frameToBeat(frame);
  const pre = 1 - prog(frame, BANG - 0.25, BANG);
  const on = beat >= BANG;
  const hit = decay(frame, BANG, 12);
  const name = prog(frame, 256, 257, Easing.out(Easing.cubic));
  const ring = prog(frame, 258, 259);
  const fall = (k: number) => prog(frame, ABSORB[k], ABSORB[k] + 0.3, Easing.out(Easing.cubic));
  const pulse = Math.max(0, ...range(0, DEVICES.length).map((k) => decay(frame, ABSORB[k], 5)));
  const spin = Math.min(1, Math.max(0, beat - 259) / 6);
  const glowR = 18 + hit * 60 + pulse * 24;
  return (
    <Dark>
      <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute'}}>
        {/* the ring runs around the statement, never through it */}
        <ellipse cx={960} cy={440} rx={RING_RX} ry={RING_RY} fill="none" stroke={CRED} strokeWidth={3 + pulse * 6} opacity={ring * 0.9} />
        {/* streaks along the ring show its speed */}
        {range(0, 6).map((j) => {
          const a0 = ringPhase(beat) + (j / 6) * Math.PI * 2;
          const len = 0.08 + spin * 0.5;
          const pts = range(0, 13).map((q) => {
            const a = a0 - (q / 12) * len;
            return `${960 + Math.cos(a) * RING_RX},${440 + Math.sin(a) * RING_RY}`;
          });
          return <polyline key={j} points={pts.join(' ')} fill="none" stroke={CRED} strokeWidth={8} strokeLinecap="round" opacity={ring * (0.3 + spin * 0.7)} />;
        })}
      </svg>
      {DEVICES.map((d, k) => {
        if (ring <= 0) return null;
        // each device rides the ring, then flashes and is absorbed on its beat
        const f = fall(k);
        if (f >= 1) return null;
        const a = (k / DEVICES.length) * Math.PI * 2 + ringPhase(beat);
        return (
          <div
            key={d}
            style={{
              position: 'absolute',
              left: Math.max(170, Math.min(WIDTH - 170, 960 + Math.cos(a) * RING_RX)),
              top: 440 + Math.sin(a) * RING_RY,
              transform: `translate(-50%, -50%) scale(${ring * (1 + f * 0.6)})`,
              opacity: 1 - f,
              padding: '6px 18px',
              border: `2px solid ${DIMC}`,
              background: BLACK,
              color: WHITE,
              fontFamily: LABEL,
              fontSize: 28,
              whiteSpace: 'nowrap',
            }}
          >
            {d}
          </div>
        );
      })}
      {/* 「1936年」 slams in whole on the strong beat, then holds while the camera slowly pushes in; a red line is
          drawn under it, one quarter per beat */}
      <div style={{position: 'absolute', left: 0, right: 0, top: 430, transform: `translateY(-50%) scale(${lerp(1.5, 1, prog(frame, YEAR_AT, YEAR_AT + 0.3, Easing.out(Easing.cubic))) * lerp(1, 1.1, prog(frame, YEAR_AT + 0.3, BANG, Easing.inOut(Easing.sin)))})`, textAlign: 'center', fontFamily: LABEL, fontWeight: 700, fontSize: 190, color: WHITE, opacity: pre * (frame >= b(YEAR_AT) ? 1 : 0), whiteSpace: 'nowrap', textShadow: `0 0 ${20 + decay(frame, YEAR_AT, 10) * 60}px rgba(255,59,78,0.6)`}}>
        <span style={{fontFamily: MONO, color: CRED}}>1936</span>年
        <div style={{margin: '10px auto 0', width: 880 * Math.min(1, Math.max(0, Math.floor(frameToBeat(frame) - YEAR_AT) + 1) / 4), height: 10, background: CRED}} />
      </div>
      {on ? (
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 440,
            transform: `translateY(-50%) scale(${1 + hit * 0.08})`,
            textAlign: 'center',
            fontFamily: `"${TITLE}", serif`,
            fontWeight: 900,
            color: WHITE,
            lineHeight: 1.2,
            whiteSpace: 'nowrap',
            textShadow: `0 0 ${glowR}px rgba(255,90,110,${0.5 + hit * 0.5})`,
          }}
        >
          <div style={{fontSize: 150}}>計算できる</div>
          <div style={{fontSize: 96, color: CRED, lineHeight: 1}}>＝</div>
          <div style={{fontSize: 84}}>チューリングマシンで計算できる</div>
        </div>
      ) : null}
      <div style={{position: 'absolute', left: 0, right: 0, top: 730, textAlign: 'center', fontFamily: LABEL, color: WHITE, opacity: name, transform: `translateY(${(1 - name) * 20}px)`}}>
        <div style={{fontSize: 56, fontWeight: 700, letterSpacing: '0.12em'}}>チャーチ＝チューリングのテーゼ</div>
        <div style={{fontSize: 28, letterSpacing: '0.4em', color: CRED, fontWeight: 700}}>CHURCH–TURING THESIS</div>
      </div>
      <AbsoluteFill style={{backgroundColor: WHITE, opacity: decay(frame, BANG, 4) * 0.9}} />
      <Caption frame={frame} at={265.5} until={270} x={960} y={915} color={CRED} size={46} weight={700}>
        チューリングマシンを超える機械は見つかっていない
      </Caption>
    </Dark>
  );
};

// ---------- the universal TM, many levels deep ----------

const CELL = 120;
const NEST = 0.075; // scale of the machine drawn inside a cell
const DEPTH = 16; // U₁ … U₁₅ simulate each other; the innermost machine M gives the answer
const DIVE_FROM = 272;
// Beats spent on each of the 15 levels: slow at first, then faster and faster (ends on 289).
const DIVE_STEPS = [3, 2.5, 2, 1.5, 1.5, 1.5, 1, 1, 1, 0.75, 0.75, 0.5, 0.5, 0.25, 0.25];
const ACCEPT_AT = 290;
const RISE_FROM = 291;
const RISE_TO = 295.5;
// M decides { ww } (a word written twice), which no PDA can; its tape 011011 is 011·011, so M accepts
const INNER = '011011';

// One level: a tape whose cell under the head holds the next machine.
// Once the innermost machine accepts, the answer is copied up level by level (`accepted`).
const MiniTape: React.FC<{level: number; step: number; accepted: boolean}> = ({level, step, accepted}) => {
  const inner = level === DEPTH - 1;
  return (
    <g>
      {range(-7, 8).map((k) => {
        if (k === 0 && !inner) return null;
        const bit = hash(level * 31 + k * 7 + Math.floor(step) * 3) > 0.5 ? '1' : '0';
        const sym = inner ? (k >= -2 && k <= 3 ? INNER[k + 2] : '') : k === 1 ? '#' : bit;
        return (
          <g key={k} transform={`translate(${k * CELL}, 0)`}>
            <rect x={-CELL / 2} y={-CELL / 2} width={CELL} height={CELL} fill="none" stroke={WHITE} strokeWidth={3} />
            <text y={22} textAnchor="middle" fontFamily={MONO} fontSize={62} fill={WHITE}>
              {sym}
            </text>
          </g>
        );
      })}
      {!inner ? <rect x={-CELL / 2} y={-CELL / 2} width={CELL} height={CELL} fill="none" stroke={CRED} strokeWidth={4} /> : null}
      <polygon points={`-22,${-CELL / 2 - 44} 22,${-CELL / 2 - 44} 0,${-CELL / 2 - 12}`} fill={WHITE} />
      <g transform={`translate(0, ${-CELL / 2 - 100})`}>
        <rect x={-90} y={-34} width={180} height={68} fill={accepted ? AC_GREEN_DARK : 'none'} stroke={accepted ? AC_GREEN_DARK : WHITE} strokeWidth={3} />
        <text y={16} textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontSize={44} fill={accepted ? BLACK : WHITE}>
          {accepted ? 'ACCEPT' : inner ? 'M' : <>U<tspan fontSize={28} dy={8}>{level + 1}</tspan></>}
        </text>
      </g>
    </g>
  );
};

// Camera depth at a beat: dive level by level, stop at the innermost machine, then rise back.
const depthAt = (beat: number) => {
  if (beat < RISE_FROM) {
    // a continuous dive: each level is passed on a beat, and the levels come faster and faster
    let z = 0;
    for (let k = 0; k < DIVE_STEPS.length; k++) {
      const start = DIVE_FROM + DIVE_STEPS.slice(0, k).reduce((x, y) => x + y, 0);
      if (beat < start) break;
      const u = Math.min(1, (beat - start) / DIVE_STEPS[k]);
      z = k + u;
    }
    return z;
  }
  return (DEPTH - 1) * (1 - Easing.inOut(Easing.cubic)(interpolate(beat, [RISE_FROM, RISE_TO], [0, 1], clamp)));
};

// Systems that can imitate a universal TM ("Turing complete").
// From the ordinary to the strange; after the 15th the list keeps going as the screen whites out.
const COMPLETE = [
  'Python',
  'C言語',
  'JavaScript',
  'SQL（再帰クエリ）',
  'Excel（LAMBDA関数）',
  'TeX',
  'ルール110',
  'ライフゲーム',
  'SKIコンビネータ計算',
  'ワンのタイル',
  'マインスイーパー（無限の盤面）',
  'Minecraft のレッドストーン回路',
  'PowerPoint のクリックアニメーション',
  'Magic: The Gathering',
  'あなたのスマホ',
  // the rows that show before the white-out: oddities rather than famous languages
  'x86 の mov 命令だけ',
  'TypeScript の型',
  'ラングトンのアリ',
  'Brainfuck',
  'Dwarf Fortress の論理回路',
  'FRACTRAN（分数の列だけ）',
  'Lisp',
  'Haskell',
  'Scratch',
  'Prolog',
  'Rust',
  'Go',
];
const MAIN = 15;
// display width in em (half-width characters count as about half)
const emWidth = (t: string) => t.split('').reduce((a, ch) => a + (ch.charCodeAt(0) < 0x2000 ? 0.56 : 1), 0);
const LIST_FROM = 298;

const TuringComplete: React.FC<{frame: number}> = ({frame}) => {
  const head = prog(frame, LIST_FROM - 1.5, LIST_FROM - 0.75, Easing.out(Easing.back(1.4)));
  // rows 6, 7, … push the list up and out
  const scroll = interpolate(frame, [b(304.25), b(306)], [0, 420], {...clamp, easing: Easing.in(Easing.quad)});
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', left: 0, right: 0, top: 110 - scroll, textAlign: 'center', fontFamily: LABEL, color: WHITE, opacity: head, transform: `scale(${0.8 + head * 0.2})`}}>
        <div style={{fontSize: 84, fontWeight: 700, letterSpacing: '0.08em'}}>チューリング完全</div>
        <div style={{fontSize: 30, color: DIMC}}>万能チューリングマシンを模倣できれば、チューリングマシンの計算は全てできる</div>
      </div>
      <div style={{position: 'absolute', left: 140, right: 140, top: 330 - scroll, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '22px 30px'}}>
        {COMPLETE.map((c, k) => {
          // the first 15 every half beat; the rest every quarter beat while the list scrolls away
          const at = k < MAIN ? LIST_FROM - 0.5 + k * 0.5 : LIST_FROM - 0.5 + MAIN * 0.5 + (k - MAIN) * 0.25;
          const p = prog(frame, at, at + 0.25, Easing.out(Easing.back(2)));
          if (p <= 0) return null;
          const h = decay(frame, at, 5);
          return (
            <div key={c} style={{position: 'relative', height: 76, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 10px', border: `3px solid ${h > 0.2 ? CRED : WHITE}`, textAlign: 'center', fontFamily: LABEL, fontSize: Math.min(36, 470 / emWidth(c)), fontWeight: 700, color: WHITE, transform: `scale(${p * (1 + h * 0.08)})`, background: `rgba(255,59,78,${h * 0.4})`, whiteSpace: 'nowrap'}}>
              {c}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

export const DeepUtm: React.FC<{frame: number}> = ({frame}) => {
  const beat = frameToBeat(frame);
  const z = depthAt(beat);
  const enter = prog(frame, 270, 271.5);
  const nestOut = prog(frame, 296, 296.75);
  const white = interpolate(beat, [304.5, 306], [0, 1], {...clamp, easing: Easing.in(Easing.quad)});
  const after = beat >= 306;
  const hit = decay(frame, 306, 10);
  const levels: React.ReactNode[] = [];
  if (beat < 297)
    for (let L = Math.max(0, Math.floor(z) - 1); L <= Math.min(DEPTH - 1, Math.floor(z) + 3); L++) {
      const s = Math.pow(NEST, L - z);
      if (s > 4 || s < 0.003) continue;
      levels.push(
        <g key={L} transform={`scale(${s})`} opacity={interpolate(s, [2.5, 4], [1, 0], clamp)}>
          <MiniTape level={L} step={beat} accepted={beat >= ACCEPT_AT && (beat < RISE_FROM ? L === DEPTH - 1 : L >= z - 0.5)} />
        </g>,
      );
    }
  const spin = 10 * Math.pow(Math.min(1, z / DEPTH), 2);
  return (
    <Dark>
      {beat < 297 ? (
        <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute', opacity: 1 - nestOut}}>
          <g transform={`translate(${WIDTH / 2}, ${HEIGHT / 2 + 40 + (1 - enter) * 500}) rotate(${spin})`}>{levels}</g>
        </svg>
      ) : null}
      {beat < 297 ? (
        <div style={{position: 'absolute', right: 90, top: 60, textAlign: 'right', fontFamily: LABEL, color: WHITE, opacity: 1 - nestOut}}>
          <div style={{fontSize: 30, color: DIMC, letterSpacing: '0.2em'}}>DEPTH</div>
          <div style={{fontFamily: MONO, fontSize: 120, fontWeight: 700, lineHeight: 1, color: z > 3 ? CRED : WHITE}}>{Math.floor(z) + 1}</div>
        </div>
      ) : null}
      {beat >= 296.5 && !after ? <TuringComplete frame={frame} /> : null}
      <AbsoluteFill style={{backgroundColor: WHITE, opacity: after ? Math.max(0, 1 - (frame - b(306)) / 8) : white}} />
      {after ? (
        <div style={{position: 'absolute', left: 0, right: 0, top: 500, transform: `translateY(-50%) scale(${1 + hit * 0.08})`, textAlign: 'center', fontFamily: LABEL, color: WHITE}}>
          <div style={{fontSize: 40, color: DIMC}}>設計図（プログラム）を読んで、どんな機械にでもなる機械</div>
          <div style={{fontSize: 110, fontWeight: 700, marginTop: 10, color: CRED}}>万能チューリングマシン</div>
          <div style={{fontSize: 36, marginTop: 14, letterSpacing: '0.1em'}}>ノイマン型コンピュータの原点</div>
        </div>
      ) : null}
      {beat < 296 ? (
        <Panel
          frame={frame}
          theme="dark"
          until={280}
          rows={[
            {k: 'OBJECT', v: <>U <Dim theme="dark">／ 万能チューリングマシン</Dim></>, at: 270.5},
            {k: 'INPUT', v: <>⟨M, w⟩ <Dim theme="dark">＝ 機械の設計図 ＋ 入力</Dim></>, at: 271},
            {k: 'ABILITY', v: <>どんな機械でも模倣できる</>, at: 271.5},
          ]}
        />
      ) : null}
      <Caption frame={frame} at={276} until={283} x={960} y={920} color={WHITE} size={40}>
        テープの中に機械の設計図がある。U はその機械を模倣する
      </Caption>
      <Caption frame={frame} at={283} until={289} x={960} y={920} color={WHITE} size={38}>
        U は U を模倣できる（エミュレータの中のエミュレータ）
      </Caption>
      <Caption frame={frame} at={289} until={291} x={960} y={920} color={WHITE} size={40} weight={700}>
        いちばん奥の機械 M が答えを出すと――
      </Caption>
      <Caption frame={frame} at={291} until={296} x={960} y={920} color={CRED} size={44} weight={700}>
        その答えを、外側の U は知ることができる
      </Caption>
      <ClassLabel frame={frame} at={306.5} until={310} name="Universal TM" cls="TURING-RECOGNIZABLE" color={WHITE} accent={CRED} />
    </Dark>
  );
};

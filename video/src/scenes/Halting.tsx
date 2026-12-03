import React from 'react';
import {AbsoluteFill, Easing, interpolate} from 'remotion';
import {Caption, ClassLabel} from '../components/Labels';
import {Dim, Panel, Sub} from '../components/Panel';
import {Pt, b, clamp, decay, hash, lerp, prog} from '../lib/anim';
import {BEAT_FRAMES, HEIGHT, WIDTH, frameToBeat, range} from '../lib/beats';
import {LABEL, MONO, SERIF} from '../lib/fonts';
import {QUINES} from '../lib/quines';
import {Dark} from '../components/World';
import {BLACK, CRED, DARK_DIM as DIMC, WHITE} from '../lib/palette';
import {useFrameTime, useShakeFrame} from '../lib/shutter';

// Chorus 1 and after, for the 4:00 version (PV beats).
//  310–316 machines can be numbered: blueprint → 0s and 1s → a natural number; countably many (the diagonal table uses it)
//  316–326 quines in nine languages: programs that print themselves
//  326–350 assume a machine H that decides halting; fill the table, cut the diagonal, build D, feed D to itself
//  350–370 the halting problem is undecidable, and what that means
//  388–410 many-one reduction HALT ≤m A_TM: rewrite a program so that halting becomes accepting



// ---------- machines can be numbered ----------

// Every machine is a string of 0s and 1s (its blueprint); read it as a binary number and it gets a number.
// That numbering is what the diagonal table below runs on. (That most languages have no machine is left
// to the map of language classes.)
const ENUM_N = 12;
const ROW_Y = {m: 330, code: 530, num: 720};

export const Uncountable: React.FC<{frame: number}> = ({frame}) => {
  const xOf = (k: number) => 430 + k * 120;
  const col = (k: number, from: number) => prog(frame, from + k * 0.125, from + k * 0.125 + 0.3, Easing.out(Easing.back(1.8)));
  const rowsOut = prog(frame, 313.5, 314, Easing.in(Easing.cubic));
  const big = prog(frame, 314, 314.5, Easing.out(Easing.back(1.4)));
  const out = prog(frame, 315.75, 316);
  const hit = decay(frame, 314, 8);
  const labels = [
    {y: ROW_Y.m, t: '機械', at: 310},
    {y: ROW_Y.code, t: '文字列', at: 311},
    {y: ROW_Y.num, t: '自然数', at: 312},
  ];
  return (
    <Dark>
      <AbsoluteFill style={{opacity: 1 - rowsOut, transform: `scale(${1 - rowsOut * 0.15})`}}>
        <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute'}}>
          {labels.map((l) => (
            <text key={l.t} x={160} y={l.y + 12} fontFamily={LABEL} fontWeight={700} fontSize={36} fill={DIMC} opacity={prog(frame, l.at, l.at + 0.4)}>
              {l.t}
            </text>
          ))}
          {range(0, ENUM_N).map((k) => {
            const x = xOf(k);
            const m = col(k, 310);
            const c = col(k, 311);
            const n = col(k, 312);
            return (
              <g key={k}>
                <g transform={`translate(${x}, ${ROW_Y.m}) scale(${m})`}>
                  <rect x={-44} y={-34} width={88} height={68} fill="none" stroke={WHITE} strokeWidth={3} />
                  <text y={14} textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontSize={36} fill={WHITE}>
                    M
                    <tspan fontSize={22} dy={8}>
                      {k + 1}
                    </tspan>
                  </text>
                </g>
                <line x1={x} x2={x} y1={ROW_Y.m + 50} y2={ROW_Y.code - 44} stroke={DIMC} strokeWidth={2} opacity={c} />
                <text x={x} y={ROW_Y.code + 12} textAnchor="middle" fontFamily={MONO} fontSize={32} fill={WHITE} opacity={c} transform={`translate(0 ${(1 - c) * 20})`}>
                  {(k + 1).toString(2)}
                </text>
                <line x1={x} x2={x} y1={ROW_Y.code + 40} y2={ROW_Y.num - 50} stroke={DIMC} strokeWidth={2} opacity={n} />
                <text x={x} y={ROW_Y.num + 20} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={56} fill={CRED} opacity={n} transform={`translate(${x} ${ROW_Y.num}) scale(${0.6 + n * 0.4}) translate(${-x} ${-ROW_Y.num})`}>
                  {k + 1}
                </text>
              </g>
            );
          })}
          <text x={xOf(ENUM_N) - 20} y={ROW_Y.num + 20} fontFamily={MONO} fontSize={56} fill={CRED} opacity={prog(frame, 313, 313.3)}>
            …
          </text>
        </svg>
        <div style={{position: 'absolute', left: 0, right: 0, top: 150, textAlign: 'center', fontFamily: LABEL, fontSize: 40, fontWeight: 700, color: WHITE, opacity: prog(frame, 311, 311.4)}}>
          チューリングマシンは 0 と 1 の文字列　だから自然数と全単射
        </div>
      </AbsoluteFill>
      {big > 0 ? (
        <AbsoluteFill style={{opacity: big * (1 - out)}}>
          <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute'}}>
            <g transform={`translate(960, 470) rotate(${frameToBeat(frame) * 12})`}>
              {range(0, 40).map((k) => {
                const a = (k / 40) * Math.PI * 2;
                return (
                  <text key={k} x={Math.cos(a) * 470} y={Math.sin(a) * 470 + 10} textAnchor="middle" fontFamily={MONO} fontSize={26} fill={CRED} opacity={0.35 - (k / 40) * 0.3}>
                    {k + 1}
                  </text>
                );
              })}
            </g>
          </svg>
          <div style={{position: 'absolute', left: 0, right: 0, top: 470, transform: `translateY(-50%) scale(${1 + (frameToBeat(frame) - 314) * 0.03})`, textAlign: 'center', fontFamily: SERIF, fontSize: 520, lineHeight: 1, color: CRED, opacity: 0.1 + decay(frame, 314, 10) * 0.15, textShadow: `0 0 60px ${CRED}`}}>
            ℵ<sub style={{fontSize: '0.4em'}}>0</sub>
          </div>
        </AbsoluteFill>
      ) : null}
      {big > 0 ? (
        <div style={{position: 'absolute', left: 0, right: 0, top: 330, textAlign: 'center', fontFamily: LABEL, color: WHITE, transform: `scale(${big * (1 + hit * 0.06)})`, opacity: 1 - out}}>
          <div style={{fontSize: 120, fontWeight: 700}}>
            機械は<span style={{color: CRED}}>可算無限</span>
          </div>
          <div style={{fontSize: 44, color: DIMC, marginTop: 30, fontFamily: SERIF}}>
            {/* subscripts a little higher than the low ₁₂₃ glyphs of the serif */}
            {[1, 2, 3].map((k) => (
              <React.Fragment key={k}>
                M<span style={{fontSize: '0.62em', verticalAlign: '-0.12em'}}>{k}</span>,{' '}
              </React.Fragment>
            ))}
            … <span style={{fontFamily: LABEL}}>全ての機械に番号が振れる</span>
          </div>
        </div>
      ) : null}
      <ClassLabel frame={frame} at={314.5} until={316} name="Turing Machine" cls="COUNTABLE INFINITY" color={WHITE} accent={CRED} />
    </Dark>
  );
};

// ---------- quines in nine languages ----------

export const Quines: React.FC<{frame: number}> = ({frame}) => {
  const typeFrame = useFrameTime(frame);
  const out = prog(frame, 325.5, 326);
  return (
    <Dark>
      <div style={{position: 'absolute', left: 60, right: 60, top: 130, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 22, opacity: 1 - out}}>
        {QUINES.map((q, i) => {
          const appear = prog(frame, 316 + i * 0.12, 316.5 + i * 0.12, Easing.out(Easing.back(1.4)));
          const runAt = 318 + i * 0.5;
          const ran = frame >= b(runAt);
          const hit = decay(frame, runAt, 6);
          return (
            <div
              key={q.lang}
              style={{
                height: 220,
                border: `2px solid ${ran ? CRED : DIMC}`,
                background: BLACK,
                padding: '10px 16px',
                boxSizing: 'border-box',
                transform: `scale(${appear * (1 + hit * 0.04)})`,
                overflow: 'hidden',
                boxShadow: hit > 0.1 ? `0 0 ${24 * hit}px ${CRED}` : undefined,
              }}
            >
              <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: LABEL, fontSize: 24, color: WHITE, fontWeight: 700}}>
                <span>{q.lang}</span>
                <span style={{color: ran ? CRED : DIMC}}>{ran ? '■' : '▶'}</span>
              </div>
              <div style={{fontFamily: MONO, fontSize: 17, lineHeight: 1.35, color: WHITE, wordBreak: 'break-all', marginTop: 6}}>{q.code}</div>
              {ran ? (
                <div style={{fontFamily: MONO, fontSize: 17, lineHeight: 1.35, color: CRED, wordBreak: 'break-all', marginTop: 6, borderTop: `1px dashed ${DIMC}`, paddingTop: 4}}>
                  {q.code.slice(0, Math.floor(interpolate(typeFrame, [b(runAt), b(runAt + 0.5)], [0, q.code.length], clamp)))}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
      <ClassLabel frame={frame} at={316.5} until={326} name="Quine" cls="SELF-REFERENCE" color={WHITE} accent={CRED} />
      <Caption frame={frame} at={317} until={321} x={760} y={920} color={WHITE} size={36}>
        自分自身を出力するプログラム
      </Caption>
      <Caption frame={frame} at={321} until={323.5} x={760} y={920} color={WHITE} size={36}>
        プログラムは、自分自身を参照できる（再帰定理）
      </Caption>
      <Caption frame={frame} at={323.5} until={326} x={760} y={920} color={CRED} size={42} weight={700}>
        自分自身を入力したとき、プログラムは止まるのか
      </Caption>
    </Dark>
  );
};

// ---------- the halting problem by diagonalization ----------

const N = 6;
const TC = 90;
const TX = 800; // left edge of the row headers
const TY = 150; // top of the column headers
// H's answer for M_i on ⟨M_j⟩: halts (止) or runs forever (∞)
const entry = (i: number, j: number) => (hash(i * 13 + j * 7 + 2) < 0.55 ? '止' : '∞');
const flip = (s: string) => (s === '止' ? '∞' : '止');
const SLASH = 334;
const D_ROW = 338;
const D_COL = 342;
const CONTRA = 346;
const BREAK = 347;

const HBox: React.FC<{x: number; y: number; s: number; o: number}> = ({x, y, s, o}) => (
  <g transform={`translate(${x}, ${y}) scale(${s})`} opacity={o}>
    <rect x={-170} y={-100} width={340} height={200} fill={BLACK} stroke={CRED} strokeWidth={6} strokeDasharray="20 12" />
    <text y={10} textAnchor="middle" fontFamily={SERIF} fontSize={96} fill={CRED}>
      H
    </text>
    <text y={66} textAnchor="middle" fontFamily={LABEL} fontSize={24} fill={DIMC}>
      止まるかを必ず当てる（仮定）
    </text>
    {/* the input goes into the middle of the box */}
    <text x={-190} y={14} textAnchor="end" fontFamily={SERIF} fontSize={40} fill={WHITE}>
      ⟨M, w⟩ →
    </text>
    <text x={190} y={-30} fontFamily={LABEL} fontSize={34} fill={WHITE}>
      → 止まる
    </text>
    <text x={190} y={40} fontFamily={LABEL} fontSize={34} fill={WHITE}>
      → 止まらない
    </text>
  </g>
);

export const HaltDiagonal: React.FC<{frame: number}> = ({frame}) => {
  const jf = useShakeFrame(frame);
  const beat = frameToBeat(frame);
  const shatter = Math.max(0, frame - b(BREAK));
  const hIn = prog(frame, 326, 326.75, Easing.out(Easing.back(1.5)));
  const hMove = prog(frame, 329, 330, Easing.inOut(Easing.cubic));
  const slash = prog(frame, SLASH, SLASH + 0.3, Easing.linear);
  const flipped = beat >= SLASH + 2 && beat < D_ROW;
  // the flipped diagonal slides down into a row of its own (D); the diagonal goes back to H's answers
  const lift = (j: number) => prog(frame, D_ROW + j * 0.15, D_ROW + 0.6 + j * 0.15, Easing.inOut(Easing.cubic));
  const dRow = beat >= D_ROW ? 1 : 0;
  const dCol = prog(frame, D_COL, D_COL + 0.75);
  const contra = decay(frame, CONTRA, 10);
  const shake = (contra * 30 + (shatter > 0 && shatter < 10 ? 12 : 0)) * (hash(jf) - 0.5);
  const cells: React.ReactNode[] = [];
  const cellAt = (key: string, x: number, y: number, content: React.ReactNode, color: string, fill: string, k: number, size = 46) => {
    let tx = x;
    let ty = y;
    let rot = 0;
    // the stamp takes the stage: the table steps back behind it
    let o = 1 - 0.65 * prog(frame, CONTRA, CONTRA + 0.3);
    if (shatter > 0) {
      const dir = Math.atan2(y - 560, x - 960) + (hash(k) - 0.5);
      tx += Math.cos(dir) * shatter * (20 + hash(k * 3) * 30);
      ty += Math.sin(dir) * shatter * (20 + hash(k * 3) * 30) + shatter * shatter * 0.3;
      rot = (hash(k * 5) - 0.5) * shatter * 12;
      o *= Math.max(0, 1 - shatter / (BEAT_FRAMES * 3));
    }
    cells.push(
      <g key={key} transform={`translate(${tx}, ${ty}) rotate(${rot})`} opacity={o}>
        <rect x={-TC / 2} y={-TC / 2} width={TC} height={TC} fill={fill} stroke={WHITE} strokeWidth={2} />
        <text y={size * 0.36} textAnchor="middle" fontFamily={LABEL} fontSize={size} fill={color}>
          {content}
        </text>
      </g>,
    );
  };
  const tableOn = beat >= 330;
  if (tableOn) {
    for (let j = 0; j < N; j++) {
      if (frame >= b(330 + j * 0.1)) cellAt(`h${j}`, TX + (j + 1) * TC, TY, <tspan fontSize={30}>⟨M{'₀₁₂₃₄₅₆₇₈₉'[j + 1]}⟩</tspan>, DIMC, BLACK, 500 + j);
    }
    for (let i = 0; i < N; i++) {
      if (frame >= b(330 + i * 0.1)) cellAt(`r${i}`, TX, TY + (i + 1) * TC, `M${'₀₁₂₃₄₅₆₇₈₉'[i + 1]}`, DIMC, BLACK, 600 + i, 38);
      for (let j = 0; j < N; j++) {
        const at = 330 + hash(i * 6 + j) * 3.5;
        if (frame < b(at)) continue;
        const diag = i === j;
        const s = entry(i, j);
        const shown = diag && flipped ? flip(s) : s;
        cellAt(`c${i}-${j}`, TX + (j + 1) * TC, TY + (i + 1) * TC, shown, diag && flipped ? BLACK : WHITE, diag && flipped ? CRED : BLACK, i * N + j);
        if (diag && beat >= D_ROW) {
          // outline the original diagonal, so it can be compared with D
          cells.push(
            <rect
              key={`o${i}`}
              x={TX + (j + 1) * TC - TC / 2 + 4}
              y={TY + (i + 1) * TC - TC / 2 + 4}
              width={TC - 8}
              height={TC - 8}
              fill="none"
              stroke={CRED}
              strokeWidth={3}
              opacity={shatter > 0 ? 0 : 1}
            />,
          );
        }
      }
    }
  }
  if (dRow > 0) {
    const y = TY + (N + 1) * TC + 20;
    if (lift(0) > 0.5) cellAt('dl', TX, y, 'D', CRED, BLACK, 900);
    for (let j = 0; j < N; j++) {
      const u = lift(j);
      cellAt(`d${j}`, TX + (j + 1) * TC, lerp(TY + (j + 1) * TC, y, u), flip(entry(j, j)), BLACK, CRED, 910 + j);
    }
    if (dCol > 0) {
      cellAt('dh', TX + (N + 1) * TC, TY, <tspan fontSize={30}>⟨D⟩</tspan>, CRED, BLACK, 998);
      const q = Math.floor(frameToBeat(frame) * 4) % 2;
      cellAt('dq', TX + (N + 1) * TC, y, beat < CONTRA ? (q ? '止' : '∞') : '?', BLACK, CRED, 999, 52);
    }
  }
  const x0 = TX + TC / 2;
  const y0 = TY + TC / 2;
  const len = (N + 0.6) * TC;
  const hx = lerp(960, 260, hMove);
  const hy = lerp(560, 330, hMove);
  const hs = lerp(1.3, 0.6, hMove);
  return (
    <Dark>
      <AbsoluteFill style={{backgroundColor: CRED, opacity: contra * 0.55}} />
      <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute', transform: `translate(${shake}px, 0)`}}>
        {shatter === 0 ? (
          <HBox x={hx} y={hy} s={hs * hIn} o={1} />
        ) : (
          range(0, 14).map((k) => {
            const a = hash(k * 2.1) * Math.PI * 2;
            const v = 10 + hash(k * 4.3) * 26;
            return (
              <rect
                key={k}
                x={hx + Math.cos(a) * v * shatter - 40}
                y={hy + Math.sin(a) * v * shatter + shatter * shatter * 0.3 - 25}
                width={80}
                height={50}
                fill="none"
                stroke={CRED}
                strokeWidth={5}
                strokeDasharray="14 8"
                transform={`rotate(${(hash(k) - 0.5) * shatter * 18} ${hx} ${hy})`}
                opacity={Math.max(0, 1 - shatter / 30)}
              />
            );
          })
        )}
        {cells}
        {slash > 0 && shatter === 0 ? (
          <line x1={x0 - 60} y1={y0 - 60} x2={x0 - 60 + (len + 120) * slash} y2={y0 - 60 + (len + 120) * slash} stroke={CRED} strokeWidth={14} strokeLinecap="round" />
        ) : null}
      </svg>
      <ClassLabel frame={frame} at={SLASH} until={SLASH + 3} big x={400} y={720} name="対角線論法" kind="METHOD" cls="DIAGONALIZATION" color={WHITE} accent={CRED} />
      <Caption frame={frame} at={326.5} until={329.5} x={960} y={860} color={WHITE} size={40} weight={700}>
        仮定：どんなプログラムでも「止まるか？」を必ず当てる機械 H があるとする
      </Caption>
      {/* what the table is, in the corner, while it is on screen */}
      <div style={{position: 'absolute', right: 70, top: 22, fontFamily: LABEL, fontSize: 30, color: WHITE, opacity: prog(frame, 330, 330.5) * (1 - prog(frame, CONTRA - 0.5, CONTRA))}}>
        表：機械 M<sub>i</sub> に（M<sub>j</sub>）を入力した結果
      </div>
      <Caption frame={frame} at={330} until={SLASH} x={960} y={1010} color={WHITE} size={36}>
        H を使って表を全て埋める
      </Caption>
      <Caption frame={frame} at={SLASH + 2} until={D_ROW} x={960} y={1010} color={CRED} size={38} weight={700}>
        対角線を全て逆にする
      </Caption>
      <Caption frame={frame} at={D_ROW} until={D_COL} x={960} y={1010} color={WHITE} size={34}>
        D は表のどの行とも違うが、表の中に必ず存在する
      </Caption>
      <Caption frame={frame} at={D_COL} until={CONTRA} x={960} y={1010} color={WHITE} size={36} weight={700}>
        D に D 自身を入力すると → 止まれば止まらず、止まらなければ止まる
      </Caption>
      {beat >= CONTRA && beat < 350 ? (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 560,
            transform: `translate(-50%, -50%) rotate(-6deg) scale(${interpolate(frame - b(CONTRA), [0, 5], [2.4, 1], {...clamp, easing: Easing.out(Easing.back(1.6))}) * (1 + contra * 0.15)})`,
            // letter-spacing also trails the last character: pad the left by the same amount to centre the word
            padding: '10px 80px 10px calc(80px + 0.2em)',
            border: `16px solid ${CRED}`,
            color: CRED,
            background: 'rgba(5,5,7,0.88)',
            fontFamily: LABEL,
            fontWeight: 700,
            fontSize: 240,
            boxShadow: `0 0 ${contra * 120}px ${CRED}`,
            letterSpacing: '0.2em',
          }}
        >
          矛盾
        </div>
      ) : null}
      <Caption frame={frame} at={348} until={350} x={960} y={1010} color={WHITE} size={40} weight={700}>
        したがって、H は存在しない
      </Caption>
      <Panel
        frame={frame}
        theme="dark"
        until={329}
        rows={[
          {k: 'QUESTION', v: <>このプログラムは、いつか止まるか？</>, at: 326},
          {
            k: 'METHOD',
            v: (
              <>
                背理法 <Dim theme="dark">（あると仮定して、矛盾を出す）</Dim>
              </>
            ),
            at: 326.5,
          },
        ]}
      />
    </Dark>
  );
};

// ---------- the halting problem is undecidable ----------

// a breath after the title rises (357–358), then one box per beat; on 364 they crack
const CANT_AT = 359;
const CRACK_AT = 364;
const CANT_W = 1100;
const CANT = ['無限ループを必ず見つけるツール', 'バグを1つ残らず見つける検査器', 'ウイルスを必ず見抜くソフト', '2つのプログラムが同じ動きか判定する機械'];

export const HaltVerdict: React.FC<{frame: number}> = ({frame}) => {
  const jf = useShakeFrame(frame);
  const up = prog(frame, 357, 358, Easing.inOut(Easing.cubic));
  // everything goes out together into the dark before the map
  const out = prog(frame, 370.5, 371);
  return (
    <Dark>
      <AbsoluteFill style={{opacity: 1 - out}}>
      <div style={{position: 'absolute', left: 0, right: 0, top: lerp(250, 40, up), textAlign: 'center', fontFamily: LABEL, color: WHITE, transform: `scale(${lerp(1, 0.6, up) * lerp(1.8, 1, prog(frame, 350, 350.4, Easing.out(Easing.cubic)))})`}}>
        <div style={{fontFamily: `"${SERIF}"`, fontSize: 64, color: DIMC}}>
          HALT<Sub>TM</Sub>
        </div>
        <div style={{fontSize: 150, fontWeight: 700, letterSpacing: '0.06em'}}>停止性問題</div>
        <div style={{fontSize: 50, fontWeight: 700, letterSpacing: '0.2em', color: CRED, opacity: prog(frame, 351, 351.2), transform: `scale(${lerp(1.4, 1, prog(frame, 351, 351.25, Easing.out(Easing.cubic)))})`}}>CLASS: UNDECIDABLE</div>
      </div>
      <Caption frame={frame} at={352} until={355} slideOut x={960} y={720} color={WHITE} size={52} weight={700}>
        プログラムが「止まるか？」を判定するプログラムは作れない
      </Caption>
      {CANT.map((c, i) => {
        // after a breath, one box per beat
        const at = CANT_AT + i;
        if (frame < b(at)) return null;
        const h = decay(frame, at, 5);
        const crack = prog(frame, CRACK_AT, CRACK_AT + 0.3, Easing.out(Easing.cubic));
        const shake = decay(frame, CRACK_AT, 5) * 10;
        const y = 400 + i * 118;
        return (
          <div
            key={c}
            style={{
              position: 'absolute',
              left: 960,
              top: y,
              transform: `translate(-50%, -50%) translate(${(hash(jf + i * 3) - 0.5) * shake}px, ${(hash(jf + i * 7) - 0.5) * shake}px) scale(${1 + h * 0.08})`,
              width: CANT_W,
              boxSizing: 'border-box',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '16px 36px',
              border: `3px solid ${CRED}`,
              background: BLACK,
              fontFamily: LABEL,
              fontSize: 40,
              color: WHITE,
              opacity: 1 - crack * 0.25,
            }}
          >
            <span>{c}</span>
            <span style={{fontSize: 32, fontWeight: 700, color: CRED, letterSpacing: '0.1em'}}>不可能</span>
            {/* like tempered glass: cracks run from one point across the whole box */}
            {crack > 0 ? (
              <svg width={CANT_W} height={90} style={{position: 'absolute', left: 0, top: 0, overflow: 'hidden'}} viewBox={`0 0 ${CANT_W} 90`}>
                {range(0, 9).map((k) => {
                  // the point of impact: near the middle of each box, a little to either side
                  const x0 = CANT_W * (0.5 + [-0.1, 0.08, -0.06, 0.06][i]);
                  const a = (k / 9) * Math.PI * 2 + hash(i * 3 + k) * 0.6;
                  const pts = range(0, 7).map((j) => {
                    const r = j * j * 22 * crack;
                    const aj = a + (hash(i * 11 + k * 3 + j) - 0.5) * 0.5;
                    return `${x0 + Math.cos(aj) * r},${45 + Math.sin(aj) * r * 0.5}`;
                  });
                  return <polyline key={k} points={pts.join(' ')} fill="none" stroke="rgba(244,247,255,0.85)" strokeWidth={2} />;
                })}
              </svg>
            ) : null}
          </div>
        );
      })}
      <Caption frame={frame} at={366} until={372} x={960} y={900} color={CRED} size={46} weight={700}>
        コンピュータの限界は、コンピュータ誕生の前に証明された
      </Caption>
      </AbsoluteFill>
    </Dark>
  );
};

// ---------- many-one reduction: halting → acceptance ----------

const LA = {x: 400, y: 560};
const RB = {x: 1400, y: 560};
const LR = {rx: 250, ry: 230, yes: 110};
const RR = {rx: 360, ry: 330, yes: 150};
// Sources and targets in the same vertical order, so no two arrows cross.
const MAPS = [
  {ay: -190, by: -270, yes: false},
  {ay: -80, by: -110, yes: true},
  {ay: -25, by: -35, yes: true},
  {ay: 30, by: 40, yes: true},
  {ay: 85, by: 115, yes: true},
  {ay: 160, by: 230, yes: false},
  {ay: 200, by: 290, yes: false},
];
const MAP_FROM = 399.5;
const MAP_STEP = 0.5;

const ArrowLine: React.FC<{a: Pt; b: Pt; p: number; color: string}> = ({a, b, p, color}) => {
  const e = {x: lerp(a.x, b.x, p), y: lerp(a.y, b.y, p)};
  const ang = Math.atan2(b.y - a.y, b.x - a.x);
  const h = 20;
  return (
    <g>
      <line x1={a.x} y1={a.y} x2={e.x} y2={e.y} stroke={color} strokeWidth={3} />
      {p > 0.98 ? (
        <polygon points={`${b.x},${b.y} ${b.x - h * Math.cos(ang - 0.4)},${b.y - h * Math.sin(ang - 0.4)} ${b.x - h * Math.cos(ang + 0.4)},${b.y - h * Math.sin(ang + 0.4)}`} fill={color} />
      ) : null}
    </g>
  );
};

export const ManyOne: React.FC<{frame: number}> = ({frame}) => {
  // PV 398–410
  const sets = prog(frame, 398, 399);
  const code = prog(frame, 400, 400.75, Easing.out(Easing.back(1.4))); // after the panel has gone
  const sets2 = prog(frame, 398.5, 399.5);
  // the conclusion takes the stage: everything else steps back so the label reads clearly
  const back = 1 - 0.85 * prog(frame, 405.5, 406);
  const dark = prog(frame, 409, 409.5);
  return (
    <Dark>
      <AbsoluteFill style={{opacity: 1 - dark}}>
      <AbsoluteFill style={{opacity: back}}>
        <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute'}}>
          {[
            {c: LA, r: LR, o: sets},
            {c: RB, r: RR, o: sets2},
          ].map(({c, r, o}, i) => (
            <g key={i} opacity={o}>
              <ellipse cx={c.x} cy={c.y} rx={r.rx} ry={r.ry} fill="none" stroke={WHITE} strokeWidth={4} />
              <ellipse cx={c.x} cy={c.y} rx={r.yes} ry={r.yes} fill="rgba(255,59,78,0.15)" stroke={CRED} strokeWidth={4} />
              <text x={c.x - r.yes * 0.3} y={c.y + 8} textAnchor="middle" fontFamily={LABEL} fontSize={24} fill={CRED} opacity={0.8}>
                YES
              </text>
              <text x={c.x - r.rx * 0.55} y={c.y - r.ry * 0.62} textAnchor="middle" fontFamily={LABEL} fontSize={24} fill={DIMC}>
                NO
              </text>
            </g>
          ))}
          {MAPS.map((m, i) => {
            const at = MAP_FROM + i * MAP_STEP;
            const p = prog(frame, at, at + 0.5, Easing.inOut(Easing.cubic));
            if (frame < b(at - 0.3)) return null;
            const a = {x: LA.x + 50, y: LA.y + m.ay};
            const e = {x: RB.x - 60, y: RB.y + m.by};
            const color = m.yes ? CRED : WHITE;
            return (
              <g key={i}>
                <circle cx={a.x} cy={a.y} r={12} fill={color} />
                <ArrowLine a={{x: a.x + 16, y: a.y}} b={{x: e.x - 16, y: e.y}} p={p} color={color} />
                {p >= 1 ? <circle cx={e.x} cy={e.y} r={12} fill={color} /> : null}
              </g>
            );
          })}
        </svg>
        <div style={{position: 'absolute', left: LA.x, top: 250, transform: 'translate(-50%, -100%)', textAlign: 'center', fontFamily: LABEL, color: WHITE, opacity: sets}}>
          <div style={{fontSize: 46, fontWeight: 700}}>停止性問題</div>
          <div style={{fontSize: 26, color: DIMC}}>M は w で止まるか？（解けないと証明済み）</div>
        </div>
        <div style={{position: 'absolute', left: RB.x + 80, top: 200, transform: 'translate(-50%, -100%)', textAlign: 'center', fontFamily: LABEL, color: WHITE, opacity: sets2}}>
          <div style={{fontSize: 46, fontWeight: 700}}>
            受理問題 A<sub>TM</sub>
          </div>
          <div style={{fontSize: 26, color: DIMC}}>M は w を受理するか？</div>
        </div>
        {/* f rewrites the program */}
        <div
          style={{
            position: 'absolute',
            left: 950,
            top: 70,
            transform: `translateX(-50%) scale(${code})`,
            transformOrigin: 'center top',
            border: `3px solid ${CRED}`,
            background: BLACK,
            padding: '10px 22px',
            fontFamily: `${MONO}, "Noto Sans JP"`,
            color: WHITE,
            fontSize: 24,
            lineHeight: 1.5,
            whiteSpace: 'pre',
          }}
        >
          <div style={{fontFamily: SERIF, fontStyle: 'italic', fontSize: 40, color: CRED}}>f ( ⟨M, w⟩ ) ＝ ⟨M′, w⟩</div>
          <div>M′：M を w で動かし、止まったら受理</div>
        </div>
      </AbsoluteFill>
      <Caption frame={frame} at={401} until={403.5} x={925} y={900} color={WHITE} size={36} weight={700}>
        f は答えを変えない：YES は YES へ、NO は NO へ
      </Caption>
      <Caption frame={frame} at={403.5} until={406} x={925} y={900} color={CRED} size={38} weight={700}>
        A<Sub>TM</Sub> が解けたら停止性問題も解けてしまう → A<Sub>TM</Sub> も解けない
      </Caption>
      <ClassLabel
        frame={frame}
        at={406}
        until={410}
        big
        x={925}
        y={520}
        name={
          <>
            HALT<Sub>TM</Sub> ≤<Sub>m</Sub> A<Sub>TM</Sub>
          </>
        }
        kind="METHOD"
        cls="多対一帰着 / MANY-ONE REDUCTION"
        color={WHITE}
        accent={CRED}
      />
      <Panel
        frame={frame}
        theme="dark"
        until={400}
        rows={[
          {
            k: 'METHOD',
            v: (
              <>
                多対一帰着 <Dim theme="dark">（解けない問題を、別の問題に運ぶ）</Dim>
              </>
            ),
            at: 398,
          },
        ]}
      />
      </AbsoluteFill>
    </Dark>
  );
};

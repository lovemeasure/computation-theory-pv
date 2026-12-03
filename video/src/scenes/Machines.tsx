import React from 'react';
import {AbsoluteFill, Easing} from 'remotion';
import {Caption, ClassLabel} from '../components/Labels';
import {Panel} from '../components/Panel';
import {decay, lerp, prog} from '../lib/anim';
import {HEIGHT, WIDTH, frameToBeat} from '../lib/beats';
import {LABEL, MONO, SERIF} from '../lib/fonts';
import {Dark} from '../components/World';
import {BLACK, CRED, DARK_DIM as DIMC, GOLD, WHITE} from '../lib/palette';

// The map of language classes (PV beats 371–398 in the 4:00 version; it lingers to the seam of the song edit).
//  from+0..6   four rings, one every 2 beats, filled with examples
//  from+9      the line that matters: outside DECIDABLE, a computer cannot solve it
//  from+14     zoom out: the sea of all languages; languages no machine can even recognise surface in it



// ---------- the map of language classes ----------

const CLASSES = [
  {name: 'REGULAR', ja: '正規', who: 'DFA・NFA・正規表現', rx: 300, ry: 125, ex: ['(01)*', '0 が偶数個', '3の倍数', '1 で終わる', '郵便番号', '識別子']},
  {name: 'CONTEXT-FREE', ja: '文脈自由', who: 'PDA・CFG', rx: 500, ry: 225, ex: ['0ⁿ1ⁿ', '回文', '括弧の対応', '算術式', 'Lisp の S式', 'タグを固定した入れ子', 'JSON', '0ⁿ1ᵐ（n≠m）']},
  {
    name: 'DECIDABLE',
    ja: '決定可能',
    who: '必ず止まるTM',
    rx: 700,
    ry: 325,
    ex: ['0ⁿ1ⁿ2ⁿ', 'ww', '素数', 'A_DFA', 'A_CFG', 'E_DFA', 'EQ_DFA', '一般化チェスの勝敗', '0 の個数が 2ⁿ', 'A_LBA', '実閉体の理論（＋・×・＜）'],
  },
  {
    name: 'TURING-RECOGNIZABLE',
    ja: '認識可能',
    who: 'TM',
    rx: 900,
    ry: 425,
    ex: ['停止性問題', 'A_TM', 'ヒルベルトの第10問題', 'ポストの対応問題', '一階述語論理の定理', '曖昧な文脈自由文法', '受理する入力がある', 'Σ* を生成しない CFG'],
  },
];
const RING_STEP = 2;
// Languages no TM recognises (the lowest pair kept well above the caption at the bottom) (neither they nor, for some, their complements are Turing-recognisable).
const BEYOND = [
  {t: '止まらない（プログラム, 入力）の組', x: 290, y: 140},
  {t: '何も受理しないTM（E_TM）', x: 1660, y: 140},
  {t: '全ての入力で止まるTM', x: 200, y: 440},
  {t: '同じ言語を受理する2つのTM', x: 1720, y: 440},
  {t: '受理する言語が有限なTM', x: 330, y: 740},
  {t: '受理する言語が正規なTM', x: 1590, y: 740},
];
const POP = 0.14;
// Problem names such as A_TM are written with the part after _ as a subscript (as elsewhere in the video).
const subbed = (s: string) =>
  s.split(/([A-Z]+_[A-Z]+)/).map((part, k) => {
    const m = part.match(/^([A-Z]+)_([A-Z]+)$/);
    if (!m) return part;
    return (
      <React.Fragment key={k}>
        {m[1]}
        <tspan fontSize="65%" baselineShift="sub">
          {m[2]}
        </tspan>
      </React.Fragment>
    );
  });
// Examples are spread around their whole band (except the top, where the ring names are), in two
// staggered rows; a black halo hides the ring line where a label crosses it.
const examplePos = (i: number, k: number, n: number) => {
  if (i === 0) return {x: ((k % 3) - 1) * 175, y: 18 + Math.floor(k / 3) * 46};
  const c = CLASSES[i];
  const inner = CLASSES[i - 1];
  // the last recognizable example sits higher, clear of the long decidable one below it
  const deg = i === 3 && k === n - 1 ? 238 : -55 + (k / n) * 290 + (290 / n) * 0.5;
  const a = (deg * Math.PI) / 180;
  const row = k % 2 ? 0.35 : 0.65; // fraction of the way from the inner ring to the outer ring
  const rx = lerp(inner.rx, c.rx, row);
  const ry = lerp(inner.ry, c.ry, row);
  return {x: Math.cos(a) * rx, y: Math.sin(a) * ry + 10};
};

// One ring every RING_STEP beats from `from`, filled with examples; then the sea of all languages.
export const ClassMap: React.FC<{frame: number; from: number}> = ({frame, from}) => {
  const allAt = from + 14;
  const sea = prog(frame, allAt, allAt + 1.5);
  // one smooth pull back that never stops: the map keeps shrinking into the sea until the end of the shot (12 beats)
  const zoomOut = Math.exp(Math.log(0.583 * 0.55) * prog(frame, allAt, allAt + 12, Easing.bezier(0.3, 0, 0.7, 0.9)));
  // the decidable line swells and glows, and takes its time to settle
  const swellAt = from + 9;
  const decidable = prog(frame, swellAt, swellAt + 0.25, Easing.out(Easing.back(2.5))) * (1 - prog(frame, swellAt + 0.5, swellAt + 4.5, Easing.inOut(Easing.quad)));
  const echo = prog(frame, swellAt, swellAt + 1.5, Easing.out(Easing.cubic));
  // the sea drifts slowly to the right
  const drift = Math.max(0, frameToBeat(frame) - allAt) * 9;
  const end = prog(frame, from + 25.2, from + 26);
  const cx = 960;
  const cy = 500;
  return (
    <Dark>
      <AbsoluteFill style={{opacity: 1 - end}}>
        <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute'}}>
          <defs>
            {/* the sea of languages: up close, every speck is an ℵ₁; packed in staggered rows, none touching */}
            <pattern id="sea2" width={36} height={48} patternUnits="userSpaceOnUse" patternTransform={`translate(${drift} 0)`}>
              {[
                {x: 2, y: 20},
                {x: 20, y: 44},
                {x: -16, y: 44},
              ].map((q, k) => (
                <text key={k} x={q.x} y={q.y} fontFamily={SERIF} fontWeight={700} fontSize={25} fill={CRED} opacity={0.9}>
                  ℵ<tspan fontSize="0.6em" dy="0.25em">1</tspan>
                </text>
              ))}
            </pattern>
            <filter id="decidableGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation={10} />
            </filter>
          </defs>
          <rect width={WIDTH} height={HEIGHT} fill="url(#sea2)" opacity={sea} />
          <g transform={`translate(${cx}, ${cy}) scale(${zoomOut})`} opacity={1 - 0.75 * prog(frame, allAt, allAt + 0.3)}>{/* stays dimmed under the sea: the eye goes to what lies outside */}
            {[...CLASSES].reverse().map((c) => {
              const i = CLASSES.indexOf(c);
              const at = from + i * RING_STEP;
              const p = prog(frame, at, at + 0.6, Easing.out(Easing.back(1.4)));
              if (p <= 0) return null;
              const hit = decay(frame, at, 8);
              const swell = i === 2 ? decidable : 0;
              const r = p * (1 + swell * 0.05);
              return (
                <g key={c.name}>
                  <ellipse rx={c.rx * r} ry={c.ry * r} fill={BLACK} stroke={i === 3 ? CRED : WHITE} strokeWidth={4 + hit * 6 + swell * 14} />
                  {i === 2 && swell > 0.01 ? (
                    <>
                      {/* the glow of the swollen line, and an echo of it running outwards */}
                      <ellipse rx={c.rx * r} ry={c.ry * r} fill="none" stroke={WHITE} strokeWidth={30} opacity={swell * 0.7} filter="url(#decidableGlow)" />
                      <ellipse rx={c.rx * (1 + echo * 0.22)} ry={c.ry * (1 + echo * 0.22)} fill="none" stroke={WHITE} strokeWidth={6} opacity={(1 - echo) * 0.8} />
                    </>
                  ) : null}
                  <text y={-c.ry * p + 44} textAnchor="middle" fontFamily={MONO} fontWeight={700} fontSize={28} fill={WHITE}>
                    {c.name}
                  </text>
                  <text y={-c.ry * p + 78} textAnchor="middle" fontFamily={LABEL} fontSize={22} fill={DIMC}>
                    {c.ja}：{c.who}
                  </text>
                </g>
              );
            })}
            {CLASSES.map((c, i) => {
              const at = from + i * RING_STEP + 0.4;
              return c.ex.map((e, k) => {
                const t = prog(frame, at + k * POP, at + k * POP + 0.3, Easing.out(Easing.back(2)));
                if (t <= 0) return null;
                const {x, y} = examplePos(i, k, c.ex.length);
                return (
                  <text
                    key={`${i}-${k}`}
                    x={x}
                    y={y}
                    textAnchor="middle"
                    fontFamily={LABEL}
                    fontWeight={i === 3 ? 700 : 500}
                    fontSize={i === 0 ? 24 : 23}
                    fill={i === 3 ? CRED : GOLD}
                    stroke={BLACK}
                    strokeWidth={10}
                    paintOrder="stroke"
                    strokeLinejoin="round"
                    transform={`translate(${x} ${y}) scale(${t}) translate(${-x} ${-y})`}
                  >
                    {subbed(e)}
                  </text>
                );
              });
            })}
          </g>
          {/* languages beyond every machine, surfacing in the sea one per beat */}
          {BEYOND.map((e, k) => {
            const at = allAt + 4 + k;
            const t = prog(frame, at, at + 0.3, Easing.out(Easing.back(2)));
            if (t <= 0) return null;
            const h = decay(frame, at, 6);
            return (
              <g key={k} transform={`translate(${e.x} ${e.y}) scale(${t * (1 + h * 0.12)})`}>
                <text textAnchor="middle" y={10} fontFamily={LABEL} fontWeight={700} fontSize={28} fill={WHITE} stroke={BLACK} strokeWidth={12} paintOrder="stroke" strokeLinejoin="round">
                  {subbed(e.t)}
                </text>
                <text textAnchor="middle" y={44} fontFamily={MONO} fontWeight={700} fontSize={18} letterSpacing="0.15em" fill={CRED} stroke={BLACK} strokeWidth={8} paintOrder="stroke">
                  UNRECOGNIZABLE
                </text>
              </g>
            );
          })}
        </svg>
        <Caption frame={frame} at={from + 9} until={from + 13.5} x={960} y={920} color={WHITE} size={38} weight={700}>
          決定可能の外側：どの入力にも必ず答えるプログラムは作れない
        </Caption>
        <ClassLabel frame={frame} at={allAt} until={allAt + 3.5} big y={540} name="全ての言語" cls="UNCOUNTABLE INFINITY" color={WHITE} accent={CRED} bg="rgba(5,5,7,0.88)" scale={1.2} settle />
        <Caption frame={frame} at={allAt + 4} until={from + 26} x={960} y={920} color={CRED} size={40} weight={700}>
          {/* a dark band, so the red words read over the red sea */}
          <span style={{background: 'rgba(5,5,7,0.88)', padding: '6px 24px'}}>外側には、どんな機械にも認識できない言語が果てしなく広がる</span>
        </Caption>
      </AbsoluteFill>
      <Panel
        frame={frame}
        theme="dark"
        until={from + 2 * RING_STEP}
        rows={[
          {
            k: 'MAP',
            v: (
<>言語クラスの包含関係</>
            ),
            at: from,
          },
        ]}
      />
    </Dark>
  );
};

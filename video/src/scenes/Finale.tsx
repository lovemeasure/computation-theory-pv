import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, Easing, interpolate} from 'remotion';
import {useTitleBitmap} from '../components/TitleBitmap';
import {TitleText} from '../components/Title';
import {b, clamp, decay, lerp, prog} from '../lib/anim';
import {HEIGHT, WIDTH, frameToBeat, range} from '../lib/beats';
import {LABEL, MONO} from '../lib/fonts';
import {TERM_BG as BG, TERM_DIM as DIMC, TERM_FG as FG, TERM_RED as RED} from '../lib/palette';
import {Editor, MCOLS, MROWS, MemoryTimes, TITLE_CELLS, drawMemory} from './Intro';

// Finale (PV beats 586–628, 3:44–4:00).
//  586–598 the tape rewinds: the head runs back over the whole video (one cell per beat, half, quarter, then a blur);
//          the scene under the head plays behind the tape
//  598–602 the first cell opens into memory; the head writes the title again; flash on 602
//  606     "この計算はまだ止まらない"
//  609–    the terminal from the start is still running
//  612     「PV」 pops in beside the title, which slides to centre 「計算理論PV」 (612.5–613.25); credits on 614; fade out


const TITLE_SIZE = TITLE_CELLS * 12;

// The video, cell by cell, from the end back to the start; `at` is the PV beat of that scene, shown behind the tape.
const CELLS: {t: string; at?: number}[] = [
  {t: 'P対NP問題', at: 576},
  {t: 'NP完全', at: 558},
  {t: 'PSPACE', at: 550},
  {t: '巡回セールスマン', at: 542},
  {t: '部分和', at: 536},
  {t: '3SAT', at: 532},
  {t: 'ハミルトン路', at: 527},
  {t: 'NP困難', at: 520},
  {t: 'P = NP ?', at: 512},
  {t: 'クリーク', at: 498},
  {t: '充足可能性', at: 488},
  {t: 'NP完全', at: 483},
  {t: '数独', at: 470},
  {t: 'P と NP', at: 460},
  {t: '2³⁰⁰', at: 450},
  {t: '指数爆発', at: 444},
  {t: 'ライスの定理', at: 427},
  {t: '帰着', at: 416},
  {t: '多対一帰着', at: 404},
  {t: '認識不能', at: 392},
  {t: '決定不能', at: 380},
  {t: '作れないもの', at: 362},
  {t: '停止性問題', at: 353},
  {t: '矛盾', at: 345},
  {t: '対角線論法', at: 337},
  {t: 'H を仮定', at: 329},
  {t: 'クワイン', at: 320},
  {t: '可算無限', at: 313},
  {t: 'チューリング完全', at: 303},
  {t: 'ルール110', at: 299},
  {t: '万能TM', at: 284},
  {t: '入れ子の U', at: 276},
  {t: '1936', at: 262},
  {t: 'テーゼ', at: 256},
  {t: 'λ計算', at: 243},
  {t: '2 ＋ 3', at: 238},
  {t: 'チューリングマシン', at: 229},
  {t: '無限のテープ', at: 214},
  {t: 'スタック', at: 200},
  {t: '回文', at: 188},
  {t: 'PDA ＝ CFG', at: 182},
  {t: '文脈自由文法', at: 178.5},
  {t: 'PDA', at: 170},
  {t: '非正規言語', at: 160},
  {t: 'ポンピング補題', at: 155},
  {t: '正規言語', at: 140},
  {t: '変換', at: 128},
  {t: '正規表現', at: 112},
  {t: 'NFA', at: 100},
  {t: 'DFA', at: 86},
  {t: '言語', at: 69},
  {t: '問い', at: 54},
  {t: 'テープ', at: 48},
  {t: '紙と鉛筆', at: 42},
  {t: '記憶・制御・入出力', at: 36},
  {t: 'チップ', at: 30},
  {t: 'メモリ', at: 17},
  {t: '機械語', at: 10},
  {t: 'アセンブリ', at: 5},
  {t: '高級言語', at: 1},
  {t: ''},
];
const CW = 360;
const REWIND_FROM = 586;
// The head steps one cell per beat, then per half beat, then per quarter beat; then the tape blurs to the start.
const STEPS = [...range(586, 590), ...range(590, 592, 0.5), ...range(592, 594, 0.25)];
const SLOW_UNTIL = 594;
const REWIND_TO = 597.5;
const MEMORY: MemoryTimes = {fillFrom: 597.5, writeFrom: 598.25, writeTo: 601.75, flash: 602};

// Index of the cell under the head (fractional), and beats since the head reached it.
const cellAt = (beat: number): {pos: number; since: number} => {
  if (beat < REWIND_FROM) return {pos: 0, since: 0};
  if (beat < SLOW_UNTIL) {
    const k = STEPS.filter((s) => s <= beat).length - 1;
    const gap = (STEPS[k + 1] ?? SLOW_UNTIL) - STEPS[k];
    const u = (beat - STEPS[k]) / (gap * 0.5);
    // snap to the next cell on each step
    return {pos: k + Easing.out(Easing.cubic)(Math.min(1, u)), since: Math.max(0, beat - STEPS[k] - gap * 0.5)};
  }
  const t = Easing.in(Easing.quad)(interpolate(beat, [SLOW_UNTIL, REWIND_TO], [0, 1], clamp));
  return {pos: lerp(STEPS.length, CELLS.length - 1, t), since: 0};
};

const Rewind: React.FC<{frame: number; scene: (beat: number) => React.ReactNode}> = ({frame, scene}) => {
  const beat = frameToBeat(frame);
  const {pos, since} = cellAt(beat);
  const speed = beat >= SLOW_UNTIL ? interpolate(beat, [SLOW_UNTIL, SLOW_UNTIL + 0.5, REWIND_TO - 0.5, REWIND_TO], [0, 1, 1, 0], clamp) : 0;
  const open = prog(frame, 597, REWIND_TO + 0.25, Easing.in(Easing.cubic));
  const zoom = lerp(1, 6, open);
  // the head bobs on every step, and keeps bobbing through the blur (a quarter beat each), smaller and smaller
  const fade = (x: number) => (x < SLOW_UNTIL ? 1 : Math.exp(-(x - SLOW_UNTIL) * 1.2));
  const hit = Math.max(0, ...[...STEPS, ...range(SLOW_UNTIL, REWIND_TO + 1, 0.25)].map((x) => decay(frame, x, 4) * fade(x)));
  // the scene under the head plays behind the tape, running backwards
  const under = CELLS[Math.min(CELLS.length - 1, Math.round(pos))];
  return (
    <AbsoluteFill style={{opacity: 1 - prog(frame, REWIND_TO, REWIND_TO + 0.25)}}>
      {under.at !== undefined ? (
        <AbsoluteFill style={{opacity: 0.32 + speed * 0.2, filter: `blur(${2 + speed * 4}px)`, transform: 'scale(1.04)'}}>
          {scene(under.at - since * 0.8)}
        </AbsoluteFill>
      ) : null}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at center, rgba(4,5,7,0.25) 0%, rgba(4,5,7,0.85) 75%)'}} />
      <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute'}}>
        <filter id="rewindblur" x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation={`${speed * 18} 0`} />
        </filter>
        <g transform={`translate(${WIDTH / 2}, 560) scale(${zoom})`}>
          <g filter={speed > 0.05 ? 'url(#rewindblur)' : undefined}>
            {CELLS.map((c, k) => {
              // the tape runs to the right as the head goes back
              const x = (pos - k) * CW;
              if (Math.abs(x) > WIDTH) return null;
              const on = Math.abs(x) < CW / 2;
              return (
                <g key={k} transform={`translate(${x}, 0)`}>
                  <rect x={-CW / 2} y={-130} width={CW} height={260} fill={on ? 'rgba(255,59,78,0.25)' : 'rgba(4,5,7,0.55)'} stroke={FG} strokeWidth={4} />
                  <text y={16} textAnchor="middle" fontFamily={LABEL} fontWeight={700} fontSize={Math.min(48, (CW - 40) / Math.max(1, c.t.length))} fill={on ? FG : DIMC}>
                    {c.t}
                  </text>
                </g>
              );
            })}
          </g>
          <polygon points="-34,-190 34,-190 0,-144" fill={RED} transform={`scale(${1 + hit * 0.3})`} />
        </g>
      </svg>
      <div style={{position: 'absolute', left: 0, right: 0, top: 160, textAlign: 'center', fontFamily: MONO, fontSize: 44, letterSpacing: '0.3em', color: DIMC, opacity: 1 - open}}>
        ◀◀ REWIND
      </div>
    </AbsoluteFill>
  );
};

const Memory: React.FC<{frame: number}> = ({frame}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const bm = useTitleBitmap(MCOLS, MROWS, TITLE_CELLS);
  useLayoutEffect(() => {
    const g = ref.current?.getContext('2d');
    if (g && bm) drawMemory(g, frame, bm, MEMORY);
  }, [bm, frame]);
  return <canvas ref={ref} width={WIDTH} height={HEIGHT} style={{position: 'absolute', left: 0, top: 0, opacity: 1 - prog(frame, 604, 606)}} />;
};

export const Finale: React.FC<{frame: number; scene: (beat: number) => React.ReactNode}> = ({frame, scene}) => {
  const beat = frameToBeat(frame);
  const rise = prog(frame, 610, 611, Easing.out(Easing.cubic));
  const copy = interpolate(frame, [b(606), b(606) + 8], [0, 1], clamp);
  const editor = prog(frame, 610.5, 611.5);
  // the credits come up softly, over three beats, after 「計算理論PV」 has settled
  const credits = prog(frame, 614, 617, Easing.inOut(Easing.sin));
  const fadeOut = interpolate(frame, [b(624), b(627.2)], [0, 1], clamp);
  const flash = decay(frame, 602, 10) * 0.6;
  return (
    <AbsoluteFill style={{backgroundColor: BG}}>
      {beat < REWIND_TO + 0.5 ? <Rewind frame={frame} scene={scene} /> : null}
      {beat >= MEMORY.fillFrom && beat < 606 ? <Memory frame={frame} /> : null}
      <AbsoluteFill style={{transform: `translateY(${-rise * 300}px) scale(${lerp(1, 0.62, rise)})`}}>
        <TitleText frame={frame} arrive={602} x={WIDTH / 2} y={540} size={TITLE_SIZE} opacity={prog(frame, 602, 603.5)} pv={612} />
      </AbsoluteFill>
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: lerp(820, 400, rise),
          textAlign: 'center',
          fontFamily: LABEL,
          fontWeight: 700,
          fontSize: 56,
          letterSpacing: '0.1em',
          color: FG,
          opacity: copy,
          transform: `translateY(${(1 - copy) * 16}px)`,
        }}
      >
        この計算はまだ止まらない
      </div>
      {/* the program from the beginning, still running */}
      {editor > 0 ? (
        <div style={{position: 'absolute', left: 0, top: 0, width: WIDTH, height: HEIGHT, transformOrigin: '960px 0', transform: `translate(0, ${470 + (1 - editor) * 40}px) scale(0.42)`, opacity: editor}}>
          <Editor frame={frame} />
        </div>
      ) : null}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 134,
          textAlign: 'center',
          fontFamily: LABEL,
          fontSize: 24,
          lineHeight: 1.7,
          color: '#fff',
          opacity: credits,
          transform: `translateY(${(1 - credits) * 10}px)`,
        }}
      >
        BGM：&quot;LOGIC MAGIC&quot; Prod.Ucchii0　／　効果音：OtoLogic　／　作成：Claude Opus 5.5 &amp; 愛計
      </div>
      <AbsoluteFill style={{backgroundColor: '#fff', opacity: flash, pointerEvents: 'none'}} />
      <AbsoluteFill style={{backgroundColor: '#000', opacity: fadeOut, pointerEvents: 'none'}} />
    </AbsoluteFill>
  );
};

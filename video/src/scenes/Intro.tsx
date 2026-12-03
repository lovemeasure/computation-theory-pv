import React, {useLayoutEffect, useRef} from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {Grain, Vignette} from '../components/Grain';
import {Bitmap, useTitleBitmap} from '../components/TitleBitmap';
import {TitleText} from '../components/Title';
import {Panel} from '../components/Panel';
import {Pt, b, clamp, decay, hash, lerp, prog} from '../lib/anim';
import {FPS, HEIGHT, PRELUDE_SEC, WIDTH, frameToBeat, range} from '../lib/beats';
import {ASM} from '../lib/asm';
import {LABEL, MONO, SERIF} from '../lib/fonts';
import {PAPER as PAPER_BG, TERM_BG as BG, TERM_DIM as DIMC, TERM_FG as FG, TERM_RED as RED} from '../lib/palette';

// Intro: 0:00–0:27 (3 s of silence, then beats 0–62). This video is itself a computation; walk down to the machine,
// then abstract it.
//  prelude  silence (3 s): ./計算理論 is run; it prints its own source (the program that draws this video), and the
//           song starts when it starts computing
//  0–13   descend the layers: high-level language → assembly → machine code → memory (one per 5 beats)
//  13–22  the 0s and 1s are memory; a write head rasters the title 「計算理論」 into it; flash on 22
//  26–32  zoom out: that memory is one block of a chip with tens of billions of switches
//  32–38  strip it down: memory, control (finitely many states), reading and writing
//  38–50  1936: a person computing with paper and pencil; the paper folds into a tape,
//         the pencil becomes the head, the person's state of mind becomes the state
//  50–60  questions appear above the tape
//  60–62  whip to white: hand-off to the automata section


// Same size as the title written into memory (36 cells of 12 px).
const TITLE_SIZE = 432;
const TITLE_Y = 540;

// ---------- the program that draws this video (scripts/asm/keisan_riron.c) ----------

export const SOURCE = [
  '#include "計算理論.h"',
  'void 計算理論(色 画面[]) {',
  '  for (int t = 1; t <= 7290; t++) {',
  '    for (int p = 0; p < 1920 * 1080; p++)',
  '      画面[p] = 計算する(t, p);',
  '    書き出す(画面);',
  '  }',
  '}',
];
// Already compiled; running it first prints its own source (like the quines later on), then it draws this video.
const RUN = './計算理論.pv';

// The silent prelude, in frames: the command is typed and run, the source streams out, and the song starts
// when the program starts computing.
const ENTER = PRELUDE_SEC * FPS;
const RUN_AT = [6, 26];
// Enter, a moment after the last key (the keystrokes are sounds too: scripts/sfx.py uses the same frames)
const ENTER_KEY = 32;
// Enter, then a second of silence before anything happens; then one line of the source every PRINT_STEP frames
const PRINT_AT = 54;
const PRINT_STEP = 3;
// the gauge of layers fades in two beats before the song: each layer is in focus for about five beats
const GAUGE_AT = -2;

// Typed characters by a frame, with an uneven rhythm like a person typing.
const typedChars = (frame: number, [f0, f1]: number[], n: number) => {
  if (frame <= f0) return 0;
  if (frame >= f1) return n;
  let total = 0;
  const w = range(0, n).map((k) => 0.4 + hash(k * 1.7 + n) * 1.2);
  const sum = w.reduce((a, x) => a + x, 0);
  const at = ((frame - f0) / (f1 - f0)) * sum;
  for (let k = 0; k < n; k++) {
    total += w[k];
    if (total > at) return k;
  }
  return n;
};

// A terminal: the program is shown with cat and run. After Enter the running lines glow (also in the finale).
export const Editor: React.FC<{frame: number}> = ({frame}) => {
  const runTyped = typedChars(frame, RUN_AT, RUN.length);
  const entered = frame >= ENTER_KEY;
  const started = frame >= PRINT_AT;
  const printed = started ? Math.min(SOURCE.length, Math.floor((frame - PRINT_AT) / PRINT_STEP) + 1) : 0;
  const run = frame >= ENTER;
  // a block cursor as tall as the line (the ▮ glyph was small)
  const caret = (
    <span style={{display: 'inline-block', width: 20, height: 40, marginLeft: 4, verticalAlign: -6, background: Math.floor(frame / 16) % 2 === 0 ? FG : 'transparent'}} />
  );
  // the double loop spins (for t → for p → 画面[p] = … → 書き出す; the inner loop counted as one pass), at the speed of
  // the assembly and machine code below
  const exec = run ? 2 + (Math.floor(Math.max(0, frameToBeat(frame)) * 6) % 4) : -1;
  const prompt = <span style={{color: RED}}>$ </span>;
  return (
    <div
      style={{
        position: 'absolute',
        left: 330,
        top: 190,
        width: 1260,
        height: 700,
        border: `3px solid ${FG}`,
        borderRadius: 14,
        background: '#0b0e15',
        fontFamily: `${MONO}, "Noto Sans JP"`,
        fontVariantLigatures: 'none',
      }}
    >
      <div style={{display: 'flex', gap: 14, padding: '18px 24px', borderBottom: `2px solid #222a3a`, alignItems: 'center'}}>
        {[RED, DIMC, DIMC].map((c, k) => (
          <div key={k} style={{width: 18, height: 18, borderRadius: 9, background: c}} />
        ))}
      </div>
      <div style={{padding: '22px 40px', fontSize: 40, lineHeight: 1.45, whiteSpace: 'pre', color: FG}}>
        <div style={{color: started ? DIMC : FG}}>
          {prompt}
          {RUN.slice(0, runTyped)}
          {!entered ? caret : null}
        </div>
        {/* after Enter, only the cursor blinks on the next line until the output starts */}
        {entered && !started ? <div>{caret}</div> : null}
        {/* the program's own output: its source */}
        {SOURCE.slice(0, printed).map((l, i) => {
          const on = i === exec;
          // the loop being run glows; the rest dims a little
          const inLoop = run && i >= 2 && i <= 6;
          return (
            <div
              key={i}
              style={{
                color: on ? FG : inLoop ? '#dfe5f3' : run ? DIMC : '#c9d1e3',
                background: on ? 'rgba(255,59,78,0.32)' : 'transparent',
                boxShadow: on ? `inset 6px 0 0 ${RED}` : 'none',
                textShadow: on ? `0 0 14px ${RED}, 0 0 4px rgba(255,255,255,0.8)` : 'none',
              }}
            >
              {l}
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ---------- the layers below: assembly, machine code ----------
// Both are real: scripts/asm/keisan_riron.c compiled by clang for x86-64.

// The inner loop (screen[p] = compute(t, p)) runs from 0x30 to the jne at 0x49.
const LOOP = ASM.filter((l) => parseInt(l.addr, 16) >= 0x30 && parseInt(l.addr, 16) <= 0x49);
const execAddr = (frame: number, from: number) => {
  const k = Math.floor(Math.max(0, frameToBeat(frame) - from) * 6);
  return LOOP[k % LOOP.length].addr;
};

const Assembly: React.FC<{frame: number}> = ({frame}) => {
  const pc = execAddr(frame, 3.5);
  const half = Math.ceil(ASM.length / 2);
  return (
    <div style={{position: 'absolute', inset: 0, display: 'flex', justifyContent: 'center', gap: 90, paddingTop: 245}}>
      {[ASM.slice(0, half), ASM.slice(half)].map((col, c) => (
        <div key={c} style={{fontFamily: `${MONO}, "Noto Sans JP"`, fontSize: 30, lineHeight: 1.42, whiteSpace: 'pre', fontVariantLigatures: 'none'}}>
          {col.map((l) => {
            const on = l.addr === pc;
            const inLoop = LOOP.includes(l);
            return (
              <div key={l.addr} style={{color: on ? FG : inLoop ? '#c9d1e3' : DIMC, background: on ? 'rgba(255,59,78,0.35)' : 'transparent', padding: '0 12px'}}>
                <span style={{color: on ? RED : '#4d576b'}}>{l.addr.padStart(2, '0')} </span>
                {l.asm}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
};

const MachineCode: React.FC<{frame: number}> = ({frame}) => {
  const pc = execAddr(frame, 8.5);
  const bytes = ASM.flatMap((l) => l.bytes.map((x) => ({x, addr: l.addr})));
  const rows = range(0, Math.ceil(bytes.length / 16));
  return (
    <div style={{position: 'absolute', inset: 0, display: 'flex', justifyContent: 'center', alignItems: 'flex-start', paddingTop: 340, fontFamily: MONO, fontSize: 46, lineHeight: 1.6}}>
      <div>
        {rows.map((r) => (
          <div key={r} style={{whiteSpace: 'pre'}}>
            <span style={{color: '#4d576b'}}>{(r * 16).toString(16).padStart(4, '0')} </span>
            {bytes.slice(r * 16, r * 16 + 16).map((b, k) => (
              <span key={k} style={{color: b.addr === pc ? FG : DIMC, background: b.addr === pc ? 'rgba(255,59,78,0.35)' : 'transparent'}}>
                {b.x}{' '}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};

// ---------- memory: a grid of bits; the title is written into it ----------

export const MCOLS = 160;
export const MROWS = 90;
export const TITLE_CELLS = 36;
const MCELL = 12;

// Beats of the memory sequence: bits pour in, the head writes the title, the title flashes.
export type MemoryTimes = {fillFrom: number; writeFrom: number; writeTo: number; flash: number};
const INTRO_TIMES: MemoryTimes = {fillFrom: 13, writeFrom: 15, writeTo: 21.5, flash: 22};

const randBit = (i: number, beat: number) => (hash(i * 0.731 + Math.floor(beat * 4) * 13.1) > 0.5 ? 1 : 0);

export const drawMemory = (g: CanvasRenderingContext2D, frame: number, bm: Bitmap, times: MemoryTimes = INTRO_TIMES) => {
  const {fillFrom, writeFrom: WRITE_FROM, writeTo: WRITE_TO, flash} = times;
  const beat = frameToBeat(frame);
  g.fillStyle = BG;
  g.fillRect(0, 0, WIDTH, HEIGHT);
  // the moment the title lands, everything behind it goes black
  if (beat >= flash) return;
  g.font = `${MCELL - 2}px "${MONO}"`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const head = interpolate(beat, [WRITE_FROM, WRITE_TO], [0, MROWS], clamp);
  const fill = interpolate(beat, [fillFrom, fillFrom + 2], [0, 1], clamp); // the bits pour in from the layer above
  for (let r = 0; r < MROWS; r++) {
    for (let c = 0; c < MCOLS; c++) {
      const i = r * MCOLS + c;
      if (hash(i * 0.37) > fill) continue;
      const x = c * MCELL + MCELL / 2;
      const y = r * MCELL + MCELL / 2;
      const ink = bm.bits[i] === 1;
      let bit: number;
      let color: string;
      if (r < Math.floor(head)) {
        bit = ink ? 1 : 0;
        color = ink ? FG : '#1f2633';
      } else if (r === Math.floor(head) && beat < WRITE_TO) {
        bit = randBit(i, beat * 3);
        color = RED;
      } else {
        bit = randBit(i, beat);
        color = bit ? '#5d6880' : '#2b3345';
      }
      g.fillStyle = color;
      g.fillText(bit ? '1' : '0', x, y);
    }
  }
  if (beat >= WRITE_FROM && beat < WRITE_TO) {
    const y = Math.floor(head) * MCELL;
    g.fillStyle = 'rgba(255,59,78,0.18)';
    g.fillRect(0, y - 1, WIDTH, MCELL + 2);
    g.fillStyle = RED;
    g.fillRect(0, y + MCELL + 1, WIDTH, 2);
  }
};

// ---------- the chip around that memory ----------

const BW = 1920 * 1.18;
const BH = 1080 * 1.18;
const CHIP = 6; // blocks from the centre to the edge

const drawChip = (g: CanvasRenderingContext2D, frame: number, bm: Bitmap) => {
  const beat = frameToBeat(frame);
  const zt = prog(frame, 26, 31.5, Easing.inOut(Easing.cubic));
  const z = Math.exp(lerp(Math.log(1), Math.log(0.052), zt));
  const strip = prog(frame, 32, 34, Easing.in(Easing.quad));
  g.fillStyle = BG;
  g.fillRect(0, 0, WIDTH, HEIGHT);
  const cx = WIDTH / 2;
  const cy = HEIGHT / 2;
  const sx = (wx: number) => cx + wx * z;
  const sy = (wy: number) => cy + wy * z;
  // buses between blocks, with signals running along them
  g.lineWidth = Math.max(1, 40 * z);
  for (let k = -CHIP; k <= CHIP + 1; k++) {
    const keep = hash(k * 9.1) > strip;
    if (!keep) continue;
    const gx = (k - 0.5) * BW;
    const gy = (k - 0.5) * BH;
    g.strokeStyle = 'rgba(139,150,173,0.35)';
    g.beginPath();
    g.moveTo(sx(gx), sy(-(CHIP + 0.5) * BH));
    g.lineTo(sx(gx), sy((CHIP + 0.5) * BH));
    g.moveTo(sx(-(CHIP + 0.5) * BW), sy(gy));
    g.lineTo(sx((CHIP + 0.5) * BW), sy(gy));
    g.stroke();
    for (let s = 0; s < 3; s++) {
      // Signals run along the bus on screen, not in chip coordinates: chip coordinates shrink toward the centre with
      // the zoom, which made the signals (smeared by the motion blur) drift diagonally. Each one loops over the part
      // of its bus that is on screen, so their number stays the same as the chip shrinks.
      const vertical = (k + s) % 2 === 1;
      const lo = vertical ? Math.max(-100, sy(-(CHIP + 0.5) * BH)) : Math.max(-100, sx(-(CHIP + 0.5) * BW));
      const hi = vertical ? Math.min(HEIGHT + 100, sy((CHIP + 0.5) * BH)) : Math.min(WIDTH + 100, sx((CHIP + 0.5) * BW));
      const u = (beat * (0.6 + hash(k * 3 + s) * 0.8) * 0.45 + hash(k * 7 + s)) % 1;
      const along = lerp(lo, hi, u);
      // smaller than the chip's own scale up close (they stood out), but not too small once the chip is far away, or
      // the motion blur smears them out of sight
      const r = Math.max(3.5, 45 * z);
      g.fillStyle = s === 0 ? RED : FG;
      g.beginPath();
      if (vertical) g.arc(sx(gx), along, r, 0, Math.PI * 2);
      else g.arc(along, sy(gy), r, 0, Math.PI * 2);
      g.fill();
    }
  }
  for (let i = -CHIP; i <= CHIP; i++) {
    for (let j = -CHIP; j <= CHIP; j++) {
      const id = (i + 20) * 41 + (j + 20);
      if (!(i === 0 && j === 0) && hash(id * 1.9) < strip) continue;
      const x0 = sx(i * BW - 960);
      const y0 = sy(j * BH - 540);
      const w = 1920 * z;
      const h = 1080 * z;
      if (x0 > WIDTH || y0 > HEIGHT || x0 + w < 0 || y0 + h < 0) continue;
      if (i === 0 && j === 0) {
        if (z > 0.6) continue; // drawn by drawMemory while the camera is close
        g.fillStyle = BG;
        g.fillRect(x0, y0, w, h);
        g.fillStyle = FG;
        const cw = w / MCOLS;
        const ch = h / MROWS;
        for (let k = 0; k < bm.bits.length; k++) {
          if (!bm.bits[k]) continue;
          g.fillRect(x0 + (k % MCOLS) * cw, y0 + Math.floor(k / MCOLS) * ch, Math.max(0.6, cw), Math.max(0.6, ch));
        }
        g.strokeStyle = RED;
        g.lineWidth = Math.max(1.5, 8 * z);
        g.strokeRect(x0, y0, w, h);
        continue;
      }
      g.strokeStyle = 'rgba(244,247,255,0.55)';
      g.lineWidth = Math.max(1, 6 * z);
      g.strokeRect(x0, y0, w, h);
      const kind = Math.floor(hash(id * 3.3) * 3);
      g.strokeStyle = 'rgba(139,150,173,0.5)';
      g.lineWidth = Math.max(0.6, 4 * z);
      g.beginPath();
      const n = 14;
      for (let m = 1; m < n; m++) {
        if (kind === 0) {
          // memory-like: regular rows
          g.moveTo(x0 + w * 0.06, y0 + (h * m) / n);
          g.lineTo(x0 + w * 0.94, y0 + (h * m) / n);
        } else if (kind === 1) {
          // a regular array of cells
          g.moveTo(x0 + (w * m) / n, y0 + h * 0.08);
          g.lineTo(x0 + (w * m) / n, y0 + h * 0.92);
        } else {
          // logic: random orthogonal wiring
          const ax = x0 + hash(id + m * 1.3) * w;
          const ay = y0 + hash(id + m * 2.9) * h;
          const bx = x0 + hash(id + m * 4.1) * w;
          const by = y0 + hash(id + m * 5.7) * h;
          g.moveTo(ax, ay);
          g.lineTo(bx, ay);
          g.lineTo(bx, by);
        }
      }
      g.stroke();
      // a few switches flipping
      const flick = Math.floor(beat * 8);
      g.fillStyle = RED;
      for (let m = 0; m < 3; m++) {
        if (hash(id * 5 + m + flick) > 0.5) continue;
        const r = Math.max(1.5, 26 * z);
        g.fillRect(x0 + hash(id * 7 + m + flick) * w - r / 2, y0 + hash(id * 11 + m + flick) * h - r / 2, r, r);
      }
    }
  }
  // the package outline and its pins
  const ex = (CHIP + 0.6) * BW;
  const ey = (CHIP + 0.6) * BH;
  g.globalAlpha = 1 - strip;
  g.strokeStyle = FG;
  g.lineWidth = 3;
  g.strokeRect(sx(-ex), sy(-ey), 2 * ex * z, 2 * ey * z);
  for (let k = 0; k < 40; k++) {
    const u = sx(-ex) + ((k + 0.5) / 40) * 2 * ex * z;
    const v = sy(-ey) + ((k + 0.5) / 40) * 2 * ey * z;
    g.beginPath();
    g.moveTo(u, sy(-ey));
    g.lineTo(u, sy(-ey) - 24);
    g.moveTo(u, sy(ey));
    g.lineTo(u, sy(ey) + 24);
    g.moveTo(sx(-ex), v);
    g.lineTo(sx(-ex) - 24, v);
    g.moveTo(sx(ex), v);
    g.lineTo(sx(ex) + 24, v);
    g.stroke();
  }
  g.globalAlpha = 1;
};

const MemoryCanvas: React.FC<{frame: number; bm: Bitmap}> = ({frame, bm}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const beat = frameToBeat(frame);
  useLayoutEffect(() => {
    const g = ref.current?.getContext('2d');
    if (!g) return;
    const z = Math.exp(lerp(0, Math.log(0.052), prog(frame, 26, 31.5, Easing.inOut(Easing.cubic))));
    if (beat < 26) drawMemory(g, frame, bm);
    else {
      drawChip(g, frame, bm);
      if (z > 0.6) {
        // the memory block itself, scaled with the camera
        g.save();
        g.translate(WIDTH / 2, HEIGHT / 2);
        g.scale(z, z);
        g.translate(-WIDTH / 2, -HEIGHT / 2);
        drawMemory(g, frame, bm);
        g.restore();
      }
    }
  }, [beat, bm, frame]);
  return <canvas ref={ref} width={WIDTH} height={HEIGHT} style={{position: 'absolute', left: 0, top: 0}} />;
};

// Descend the layers: each is a full screen stacked below the previous one.
const Layers: React.FC<{frame: number; bm: Bitmap}> = ({frame, bm}) => {
  const cam = [3, 8, 13].reduce((acc, at) => acc + prog(frame, at, at + 0.75, Easing.out(Easing.cubic)), 0);
  const names = ['高級言語', 'アセンブリ', '機械語'];
  const beat = frameToBeat(frame);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{transform: `translateY(${-cam * HEIGHT}px)`}}>
        <AbsoluteFill>
          <Editor frame={frame} />
        </AbsoluteFill>
        {beat >= 2.5 ? (
          <AbsoluteFill style={{top: HEIGHT}}>
            <Assembly frame={frame} />
          </AbsoluteFill>
        ) : null}
        {beat >= 7.5 ? (
          <AbsoluteFill style={{top: HEIGHT * 2}}>
            <MachineCode frame={frame} />
          </AbsoluteFill>
        ) : null}
        {beat >= 12.5 ? (
          <AbsoluteFill style={{top: HEIGHT * 3}}>
            <MemoryCanvas frame={frame} bm={bm} />
          </AbsoluteFill>
        ) : null}
      </AbsoluteFill>
      {/* the name of the current layer, and a gauge of depth */}
      {beat >= GAUGE_AT && beat < 13.75 ? (
        <div style={{position: 'absolute', left: 40, top: 40, padding: '10px 4px', fontFamily: LABEL, color: FG, background: 'rgba(4,6,11,0.85)', opacity: prog(frame, GAUGE_AT, GAUGE_AT + 0.75) * (1 - prog(frame, 13, 13.75))}}>
          {names.map((n, k) => {
            const on = Math.round(cam) === k;
            return (
              <div
                key={k}
                style={{
                  fontSize: on ? 44 : 28,
                  fontWeight: on ? 700 : 500,
                  color: on ? FG : DIMC,
                  lineHeight: 1.5,
                  padding: '2px 18px',
                  borderLeft: `6px solid ${on ? RED : 'transparent'}`,
                  background: on ? 'rgba(4,6,11,0.75)' : 'transparent',
                }}
              >
                {n}
              </div>
            );
          })}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
const CORE = [
  {x: 300, w: 450, label: '記憶', sub: 'メモリ'},
  {x: 960, w: 650, label: '制御・演算', sub: '有限の状態'},
  {x: 1620, w: 450, label: '入出力', sub: '読み書き'},
];

const Core: React.FC<{frame: number}> = ({frame}) => {
  const out = prog(frame, 37.5, 38.5);
  return (
    <g opacity={1 - out}>
      {CORE.map((c, i) => {
        const p = prog(frame, 34 + i * 0.5, 34.75 + i * 0.5, Easing.out(Easing.back(1.6)));
        if (p <= 0) return null;
        return (
          <g key={i} transform={`translate(${c.x}, 540) scale(${p})`}>
            <rect x={-c.w / 2} y={-165} width={c.w} height={330} fill={BG} stroke={i === 1 ? RED : FG} strokeWidth={7} />
            <text y={14} textAnchor="middle" fontFamily={LABEL} fontWeight={700} fontSize={108} fill={FG}>
              {c.label}
            </text>
            <text y={106} textAnchor="middle" fontFamily={LABEL} fontSize={48} fill={DIMC}>
              {c.sub}
            </text>
          </g>
        );
      })}
      <g stroke={FG} strokeWidth={3} opacity={prog(frame, 36, 37)}>
        <line x1={525} x2={635} y1={540} y2={540} />
        <line x1={1285} x2={1395} y1={540} y2={540} />
      </g>
    </g>
  );
};

// ---------- paper and pencil → tape ----------

const PAPER = {x: 510, y: 240, w: 900, h: 480, cell: 60};
const ROW = 4; // the row the person writes in; it becomes the tape
const WRITES = ['1', '0', '1', '1', '0', '1'];
const COLS = PAPER.w / PAPER.cell;
const ROWS = PAPER.h / PAPER.cell;
const TAPE_CELL = 120;
const TAPE_Y = 640;
const FIRST_WRITE = 40;

const Pencil: React.FC<{tip: Pt; opacity: number}> = ({tip, opacity}) => (
  <g transform={`translate(${tip.x}, ${tip.y}) rotate(35)`} opacity={opacity} fill="none" stroke={FG} strokeWidth={3}>
    <path d="M0,0 L-12,-34 L12,-34 Z" fill={FG} />
    <rect x={-12} y={-250} width={24} height={216} />
    <rect x={-12} y={-286} width={24} height={36} fill={RED} stroke="none" />
  </g>
);

const PaperToTape: React.FC<{frame: number}> = ({frame}) => {
  const beat = frameToBeat(frame);
  const enter = prog(frame, 38, 39);
  // 0 = paper, 1 = tape
  const fold = prog(frame, 46, 48, Easing.inOut(Easing.cubic));
  const done = WRITES.filter((_, i) => beat >= FIRST_WRITE + i).length;
  // The working row is centred on column 6 once it becomes the tape.
  const cellPos = (col: number, row: number): Pt => {
    const px = PAPER.x + col * PAPER.cell + PAPER.cell / 2;
    const py = PAPER.y + row * PAPER.cell + PAPER.cell / 2;
    return {x: lerp(px, WIDTH / 2 + (col - 6) * TAPE_CELL, fold), y: lerp(py, TAPE_Y, fold)};
  };
  const size = lerp(PAPER.cell, TAPE_CELL, fold);
  // The pencil tip glides from cell to cell, arriving on each write.
  const tipCol = 1 + Math.min(WRITES.length - 1, Math.max(0, beat - FIRST_WRITE));
  const tip = cellPos(tipCol, ROW);
  const pencilOut = prog(frame, 46, 47);
  const head = prog(frame, 47, 48, Easing.out(Easing.back(1.6)));
  return (
    <g opacity={enter}>
      {/* the rest of the paper collapses away */}
      <g opacity={1 - fold} stroke={DIMC} strokeWidth={1.5}>
        <rect x={PAPER.x} y={PAPER.y} width={PAPER.w} height={PAPER.h} fill="none" stroke={FG} strokeWidth={3} />
        {range(1, COLS).map((c) => (
          <line key={`c${c}`} x1={PAPER.x + c * PAPER.cell} x2={PAPER.x + c * PAPER.cell} y1={PAPER.y} y2={PAPER.y + PAPER.h} />
        ))}
        {range(1, ROWS).map((r) => (
          <line key={`r${r}`} x1={PAPER.x} x2={PAPER.x + PAPER.w} y1={PAPER.y + r * PAPER.cell} y2={PAPER.y + r * PAPER.cell} />
        ))}
        {/* scribbles in the other rows: earlier calculations */}
        {range(0, 26).map((k) => {
          const col = Math.floor(hash(k * 3.1) * COLS);
          const row = Math.floor(hash(k * 5.3) * ROWS);
          if (row === ROW) return null;
          return (
            <text
              key={`s${k}`}
              x={PAPER.x + col * PAPER.cell + 30}
              y={PAPER.y + row * PAPER.cell + 42}
              textAnchor="middle"
              fontFamily={SERIF}
              fontStyle="italic"
              fontSize={34}
              fill={DIMC}
              stroke="none"
            >
              {['1', '0', '+', '=', '7', '3', '×'][k % 7]}
            </text>
          );
        })}
      </g>
      {/* the working row → the tape */}
      {range(0, COLS).map((col) => {
        const p = cellPos(col, ROW);
        const sym = col >= 1 && col - 1 < done ? WRITES[col - 1] : '';
        const show = sym;
        return (
          <g key={col} transform={`translate(${p.x}, ${p.y})`}>
            <rect x={-size / 2} y={-size / 2} width={size} height={size} fill="none" stroke={FG} strokeWidth={lerp(2, 3, fold)} />
            {show ? (
              <text y={size * 0.2} textAnchor="middle" fontFamily={fold > 0.5 ? MONO : SERIF} fontStyle={fold > 0.5 ? 'normal' : 'italic'} fontSize={size * 0.55} fill={FG}>
                {sym}
              </text>
            ) : null}
          </g>
        );
      })}
      <Pencil tip={tip} opacity={1 - pencilOut} />
      {head > 0 ? (
        <g transform={`translate(${WIDTH / 2}, ${TAPE_Y - TAPE_CELL / 2 - 14}) scale(${head})`}>
          <polygon points="-26,-36 26,-36 0,0" fill={RED} />
          <g transform="translate(0, -96)">
            <rect x={-70} y={-34} width={140} height={68} fill="none" stroke={FG} strokeWidth={3} />
            <text y={16} textAnchor="middle" fontFamily={SERIF} fontStyle="italic" fontSize={44} fill={FG}>
              q
            </text>
          </g>
        </g>
      ) : null}
    </g>
  );
};

// ---------- scene ----------

const QUESTIONS = [
  {at: 50, text: '計算とは、何か？'},
  {at: 52, text: '計算できないものは、あるか？'},
  {at: 54, text: '速く解けない問題は、あるか？'},
  {at: 56, text: 'その答えは、証明できるか？'},
  {at: 58, text: 'まずは、いちばん単純な機械から'},
];

export const Intro: React.FC<{frame?: number}> = ({frame: at}) => {
  const current = useCurrentFrame();
  const frame = at ?? current;
  const bm = useTitleBitmap(MCOLS, MROWS, TITLE_CELLS);
  if (!bm) return null;

  const titleOut = prog(frame, 25, 26.5, Easing.in(Easing.cubic));
  const whipX = interpolate(frame, [b(60), b(62)], [0, -2600], {...clamp, easing: Easing.in(Easing.cubic)});
  const whipBlur = interpolate(frame, [b(60), b(61.4), b(62)], [0, 12, 60], clamp);
  const white = frame >= b(62);
  const q = [...QUESTIONS].reverse().find((x) => frame >= b(x.at));
  const caption = (at: number, until: number) => interpolate(frame, [b(at), b(at) + 6, b(until) - 4, b(until)], [0, 1, 1, 0], clamp);

  return (
    <AbsoluteFill style={{backgroundColor: white ? PAPER_BG : BG}}>
      <svg width={0} height={0} style={{position: 'absolute'}}>
        <filter id="hblur" x="-50%" y="-10%" width="200%" height="120%">
          <feGaussianBlur stdDeviation={`${whipBlur} 0`} />
        </filter>
      </svg>
      {!white ? (
        <AbsoluteFill style={{transform: `translateX(${whipX}px)`, filter: whipBlur > 0 ? 'url(#hblur)' : undefined}}>
          {frame < b(34) ? <Layers frame={frame} bm={bm} /> : null}
          <svg width={WIDTH} height={HEIGHT} style={{position: 'absolute'}}>
            {frame >= b(34) && frame < b(39) ? <Core frame={frame} /> : null}
            {frame >= b(38) ? <PaperToTape frame={frame} /> : null}
          </svg>
          {frame < b(27) ? <TitleText frame={frame} arrive={22} x={WIDTH / 2} y={TITLE_Y} size={TITLE_SIZE} opacity={prog(frame, 22, 23.5) * (1 - titleOut)} /> : null}
          <div style={{position: 'absolute', left: 0, right: 0, top: 90, textAlign: 'center', fontFamily: LABEL, fontSize: 46, fontWeight: 700, color: FG, opacity: caption(27.5, 32)}}>
            現実のコンピュータは複雑
          </div>
          <div style={{position: 'absolute', left: 0, right: 0, top: 150, textAlign: 'center', fontFamily: LABEL, fontSize: 52, fontWeight: 700, color: FG, opacity: caption(32.5, 38)}}>
            機械を抽象化する
          </div>
          <Panel frame={frame} theme="dark" until={37.5} rows={[{k: 'ERA', v: <>電子計算機の時代</>, at: 28}]} />
          <Panel frame={frame} theme="dark" until={46} rows={[{k: 'ERA', v: <>紙と鉛筆の時代</>, at: 38.5}]} />
          <div style={{position: 'absolute', left: 0, right: 0, top: 790, textAlign: 'center', fontFamily: LABEL, fontSize: 52, fontWeight: 700, color: FG, opacity: caption(39.5, 46)}}>
            コンピュータは人（計算手）を指していた
          </div>
          <div style={{position: 'absolute', left: 0, right: 0, top: 810, textAlign: 'center', fontFamily: LABEL, fontSize: 60, fontWeight: 700, color: FG, opacity: caption(47.5, 50)}}>
            紙 → テープ　　鉛筆 → ヘッド　　頭の中 → 状態
          </div>
          {q && frame < b(60) ? (
            <div
              key={q.at}
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: 260,
                textAlign: 'center',
                fontFamily: LABEL,
                fontWeight: 700,
                fontSize: 96,
                color: q.at === 58 ? RED : FG,
                opacity: interpolate(frame, [b(q.at), b(q.at) + 4], [0, 1], clamp),
                transform: `scale(${1 + decay(frame, q.at, 6) * 0.06})`,
              }}
            >
              {q.text}
            </div>
          ) : null}
        </AbsoluteFill>
      ) : (
        <AbsoluteFill style={{backgroundColor: '#fff', opacity: Math.max(0, 1 - (frame - b(62)) / 5)}} />
      )}
      {!white ? <Vignette strength={0.6} /> : null}
      <Grain opacity={white ? 0.05 : 0.07} />
    </AbsoluteFill>
  );
};

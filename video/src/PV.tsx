import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {Grain, Vignette} from './components/Grain';
import {BEAT_FRAMES, WIDTH, beatToFrame, frameToBeat, range} from './lib/beats';
import {b, clamp} from './lib/anim';
import {Automata} from './scenes/Automata';
import {Complexity, Explosion} from './scenes/Complexity';
import {AreYouReady, Computability} from './scenes/Computability';
import {Finale} from './scenes/Finale';
import {ClassMap} from './scenes/Machines';
import {PnpExamples, SatToClique} from './scenes/Growth';
import {HaltDiagonal, HaltVerdict, ManyOne, Quines, Uncountable} from './scenes/Halting';
import {DeepUtm, Thesis, ThreeModels} from './scenes/Models';
import {Intro} from './scenes/Intro';
import BLUR_WINDOWS from './lib/blur-windows.json';
import {ShutterOffset} from './lib/shutter';
import {Crack, NormalPump, Palindrome, PdaCfgTheorem, StackLimit} from './scenes/Languages';
import {Conversions, LanguageSets, RegexFilter, StackSprout} from './scenes/Regular';

// 「計算理論」 4:00 version. The song is edited (see scripts/make-audio.sh); PV beats run continuously.
// Song structure in PV beats: intro 0–62 | A 62–222 (high hit 158) | hit 222 | B 230–298 | riser 298,
// hit 306 | chorus 1 310–370 | post 374–398 | build 398–430 | hit 430 | B 438–506 | P=NP? 514
// | chorus 2 518–578 | outro 582–628.
//
// Each shot shows a scene during [from, to). Scenes written for earlier versions are reused with a
// time shift of `shift` beats (PV beat = scene beat + shift); shifts are whole beats, so the beat
// sync is kept.

type Shot = {from: number; to: number; render: (frame: number) => React.ReactNode};

const shifted = (from: number, to: number, shift: number, render: (f: number) => React.ReactNode): Shot => ({
  from,
  to,
  render: (frame) => render(frame - shift * BEAT_FRAMES),
});
const plain = (from: number, to: number, render: (f: number) => React.ReactNode): Shot => ({from, to, render});

const SHOTS: Shot[] = [
  plain(-30, 62, (f) => <Intro frame={f} />), // from the silent prelude
  // Part 1: languages and automata (white)
  plain(62, 78, (f) => <LanguageSets frame={f} />),
  shifted(78, 94, 16, (f) => <Automata frame={f} />), // DFA
  shifted(94, 106, 12, (f) => <Automata frame={f} />), // NFA
  plain(106, 120, (f) => <RegexFilter frame={f} />),
  plain(120, 142, (f) => <Conversions frame={f} />),
  shifted(142, 150, 32, (f) => <NormalPump frame={f} />),
  plain(150, 158, (f) => <Automata frame={f} />), // pumping 0^n 1^n
  shifted(158, 161, 32, (f) => (
    <Crack frame={f}>
      <Automata frame={Math.round(b(157.9))} />
    </Crack>
  )),
  plain(161, 167.1, (f) => <StackSprout frame={f} />), // stays until the PDA has fully slid in
  // the PDA's screen is joined to the right of the sprouted machine's, and the two slide left together
  shifted(166.25, 173, 63, (f) => (
    <AbsoluteFill style={{transform: `translateX(${interpolate(f, [b(103.25), b(104)], [WIDTH, 0], {...clamp, easing: Easing.inOut(Easing.cubic)})}px)`}}>
      <Automata frame={f} />
    </AbsoluteFill>
  )), // PDA: one whole run, ACCEPT
  shifted(173, 180, 49, (f) => <Automata frame={f} />), // CFG
  plain(180, 184, (f) => <PdaCfgTheorem frame={f} />),
  shifted(184, 195, 39, (f) => <Palindrome frame={f} />),
  // it starts a little zoomed in and settles, carrying on the outward motion of the rings that hand over to it
  shifted(195, 222, 34, (f) => (
    <AbsoluteFill style={{transform: `scale(${interpolate(f, [b(161), b(162)], [1.1, 1], {...clamp, easing: Easing.out(Easing.cubic)})})`, transformOrigin: '960px 640px'}}>
      <StackLimit frame={f} />
    </AbsoluteFill>
  )), // the stack becomes a tape; tapes fill the screen on the hit
  // Part 2: computability (black and red)
  shifted(222, 233.5, 64, (f) => <Computability frame={f} />), // shatter, a TM decides 001122
  plain(234, 250, (f) => <ThreeModels frame={f} />),
  plain(250, 270, (f) => <Thesis frame={f} />),
  plain(270, 310, (f) => <DeepUtm frame={f} />),
  plain(310, 316, (f) => <Uncountable frame={f} />),
  plain(316, 326, (f) => <Quines frame={f} />),
  plain(326, 350, (f) => <HaltDiagonal frame={f} />),
  plain(350, 371, (f) => <HaltVerdict frame={f} />),
  plain(371, 398, (f) => <ClassMap frame={f} from={372} />), // lingers to the seam of the song edit
  plain(398, 410, (f) => <ManyOne frame={f} />),
  shifted(410, 420, 180, (f) => <Computability frame={f} />), // HALT alone, then reductions spread from it
  shifted(420, 430, 174, (f) => <Computability frame={f} />), // Rice
  // Part 3: complexity (navy)
  shifted(430, 454, 168, (f) => <Explosion frame={f} />), // "solvable, but not in time", the search tree explodes and lingers
  plain(454, 466, (f) => <PnpExamples frame={f} />),
  shifted(466, 486, 184, (f) => <Complexity frame={f} part="sat" />), // sudoku, SAT (lingers), 「NP完全」 480–486
  shifted(486, 506, 36, (f) => <SatToClique frame={f} />),
  shifted(506, 586, 208, (f) => <Complexity frame={f} part="pnp" />), // P = NP ?, chorus 2, UNSOLVED (lingers to 586)
  plain(221.5, 224, (f) => <AreYouReady frame={f} />), // over the hit between the two worlds
];

// Every shot visible at a frame.
const renderAt = (frame: number) => {
  const beat = frameToBeat(frame);
  return SHOTS.filter((s) => beat >= s.from && beat < s.to).map((s, i) => <AbsoluteFill key={`${s.from}-${i}`}>{s.render(frame)}</AbsoluteFill>);
};

const darkWorld = (beat: number) => beat < 62 || beat >= 222;

// Motion blur (adopted in v23). In the frames where the picture moves fast (measured on the v22 render, scripts in
// docs/experiments/motion-blur.md), each frame averages SAMPLES moments over the last SHUTTER of a frame, like a film
// camera's open shutter. The scenes take fractional frames, so the in-between moments are drawn exactly.
const SAMPLES = 8;
const SHUTTER = 0.5;
// No blur where the moving things must be read: the strings the regular expression sifts (106–120) and the dive
// through the nested universal machines (270–296).
const SHARP = [
  [106, 120],
  [270, 296],
];
const blurAt = (frame: number) =>
  !SHARP.some(([a, b]) => frameToBeat(frame) >= a && frameToBeat(frame) < b) && (BLUR_WINDOWS as number[][]).some(([a, b]) => frame >= a && frame <= b);

// The shots seen at a frame, as a key: a sample that falls before a cut is dropped (no ghost of the last scene).
const shotKey = (frame: number) => {
  const beat = frameToBeat(frame);
  return beat >= 586 ? 'finale' : SHOTS.filter((s) => beat >= s.from && beat < s.to).map((s) => s.from).join(',');
};

const picture = (frame: number) =>
  frameToBeat(frame) < 586 ? renderAt(frame) : <Finale frame={frame} scene={(at) => renderAt(Math.round(beatToFrame(at)))} />;

const Blurred: React.FC<{frame: number}> = ({frame}) => {
  const key = shotKey(frame);
  const times = range(0, SAMPLES)
    .map((k) => frame - (SHUTTER * k) / (SAMPLES - 1))
    .filter((t) => shotKey(t) === key);
  // the newest moment at the back; layer i (from the back) at opacity 1/(i+1) makes an even average
  return (
    <>
      {times.map((t, i) => (
        <AbsoluteFill key={i} style={{backgroundColor: '#000', opacity: 1 / (i + 1)}}>
          <ShutterOffset.Provider value={frame - t}>{picture(t)}</ShutterOffset.Provider>
        </AbsoluteFill>
      ))}
    </>
  );
};

export const PV: React.FC = () => {
  const frame = useCurrentFrame();
  const beat = frameToBeat(frame);
  return (
    // Chrome trims the space of adjacent full-width punctuation (「）：」) in some frames but not others, so captions
    // jittered; never trim.
    <AbsoluteFill style={{backgroundColor: '#000', textSpacingTrim: 'space-all'} as React.CSSProperties}>
      {blurAt(frame) ? <Blurred frame={frame} /> : picture(frame)}
      {beat >= 62 ? (
        <>
          {darkWorld(beat) ? <Vignette strength={0.55} /> : null}
          <Grain opacity={darkWorld(beat) ? 0.07 : 0.05} />
        </>
      ) : null}
    </AbsoluteFill>
  );
};

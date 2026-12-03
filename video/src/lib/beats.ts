export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;

// LOGIC MAGIC: 157 BPM. Grid fitted to the YouTube audio; recheck against the BOOTH file.
export const BPM = 156.99;
export const BEAT_SEC = 60 / BPM;
// The video opens with PRELUDE_SEC of silence (a terminal; the program is shown and run); the song starts after it.
export const PRELUDE_SEC = 3;
export const FIRST_BEAT_SEC = PRELUDE_SEC + 0.266;

// Strong beats (bar starts) fall on beat numbers ≡ 2 (mod 4). The first loud one is beat 22 (8.67s).
export const beatToSec = (beat: number) => FIRST_BEAT_SEC + beat * BEAT_SEC;
export const beatToFrame = (beat: number) => beatToSec(beat) * FPS;
export const frameToBeat = (frame: number) =>
  (frame / FPS - FIRST_BEAT_SEC) / BEAT_SEC;
export const BEAT_FRAMES = BEAT_SEC * FPS;

// Exponential decay that restarts at each given beat; used for beat-synced pulses.
export const pulse = (frame: number, beats: number[], decayFrames = 5) => {
  let v = 0;
  for (const b of beats) {
    const d = frame - beatToFrame(b);
    if (d >= 0) v = Math.max(v, Math.exp(-d / decayFrames));
  }
  return v;
};

export const range = (from: number, to: number, step = 1) => {
  const out: number[] = [];
  for (let b = from; b < to - 1e-9; b += step) out.push(b);
  return out;
};

import {BEAT_FRAMES, beatToFrame, range} from './beats';

// A real Turing machine deciding {0^n 1^n 2^n}: cross off a 0 (x), a 1 (y) and a 2 (z), then return.
export type Sym = '0' | '1' | '2' | 'x' | 'y' | 'z' | '⊔';
export type State = 'q1' | 'q2' | 'q3' | 'q4' | 'q5' | 'qaccept' | 'qreject';
type Rule = [State, Sym, 'L' | 'R'];

const delta: Record<string, Rule> = {
  'q1,0': ['q2', 'x', 'R'],
  'q1,y': ['q5', 'y', 'R'],
  'q2,0': ['q2', '0', 'R'],
  'q2,y': ['q2', 'y', 'R'],
  'q2,1': ['q3', 'y', 'R'],
  'q3,1': ['q3', '1', 'R'],
  'q3,z': ['q3', 'z', 'R'],
  'q3,2': ['q4', 'z', 'L'],
  'q4,0': ['q4', '0', 'L'],
  'q4,1': ['q4', '1', 'L'],
  'q4,y': ['q4', 'y', 'L'],
  'q4,z': ['q4', 'z', 'L'],
  'q4,x': ['q1', 'x', 'R'],
  'q5,y': ['q5', 'y', 'R'],
  'q5,z': ['q5', 'z', 'R'],
  'q5,⊔': ['qaccept', '⊔', 'R'],
};

// Shown at the start of the computability world, right after the stack fails on 0^n 1^n 2^n:
// a TM with its tape decides 001122 in 23 steps, a quarter beat each. (Beats are the
// Computability scene's own beats; the PV places that scene later, see PV.tsx.)
export const RUNS = [
  {
    input: '001122',
    typeBeats: [] as number[],
    startBeat: 161.5,
    stepBeats: range(162.25, 172, 0.25),
  },
];

// Longest input; cells beyond it are drawn when the camera pulls back.
export const INPUT = RUNS[0].input;

export type TmEvent = {
  frame: number;
  run: number;
  tape: Record<number, Sym>;
  head: number;
  state: State | null;
  written: number | null;
  // The whole tape was replaced (start of a new run).
  reset: boolean;
  moveFrames: number;
};

export type RunResult = {startFrame: number; haltFrame: number; result: State};

const build = () => {
  const events: TmEvent[] = [
    {frame: 0, run: 0, tape: {}, head: 0, state: null, written: null, reset: false, moveFrames: 1},
  ];
  const results: RunResult[] = [];
  RUNS.forEach((run, r) => {
    let tape: Record<number, Sym> = {};
    if (run.typeBeats.length > 0) {
      run.input.split('').forEach((c, i) => {
        tape[i] = c as Sym;
        events.push({
          frame: beatToFrame(run.typeBeats[i]),
          run: r,
          tape: {...tape},
          head: i + 1,
          state: null,
          written: i,
          reset: false,
          moveFrames: BEAT_FRAMES * 0.7,
        });
      });
    } else {
      tape = Object.fromEntries(run.input.split('').map((c, i) => [i, c as Sym]));
    }
    const startFrame = beatToFrame(run.startBeat);
    events.push({
      frame: startFrame,
      run: r,
      tape: {...tape},
      head: 0,
      state: 'q1',
      written: null,
      reset: run.typeBeats.length === 0,
      moveFrames: BEAT_FRAMES * 0.6,
    });
    let state: State = 'q1';
    let head = 0;
    for (let i = 0; i < run.stepBeats.length; i++) {
      const read: Sym = tape[head] ?? '⊔';
      const rule: Rule | undefined = delta[`${state},${read}`];
      const written = head;
      if (rule) {
        const [next, write, move]: Rule = rule;
        tape[head] = write;
        head += move === 'R' ? 1 : -1;
        state = next;
      } else {
        state = 'qreject';
      }
      const frame = beatToFrame(run.stepBeats[i]);
      const gap =
        i + 1 < run.stepBeats.length ? run.stepBeats[i + 1] - run.stepBeats[i] : 0.25;
      events.push({
        frame,
        run: r,
        tape: {...tape},
        head,
        state,
        written,
        reset: false,
        moveFrames: Math.max(2, gap * BEAT_FRAMES * 0.7),
      });
      if (state === 'qaccept' || state === 'qreject') {
        results.push({startFrame, haltFrame: frame, result: state});
        break;
      }
    }
  });
  return {events, results};
};

const built = build();
export const TM_EVENTS = built.events;
export const RUN_RESULTS = built.results;

export const tmAt = (frame: number) => {
  let i = 0;
  while (i + 1 < TM_EVENTS.length && TM_EVENTS[i + 1].frame <= frame) i++;
  const ev = TM_EVENTS[i];
  const prevHead = i > 0 ? TM_EVENTS[i - 1].head : ev.head;
  const t = Math.min(1, Math.max(0, (frame - ev.frame) / ev.moveFrames));
  const eased = 1 - Math.pow(1 - t, 3);
  return {
    event: ev,
    headPos: prevHead + (ev.head - prevHead) * eased,
  };
};

// The colours of the PV's worlds, in one place (the scenes used to define their own copies).

// The terminal: the prologue and the epilogue.
export const TERM_BG = '#04060b';
export const TERM_FG = '#f4f7ff';
export const TERM_DIM = '#8b96ad';
export const TERM_RED = '#ff3b4e';

// Part 1, automata and languages: white paper, black line art.
export const PAPER = '#f3f2ee';
export const INK = '#111111';
export const RED = '#e0303f';
export const INK_DIM = '#6d6d6d'; // secondary text on paper

// Part 2, computability: black, white and red.
export const BLACK = '#050507';
export const WHITE = '#f4f7ff';
export const CRED = '#ff3b4e';
export const DARK_DIM = '#7f8aa3';

// Part 3, complexity: navy, glowing points and lines.
export const NAVY = '#061028';
export const GLOW = '#cfe3ff';
export const GOLD = '#ffc857';
export const NAVY_DIM = '#6d7fa8';
export const HOT = '#ff6b7a';

// A soft glow around lines and text (CSS filter).
export const glow = (c: string, r: number) => `drop-shadow(0 0 ${r}px ${c})`;

import {continueRender, delayRender, staticFile} from 'remotion';
import FILES from './font-files.json';

// The Google Fonts below, loaded from local copies in public/fonts (made by scripts/fonts/fetch.mjs): loading
// hundreds of Japanese subsets from Google during a render sometimes fails.
//   STIX Two Text 400/600 (latin, greek), JetBrains Mono 400/700 (latin), Noto Sans JP 500/700, Noto Serif JP 900
type FontFile = {family: string; weight: string; file: string; unicodeRange: string | null};

const load = (f: FontFile) => {
  const handle = delayRender(`Loading ${f.family} ${f.weight} (${f.file})`);
  const face = new FontFace(f.family, `url(${staticFile(f.file)}) format('woff2')`, {
    weight: f.weight,
    style: 'normal',
    ...(f.unicodeRange ? {unicodeRange: f.unicodeRange} : {}),
  });
  return face
    .load()
    .then(() => {
      (document.fonts as unknown as {add: (f: FontFace) => void}).add(face);
      continueRender(handle);
    })
    .catch((e) => {
      continueRender(handle);
      throw e;
    });
};

export const fontsReady = typeof FontFace === 'undefined' ? Promise.resolve() : Promise.all((FILES as FontFile[]).map(load));

export const SERIF = 'STIX Two Text';
export const MONO = 'JetBrains Mono';
export const JA = 'Noto Sans JP';
// Title 「計算理論」: heavy Mincho.
export const TITLE = 'Noto Serif JP';
// Labels: Latin in the monospace face, Japanese falls back to Noto Sans JP.
export const LABEL = `"${MONO}", "${JA}"`;

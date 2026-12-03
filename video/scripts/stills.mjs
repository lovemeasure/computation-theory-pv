// Renders stills at the given PV beats (one bundle) and tiles them into a contact sheet.
//   node scripts/stills.mjs <out.jpg> <beat> [beat ...]   (env COMP=PV, SCALE=0.33, COLS=4)
// With DIR=<dir>, keeps one image per beat (<dir>/b<beat>.jpg) instead of a contact sheet.
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import {execFileSync} from 'node:child_process';
import {mkdirSync, mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';

const [out, ...beats] = process.argv.slice(2);
const comp = process.env.COMP ?? 'PV';
const scale = Number(process.env.SCALE ?? 0.33);
const cols = Number(process.env.COLS ?? 4);
const frameOf = (beat) => Math.round((3.266 + (Number(beat) * 60) / 156.99) * 30);

const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
// Google Fonts sometimes fails to load (Failed to fetch / timeout); retry a few times
const retry = async (what, f) => {
  for (let attempt = 1; ; attempt++) {
    try {
      return await f();
    } catch (e) {
      if (attempt >= 5) throw e;
      console.error(`${what}: retry ${attempt} (${String(e.message).slice(0, 80)})`);
    }
  }
};
const composition = await retry('composition', () => selectComposition({serveUrl, id: comp, timeoutInMilliseconds: 180000}));
const keep = process.env.DIR;
const dir = keep ?? mkdtempSync(path.join(tmpdir(), 'stills-'));
mkdirSync(dir, {recursive: true});
const files = [];
for (const beat of beats) {
  const file = path.join(dir, keep ? `b${beat}.jpg` : `${String(files.length).padStart(3, '0')}.jpg`);
  await retry(`beat ${beat}`, () => renderStill({serveUrl, composition, frame: frameOf(beat), output: file, imageFormat: 'jpeg', scale, timeoutInMilliseconds: 180000}));
  files.push(file);
}
if (keep) {
  console.log(`wrote ${files.length} stills to ${dir}`);
  process.exit(0);
}
const rows = Math.ceil(files.length / cols);
const inputs = files.flatMap((f) => ['-i', f]);
const w = Math.round(1920 * scale);
const h = Math.round(1080 * scale);
const pad = cols * rows - files.length;
for (let k = 0; k < pad; k++) inputs.push('-f', 'lavfi', '-i', `color=black:s=${w}x${h}:d=1`);
const layout = Array.from({length: cols * rows}, (_, k) => `${(k % cols) * w}_${Math.floor(k / cols) * h}`).join('|');
execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...inputs, '-filter_complex', `xstack=inputs=${cols * rows}:layout=${layout}`, '-frames:v', '1', out]);
console.log(`wrote ${out} (${beats.join(' ')})`);

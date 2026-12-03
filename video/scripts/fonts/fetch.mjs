// Downloads the Google Fonts files the video uses into public/fonts/ (not in Git), and writes the list of them to
// src/lib/font-files.json. The video loads the same files locally: loading hundreds of Japanese subsets from
// Google during a render sometimes fails.
//   node scripts/fonts/fetch.mjs
import {existsSync, mkdirSync, writeFileSync} from 'node:fs';
import path from 'node:path';

// Same families, weights and subsets as before (src/lib/fonts.ts); subsets: null = all of them.
const FONTS = [
  {pkg: 'STIXTwoText', weights: ['400', '600'], subsets: ['latin', 'greek']},
  {pkg: 'JetBrainsMono', weights: ['400', '700'], subsets: ['latin']},
  {pkg: 'NotoSansJP', weights: ['500', '700'], subsets: null},
  {pkg: 'NotoSerifJP', weights: ['900'], subsets: null},
];

const jobs = [];
const files = [];
for (const f of FONTS) {
  const info = (await import(`@remotion/google-fonts/${f.pkg}`)).getInfo();
  for (const weight of f.weights) {
    const bySubset = info.fonts.normal[weight];
    for (const subset of f.subsets ?? Object.keys(bySubset)) {
      const url = bySubset[subset];
      if (!url) throw new Error(`${f.pkg} ${weight} ${subset}: not found`);
      const name = `${weight}-${subset.replace(/[[\]]/g, '')}.woff2`;
      const file = `fonts/${f.pkg}/${name}`;
      files.push({family: info.fontFamily, weight, file, unicodeRange: info.unicodeRanges[subset] ?? null});
      jobs.push({url, out: path.join('public', file)});
    }
  }
}

const get = async (url) => {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return Buffer.from(await res.arrayBuffer());
    } catch (e) {
      if (attempt >= 5) throw e;
      await new Promise((r) => setTimeout(r, 500 * attempt));
    }
  }
};

let done = 0;
const worker = async () => {
  while (jobs.length) {
    const {url, out} = jobs.shift();
    if (!existsSync(out)) {
      mkdirSync(path.dirname(out), {recursive: true});
      writeFileSync(out, await get(url));
    }
    done++;
  }
};
await Promise.all(Array.from({length: 8}, worker));
writeFileSync('src/lib/font-files.json', JSON.stringify(files, null, 0) + '\n');
console.log(`${done} font files in public/fonts, list in src/lib/font-files.json`);

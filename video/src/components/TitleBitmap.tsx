import {useEffect, useState} from 'react';
import {continueRender, delayRender} from 'remotion';
import {TITLE, fontsReady} from '../lib/fonts';
import {TITLE_TEXT} from './Title';

// The title 「計算理論」 rasterised onto a grid of memory cells (1 = ink).
export type Bitmap = {cols: number; rows: number; bits: Uint8Array};

const cache = new Map<string, Bitmap>();

export const useTitleBitmap = (cols: number, rows: number, size: number) => {
  const key = `${cols}x${rows}@${size}`;
  const [handle] = useState(() => (cache.has(key) ? null : delayRender('title bitmap')));
  const [bm, setBm] = useState<Bitmap | null>(cache.get(key) ?? null);
  useEffect(() => {
    if (bm) return;
    fontsReady.then(() => {
      const c = document.createElement('canvas');
      c.width = cols;
      c.height = rows;
      const g = c.getContext('2d')!;
      g.fillStyle = '#fff';
      g.font = `700 ${size}px "${TITLE}"`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(TITLE_TEXT, cols / 2, rows / 2 + size * 0.04);
      const data = g.getImageData(0, 0, cols, rows).data;
      const bits = new Uint8Array(cols * rows);
      for (let i = 0; i < cols * rows; i++) bits[i] = data[i * 4 + 3] > 150 ? 1 : 0;
      const out = {cols, rows, bits};
      cache.set(key, out);
      setBm(out);
      if (handle !== null) continueRender(handle);
    });
  }, [bm, cols, handle, key, rows, size]);
  return bm;
};

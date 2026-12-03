import React, {useMemo} from 'react';
import {random} from 'remotion';
import {HEIGHT, WIDTH} from '../lib/beats';
import {MONO} from '../lib/fonts';

type Props = {
  // Total distance travelled toward the camera at this frame (one unit = full depth).
  travel: number;
  opacity: number;
  count?: number;
};

// 0s and 1s flying out of the depth toward the camera.
export const DigitField: React.FC<Props> = ({travel, opacity, count = 170}) => {
  const digits = useMemo(
    () =>
      new Array(count).fill(0).map((_, i) => ({
        x: (random(`dx${i}`) * 2 - 1) * 1.6,
        y: (random(`dy${i}`) * 2 - 1) * 1.0,
        z0: random(`dz${i}`),
        ch: random(`dc${i}`) > 0.5 ? '1' : '0',
      })),
    [count],
  );
  if (opacity <= 0) return null;
  return (
    <g>
      {digits.map((d, i) => {
        const z = 0.08 + ((((d.z0 - travel) % 1) + 1) % 1) * 0.92;
        const sx = WIDTH / 2 + (d.x / z) * 520;
        const sy = HEIGHT / 2 + (d.y / z) * 520;
        if (sx < -100 || sx > WIDTH + 100 || sy < -100 || sy > HEIGHT + 100)
          return null;
        // Fade in from the far plane and out right before reaching the camera.
        const a = Math.min(1, (1 - z) * 3) * Math.min(1, (z - 0.08) * 8);
        return (
          <text
            key={i}
            x={sx}
            y={sy}
            fontFamily={MONO}
            fontSize={16 / z}
            fill="#e8f1ff"
            opacity={a * opacity * 0.45}
            textAnchor="middle"
          >
            {d.ch}
          </text>
        );
      })}
    </g>
  );
};

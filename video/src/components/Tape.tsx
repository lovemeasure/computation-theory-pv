import React from 'react';
import {INPUT, State, tmAt} from '../lib/tm';
import {MONO, SERIF} from '../lib/fonts';
import {WHITE} from '../lib/palette';

export const CELL = 120;

const STATE_LABEL: Record<State, [string, string]> = {
  q1: ['q', '1'],
  q2: ['q', '2'],
  q3: ['q', '3'],
  q4: ['q', '4'],
  q5: ['q', '5'],
  qaccept: ['q', 'accept'],
  qreject: ['q', 'reject'],
};

type Props = {
  frame: number;
  // Frame at which a cell outside the input starts drawing itself.
  outerAppear: (k: number) => number;
  // Frame at which input cell k starts drawing itself.
  inputAppear: (k: number) => number;
  glow: number;
  color?: string;
  // Scale of the head and its state box (0 = hidden), for its entrance.
  headScale?: number;
};

// The tape and head, drawn around (0, 0) = centre of the cell under the head.
export const Tape: React.FC<Props> = ({
  frame,
  outerAppear,
  inputAppear,
  glow,
  color = WHITE,
  headScale = 1,
}) => {
  const {event, headPos} = tmAt(frame);
  const cells: React.ReactNode[] = [];
  const first = Math.floor(headPos) - 16;
  const last = Math.ceil(headPos) + 16;
  for (let k = first; k <= last; k++) {
    const appear = k >= 0 && k < INPUT.length ? inputAppear(k) : outerAppear(k);
    const p = Math.min(1, Math.max(0, (frame - appear) / 8));
    if (p <= 0) continue;
    const x = (k - headPos) * CELL;
    const sym = event.tape[k];
    const flash =
      event.written === k || (event.reset && sym !== undefined)
        ? Math.max(0, 1 - (frame - event.frame) / 7)
        : 0;
    const perim = CELL * 4;
    cells.push(
      <g key={k} transform={`translate(${x}, 0)`}>
        {flash > 0 ? (
          <rect
            x={-CELL / 2}
            y={-CELL / 2}
            width={CELL}
            height={CELL}
            fill={color}
            opacity={flash * 0.55}
          />
        ) : null}
        <rect
          x={-CELL / 2}
          y={-CELL / 2}
          width={CELL}
          height={CELL}
          fill="none"
          stroke={color}
          strokeWidth={3}
          strokeDasharray={perim}
          strokeDashoffset={perim * (1 - p)}
        />
        {sym && sym !== '⊔' ? (
          <text
            x={0}
            y={22}
            textAnchor="middle"
            fontFamily={MONO}
            fontSize={64}
            fill={color}
            opacity={Math.min(1, p * 2)}
          >
            {sym}
          </text>
        ) : null}
      </g>,
    );
  }

  const label = event.state ? STATE_LABEL[event.state] : null;
  const pop = event.state ? Math.max(0, 1 - (frame - event.frame) / 6) : 0;
  const accept = event.state === 'qaccept';
  const reject = event.state === 'qreject';
  const halted = accept || reject;
  const haltColor = reject ? '#ff4d5e' : color;

  return (
    <g style={{filter: `drop-shadow(0 0 ${4 + glow * 14}px rgba(190,215,255,${0.5 + glow * 0.5}))`}}>
      {cells}
      {/* head */}
      <g transform={`translate(0, ${-CELL / 2}) scale(${headScale}) translate(0, ${CELL / 2})`}>
      <polygon
        points={`-24,${-CELL / 2 - 46} 24,${-CELL / 2 - 46} 0,${-CELL / 2 - 12}`}
        fill={color}
      />
      {label ? (
        <g transform={`translate(0, ${-CELL / 2 - 104}) scale(${1 + pop * 0.15})`}>
          <rect
            x={-80}
            y={-36}
            width={160}
            height={72}
            fill={halted ? haltColor : 'none'}
            stroke={halted ? haltColor : color}
            strokeWidth={3}
          />
          <text
            x={0}
            y={16}
            textAnchor="middle"
            fontFamily={SERIF}
            fontStyle="italic"
            fontSize={46}
            fill={halted ? '#05070c' : color}
          >
            {label[0]}
            <tspan fontSize={label[1].length > 1 ? 24 : 30} dy={10}>
              {label[1]}
            </tspan>
          </text>
        </g>
      ) : null}
      </g>
    </g>
  );
};

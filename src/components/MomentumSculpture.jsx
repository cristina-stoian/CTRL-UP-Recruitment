import React, {useId} from 'react';

const finishes = {
  green: 'var(--card-green)',
  lavender: 'var(--lilac)',
  orange: 'var(--orange)',
};

const spheres = [
  {x: 68, finish: 'green', swing: 'left'},
  {x: 90, finish: 'lavender', swing: 'centre'},
  {x: 112, finish: 'orange', swing: 'centre'},
  {x: 134, finish: 'lavender', swing: 'centre'},
  {x: 156, finish: 'green', swing: 'right'},
];

export function MomentumSculpture() {
  const finishId = useId();

  return (
    <svg className="momentum-sculpture" viewBox="0 0 224 153" width="224" height="153"
      aria-hidden="true" focusable="false">
      <defs>
        {Object.entries(finishes).map(([name, colour]) => (
          <radialGradient key={name} id={`${finishId}-${name}`} cx="33%" cy="27%" r="76%">
            <stop stopColor={`color-mix(in srgb, ${colour} 53%, var(--paper))`}/>
            <stop offset=".56" stopColor={colour}/>
            <stop offset="1" stopColor={`color-mix(in srgb, ${colour} 84%, var(--dark))`}/>
          </radialGradient>
        ))}
      </defs>
      <path className="momentum-sculpture__frame" d="M37 130V37a8 8 0 0 1 8-8h134a8 8 0 0 1 8 8v93"/>
      {spheres.map(({x, finish, swing}) => (
        <g key={x} transform={`translate(${x} 29)`}>
          <g className={`momentum-sculpture__pendulum momentum-sculpture__pendulum--${swing}`}>
            <path className="momentum-sculpture__strings" d="M-2.3 0 0 68 2.3 0"/>
            <circle className="momentum-sculpture__sphere" cy="77" r="10.65" fill={`url(#${finishId}-${finish})`}/>
          </g>
        </g>
      ))}
      <rect className="momentum-sculpture__base" x="24" y="128" width="176" height="10" rx="5"/>
      <path className="momentum-sculpture__base-edge" d="M29 131h166"/>
    </svg>
  );
}

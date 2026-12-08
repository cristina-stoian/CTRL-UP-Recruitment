import React, {useId} from 'react';
import './animated-puzzle.css';

const pieces = [
  {
    position: 'top-left',
    path: 'M56 55Q56 43 68 43H138Q146 43 146 51V72C146 77 163 73 163 88S146 99 146 104V127Q146 133 140 133H116C111 133 115 150 100 150S89 133 84 133H64Q56 133 56 125Z',
  },
  {
    position: 'top-right',
    path: 'M224 43Q236 43 236 55V125Q236 133 228 133H206C201 133 205 116 190 116S179 133 174 133H152Q146 133 146 127V104C146 99 163 103 163 88S146 77 146 72V51Q146 43 154 43Z',
  },
  {
    position: 'bottom-left',
    path: 'M68 223Q56 223 56 211V141Q56 133 64 133H84C89 133 85 150 100 150S111 133 116 133H140Q146 133 146 139V161C146 166 129 162 129 177S146 188 146 193V215Q146 223 138 223Z',
  },
  {
    position: 'bottom-right',
    path: 'M236 211Q236 223 224 223H154Q146 223 146 215V193C146 188 129 192 129 177S146 166 146 161V139Q146 133 152 133H174C179 133 175 116 190 116S201 133 206 133H228Q236 133 236 141Z',
  },
];

export function AnimatedPuzzle() {
  const sparkleId = useId();

  return (
    <svg className="animated-puzzle" viewBox="28 12 260 242" width="260" height="242"
      aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={sparkleId}>
          <stop stopColor="#FFEB99" stopOpacity=".88"/>
          <stop offset="1" stopColor="#FFEB99" stopOpacity="0"/>
        </radialGradient>
      </defs>
      <g className="animated-puzzle__sparkle">
        <circle className="animated-puzzle__glow" cx="266" cy="36" r="20" fill={`url(#${sparkleId})`}/>
        <path d="M266 27Q266 36 275 36Q266 36 266 45Q266 36 257 36Q266 36 266 27Z"
          fill="#FFEB99" stroke="var(--orange, #f5821f)" strokeWidth="1.8" strokeLinejoin="round"/>
      </g>
      <g className="animated-puzzle__pieces" fill="none" strokeWidth="5"
        strokeLinecap="round" strokeLinejoin="round">
        {pieces.map(({position, path}) => (
          <path key={position} className={`animated-puzzle__piece animated-puzzle__piece--${position}`}
            d={path} pathLength="1"/>
        ))}
      </g>
    </svg>
  );
}

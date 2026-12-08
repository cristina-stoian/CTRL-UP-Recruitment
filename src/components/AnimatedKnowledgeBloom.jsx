import React, {useId} from 'react';
import './animated-knowledge-bloom.css';

const page = 'M0-3C-28-32-73-48-117-39Q-128-37-127-26L-119 35Q-118 44-109 43C-65 37-29 48 0 62Z';
const pageHighlight = 'M-116-29C-75-40-31-23-9-5M-109 34C-72 29-34 40-12 51';

const icons = [
  {name: 'file', x: 87, y: 111, color: '#F5C6DB', spread: -11, delay: -0.22,
    shape: <path d="M-8-12H3l5 5v19H-8Zm11 0v5h5M-4-2h8m-8 4h8m-8 4h6"/>},
  {name: 'idea', x: 172, y: 73, color: '#FFEB99', spread: 0, delay: 0,
    shape: <path d="M-4 6c0-3-4-4-4-9a8 8 0 0 1 16 0c0 5-4 6-4 9m-8 0h8m-7 4h6m-5 3h4"/>},
  {name: 'code', x: 257, y: 109, color: '#CFE7B3', spread: 11, delay: 0.19,
    shape: <path d="m-7-6-6 6 6 6m14-12 6 6-6 6m-4-16-6 20"/>},
];

export function AnimatedKnowledgeBloom() {
  const pageId = useId();
  const sheenId = useId();
  const rimId = useId();
  const shadowId = useId();

  return (
    <div className="knowledge-bloom" aria-hidden="true">
      <svg className="knowledge-bloom__art" viewBox="0 0 344 296" width="344" height="296" focusable="false">
        <defs>
          <path id={pageId} d={page}/>
          <linearGradient id={sheenId} x1="13%" y1="0%" x2="90%" y2="100%">
            <stop stopColor="white" stopOpacity=".9"/>
            <stop offset=".38" stopColor="white" stopOpacity=".35"/>
            <stop offset=".72" stopColor="white" stopOpacity=".03"/>
            <stop offset="1" stopColor="white" stopOpacity=".56"/>
          </linearGradient>
          <linearGradient id={rimId} x1="0%" y1="0%" x2="86%" y2="100%">
            <stop stopColor="white" stopOpacity=".98"/>
            <stop offset=".56" stopColor="#F5C6DB" stopOpacity=".56"/>
            <stop offset="1" stopColor="white" stopOpacity=".94"/>
          </linearGradient>
          <radialGradient id={shadowId}>
            <stop stopColor="var(--dark)" stopOpacity=".14"/>
            <stop offset="1" stopColor="var(--dark)" stopOpacity="0"/>
          </radialGradient>
        </defs>

        <ellipse cx="172" cy="275" rx="131" ry="20" fill={`url(#${shadowId})`}/>

        {icons.map(({name, x, y, color, spread, delay, shape}) => (
          <g key={name} transform={`translate(${x} ${y})`}
            style={{'--bloom-spread': `${spread}px`, '--bloom-delay': `${delay}s`, '--bloom-color': color}}>
            <g className="knowledge-bloom__spread">
              <g className="knowledge-bloom__icon">
                <ellipse cx="0" cy="23" rx="25" ry="8" fill={`url(#${shadowId})`}/>
                <rect x="-24" y="-22" width="48" height="48" rx="15" fill="var(--bloom-color)" fillOpacity=".52"/>
                <rect x="-24" y="-24" width="48" height="48" rx="15" fill="var(--bloom-color)" fillOpacity=".72"/>
                <rect x="-24" y="-24" width="48" height="48" rx="15" fill={`url(#${sheenId})`}
                  stroke={`url(#${rimId})`} strokeWidth="1.25"/>
                <g className="knowledge-bloom__glyph">{shape}</g>
              </g>
            </g>
          </g>
        ))}

        <path className="knowledge-bloom__spark" d="M125 83q0 5 5 5-5 0-5 5 0-5-5-5 5 0 5-5Z"/>
        <path className="knowledge-bloom__spark knowledge-bloom__spark--right"
          d="M217 65q0 4 4 4-4 0-4 4 0-4-4-4 4 0 4-4Z"/>

        <g transform="translate(172 215)">
          <g className="knowledge-bloom__book">
            {[-1, 1].map(side => (
              <g className="knowledge-bloom__open" key={side} style={{'--page-side': side}}>
                <g className="knowledge-bloom__page">
                  <g transform={`scale(${-side} 1)`}>
                    <use href={`#${pageId}`} transform="translate(0 6) scale(1.045 1)"
                      fill="#E8DFF8" fillOpacity=".76" stroke={`url(#${rimId})`} strokeWidth="1.25"/>
                    <use href={`#${pageId}`} transform="translate(0 3)"
                      fill="#F5C6DB" fillOpacity=".38" stroke="white" strokeOpacity=".65"/>
                    <use href={`#${pageId}`} fill={side < 0 ? '#FFE6CA' : '#E8DFF8'} fillOpacity=".78"/>
                    <use href={`#${pageId}`} fill={`url(#${sheenId})`} stroke={`url(#${rimId})`} strokeWidth="1.5"/>
                    <path d={pageHighlight} fill="none" stroke="white" strokeOpacity=".84"
                      strokeWidth="1.05" strokeLinecap="round"/>
                  </g>
                </g>
              </g>
            ))}
            <path d="M0-3C-2 14-1 44 0 63" fill="none" stroke="#FF7900"
              strokeOpacity=".24" strokeWidth="1.1" strokeLinecap="round"/>
          </g>
        </g>
      </svg>
    </div>
  );
}

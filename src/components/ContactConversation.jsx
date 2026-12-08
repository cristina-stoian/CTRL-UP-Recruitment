import React, {useId} from 'react';
import './contact-conversation.css';

const bubbles = [
  {
    name: 'peach',
    color: 'var(--peach)',
    path: 'M53 24H158C175 24 187 36 187 53V70C187 87 175 99 158 99H85L55 120Q50 123 51 117L54 99H53C36 99 24 87 24 70V53C24 36 36 24 53 24Z',
    highlight: 'M37 53C37 43 44 36 54 36H104',
    dots: [[87, 62], [105, 62], [123, 62]],
  },
  {
    name: 'pink',
    color: 'var(--pink)',
    path: 'M160 65H267C284 65 296 77 296 94V108C296 125 284 137 267 137H266L271 154Q273 160 267 156L237 137H160C143 137 131 125 131 108V94C131 77 143 65 160 65Z',
    highlight: 'M144 94C144 84 151 77 161 77H208',
    dots: [[196, 101], [214, 101], [232, 101]],
  },
];

export function ContactConversation() {
  const sheenId = useId();
  const edgeId = useId();
  const shadowId = useId();

  return (
    <svg className="contact-conversation" viewBox="0 0 320 178" width="320" height="178"
      aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={sheenId} x1="20%" y1="0%" x2="85%" y2="100%">
          <stop stopColor="white" stopOpacity=".84"/>
          <stop offset=".45" stopColor="white" stopOpacity=".17"/>
          <stop offset=".72" stopColor="white" stopOpacity=".04"/>
          <stop offset="1" stopColor="white" stopOpacity=".56"/>
        </linearGradient>
        <linearGradient id={edgeId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop stopColor="white"/>
          <stop offset=".56" stopColor="#F5C6DB" stopOpacity=".48"/>
          <stop offset="1" stopColor="white" stopOpacity=".88"/>
        </linearGradient>
        <filter id={shadowId} x="-35%" y="-45%" width="170%" height="200%">
          <feGaussianBlur stdDeviation="6"/>
        </filter>
      </defs>

      {bubbles.map(({name, color, path, highlight, dots}) => (
        <g key={name} className={`contact-conversation__bubble contact-conversation__bubble--${name}`}>
          <path d={path} transform="translate(0 5)" fill="var(--dark)" fillOpacity=".13" filter={`url(#${shadowId})`}/>
          <path d={path} transform="translate(0 3)" fill={color} fillOpacity=".47"/>
          <path d={path} fill={color} fillOpacity=".68"/>
          <path d={path} fill={`url(#${sheenId})`} stroke={`url(#${edgeId})`} strokeWidth="1.5"/>
          <path d={highlight} fill="none" stroke="white" strokeOpacity=".77" strokeWidth="1.2" strokeLinecap="round"/>
          <g className="contact-conversation__dots">
            {dots.map(([x, y]) => <circle key={x} cx={x} cy={y} r="3.1"/>)}
          </g>
        </g>
      ))}
    </svg>
  );
}

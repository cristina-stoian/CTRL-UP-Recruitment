import React, {useId} from 'react';
import './animated-perspectives.css';

const width = 145;
const height = 152;
const radius = 37;

const panels = [
  {id: 'left', x: 104, y: 145, angle: -13, color: '#FFE6CA', direction: 1},
  {id: 'right', x: 240, y: 133, angle: 13, color: '#E8DFF8', direction: -1},
];

function panelGeometry({id, x, y, angle, direction}) {
  return {
    className: `perspectives__panel perspectives__panel--${id}`,
    style: {
      '--panel-angle': `${angle}deg`,
      '--panel-direction': direction,
      '--panel-origin': `${x}px ${y}px`,
    },
  };
}

function tiltPerspectives(event) {
  if (event.pointerType !== 'mouse') return;
  const art = event.currentTarget;
  const bounds = art.getBoundingClientRect();
  const x = (event.clientX - bounds.left) / bounds.width - 0.5;
  const y = (event.clientY - bounds.top) / bounds.height - 0.5;
  art.style.setProperty('--tilt-x', `${-y * 9}deg`);
  art.style.setProperty('--tilt-y', `${x * 11}deg`);
  art.style.setProperty('--depth-x', `${x * 8}px`);
  art.style.setProperty('--depth-y', `${y * 5}px`);
}

export function AnimatedPerspectives() {
  const edgeId = useId();
  const sheenId = useId();
  const shadowId = useId();
  const lightId = useId();
  const clipPrefix = useId();

  return (
    <div className="perspectives" aria-hidden="true" onPointerMove={tiltPerspectives}>
      <svg className="perspectives__art" viewBox="0 0 344 280" width="344" height="280" focusable="false">
        <defs>
          <linearGradient id={sheenId} x1="10%" y1="0%" x2="95%" y2="100%">
            <stop stopColor="white" stopOpacity=".9"/>
            <stop offset=".43" stopColor="white" stopOpacity=".3"/>
            <stop offset=".72" stopColor="white" stopOpacity=".025"/>
            <stop offset="1" stopColor="white" stopOpacity=".58"/>
          </linearGradient>
          <linearGradient id={edgeId} x1="0%" y1="0%" x2="90%" y2="100%">
            <stop stopColor="white"/>
            <stop offset=".59" stopColor="#F5C6DB" stopOpacity=".42"/>
            <stop offset="1" stopColor="white" stopOpacity=".9"/>
          </linearGradient>
          <radialGradient id={lightId}>
            <stop stopColor="#FFEB99" stopOpacity=".72"/>
            <stop offset=".45" stopColor="white" stopOpacity=".76"/>
            <stop offset="1" stopColor="white" stopOpacity="0"/>
          </radialGradient>
          <filter id={shadowId} x="-40%" y="-40%" width="180%" height="190%">
            <feGaussianBlur stdDeviation="9"/>
          </filter>
          {panels.map(panel => (
            <clipPath id={`${clipPrefix}-${panel.id}`} key={panel.id}>
              <rect {...panelGeometry(panel)} x={panel.x - width / 2} y={panel.y - height / 2}
                width={width} height={height} rx={radius}/>
            </clipPath>
          ))}
        </defs>

        {panels.map(panel => {
          const left = panel.x - width / 2;
          const top = panel.y - height / 2;

          return (
            <g key={panel.id} {...panelGeometry(panel)}>
              <rect x={left + 6} y={top + 9} width={width - 12} height={height}
                rx={radius} fill="var(--dark)" fillOpacity=".14" filter={`url(#${shadowId})`}/>
              <rect x={left} y={top + 4} width={width} height={height}
                rx={radius} fill={panel.color} fillOpacity=".54"/>
              <rect x={left} y={top} width={width} height={height}
                rx={radius} fill={panel.color} fillOpacity=".67"/>
              <rect x={left} y={top} width={width} height={height} rx={radius}
                fill={`url(#${sheenId})`} stroke={`url(#${edgeId})`} strokeWidth="1.5"/>
              <path d={`M${left + 12} ${top + 58}v-13q0-33 33-33h14m14 128h21q37 0 37-36v-14`}
                fill="none" stroke="white" strokeOpacity=".78" strokeWidth="1.1" strokeLinecap="round"/>
            </g>
          );
        })}

        <g clipPath={`url(#${clipPrefix}-left)`}>
          <g clipPath={`url(#${clipPrefix}-right)`}>
            <ellipse className="perspectives__light" cx="172" cy="139" rx="76" ry="97" fill={`url(#${lightId})`}/>
          </g>
        </g>

        <g className="perspectives__accents" fill="none" stroke="#FF7900" strokeWidth="1.25" strokeLinecap="round">
          <path d="M173 132q0 7 7 7-7 0-7 7 0-7-7-7 7 0 7-7Z"/>
          <circle cx="185" cy="123" r="1.6" fill="#FF7900" stroke="none"/>
        </g>
      </svg>
    </div>
  );
}

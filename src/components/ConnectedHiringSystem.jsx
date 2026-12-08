import React, {useEffect, useId, useRef} from 'react';
import './connected-hiring-system.css';

const center = {x: 172, y: 162};
const orbitRadius = 108;
const pillars = [
  {name: 'Role clarity', x: center.x, y: center.y - orbitRadius, color: '#FFE6CA',
    icon: <><circle r="12"/><circle r="8"/><circle r="3"/></>},
  {name: 'Technical fit', x: center.x + orbitRadius, y: center.y, color: '#F5C6DB',
    icon: <><rect x="-8" y="-8" width="16" height="16" rx="2"/><rect x="-4" y="-4" width="8" height="8" rx="1"/>
      <path d="M-5-8v-4m5 4v-4m5 4v-4m-10 20v4m5-4v4m5-4v4m-13-17h-4m4 5h-4m4 5h-4m20-10h4m-4 5h4m-4 5h4"/></>},
  {name: 'Long-term impact', x: center.x, y: center.y + orbitRadius, color: '#CFE7B3',
    icon: <path d="m-12 7 7-7 5 5 11-11m-7 0h7v7"/>},
  {name: 'Human potential', x: center.x - orbitRadius, y: center.y, color: '#FFEB99',
    icon: <path d="M-3-10q0 7 7 7-7 0-7 7 0-7-7-7 7 0 7-7Zm11 8q0 5 5 5-5 0-5 5 0-5-5-5 5 0 5-5ZM-7 6v6m-3-3h6"/>},
];

const synchronizedAnimations = new Set(['hiring-orbit', 'hiring-spoke', 'hiring-node-wake', 'hiring-node-light', 'hiring-building-arrival']);

function tiltPanels(event) {
  if (event.pointerType !== 'mouse') return;
  const art = event.currentTarget;
  const bounds = art.getBoundingClientRect();
  const x = (event.clientX - bounds.left) / bounds.width - 0.5;
  const y = (event.clientY - bounds.top) / bounds.height - 0.5;
  art.style.setProperty('--tilt-x', `${-y * 8}deg`);
  art.style.setProperty('--tilt-y', `${x * 10}deg`);
}

export function ConnectedHiringSystem() {
  const shineId = useId();
  const edgeId = useId();
  const shadowId = useId();
  const glowId = useId();
  const speed = useRef({rate: 1, frame: 0});

  useEffect(() => () => cancelAnimationFrame(speed.current.frame), []);

  function changeSignalSpeed(event, target) {
    if (event.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const animations = event.currentTarget.getAnimations({subtree: true})
      .filter(animation => synchronizedAnimations.has(animation.animationName));
    const clock = speed.current;
    const initialRate = clock.rate;
    cancelAnimationFrame(clock.frame);
    let startTime;

    function update(time) {
      startTime ??= time;
      const progress = Math.min((time - startTime) / 420, 1);
      const eased = progress * (2 - progress);
      clock.rate = initialRate + (target - initialRate) * eased;
      animations.forEach(animation => animation.updatePlaybackRate(clock.rate));
      clock.frame = progress < 1 ? requestAnimationFrame(update) : 0;
    }

    clock.frame = requestAnimationFrame(update);
  }

  return (
    <div className="connected-hiring" aria-hidden="true" onPointerMove={tiltPanels}
      onPointerEnter={event => changeSignalSpeed(event, 1.18)}
      onPointerLeave={event => changeSignalSpeed(event, 1)}>
      <svg className="connected-hiring__art" viewBox="0 0 344 324" width="344" height="324" focusable="false">
        <defs>
          <linearGradient id={shineId} x1="7%" y1="0%" x2="87%" y2="100%">
            <stop stopColor="white" stopOpacity=".88"/>
            <stop offset=".42" stopColor="white" stopOpacity=".32"/>
            <stop offset=".71" stopColor="white" stopOpacity=".03"/>
            <stop offset="1" stopColor="white" stopOpacity=".62"/>
          </linearGradient>
          <linearGradient id={edgeId} x1="0%" y1="0%" x2="75%" y2="100%">
            <stop stopColor="white" stopOpacity=".98"/>
            <stop offset=".65" stopColor="#E8DFF8" stopOpacity=".58"/>
            <stop offset="1" stopColor="white" stopOpacity=".9"/>
          </linearGradient>
          <radialGradient id={glowId}>
            <stop offset=".38" stopColor="#FF7900" stopOpacity=".5"/>
            <stop offset="1" stopColor="#FF7900" stopOpacity="0"/>
          </radialGradient>
          <filter id={shadowId} x="-40%" y="-40%" width="180%" height="195%">
            <feGaussianBlur stdDeviation="6"/>
          </filter>
        </defs>

        <circle className="connected-hiring__orbit" cx={center.x} cy={center.y} r={orbitRadius}/>
        <circle className="connected-hiring__orbit connected-hiring__orbit--inner" cx={center.x} cy={center.y} r="77"/>

        <g className="connected-hiring__links" fill="none">
          {pillars.map(({name, x, y}, index) => {
            const route = `M${x} ${y}L${center.x} ${center.y}`;
            return (
              <g key={name}>
                <path className="connected-hiring__track" d={route}/>
                <path className="connected-hiring__pulse" d={route} pathLength="1"
                  style={{'--pulse-delay': `${index * 2 + 0.14}s`}}/>
              </g>
            );
          })}
        </g>

        <g className="connected-hiring__signal">
          <circle cx={center.x} cy={center.y - orbitRadius} r="9" fill={`url(#${glowId})`}/>
          <circle cx={center.x} cy={center.y - orbitRadius} r="3" fill="#FF7900"/>
          <circle cx={center.x} cy={center.y - orbitRadius} r="1.2" fill="white" fillOpacity=".85"/>
        </g>

        {pillars.map(({name, x, y, color, icon}, index) => (
          <g key={name} transform={`translate(${x} ${y})`}
            style={{
              '--approach-x': `${(center.x - x) * 0.075}px`,
              '--approach-y': `${(center.y - y) * 0.075}px`,
              '--float-delay': `${-index * 1.3}s`,
              '--float-cycle': `${6.3 + index * 0.56}s`,
              '--pulse-delay': `${index * 2}s`,
            }}>
            <g className="connected-hiring__gather">
              <g className="connected-hiring__float">
                <g className="connected-hiring__panel">
                  <rect x="-30" y="-23" width="60" height="59" rx="19" filter={`url(#${shadowId})`}
                    fill="var(--dark)" fillOpacity=".15"/>
                  <rect x="-32" y="-29" width="64" height="64" rx="20" fill={color} fillOpacity=".47"/>
                  <rect x="-32" y="-32" width="64" height="64" rx="20" fill={color} fillOpacity=".73"/>
                  <rect className="connected-hiring__reflection" x="-32" y="-32" width="64" height="64" rx="20"
                    fill={`url(#${shineId})`} stroke={`url(#${edgeId})`} strokeWidth="1.5"/>
                  <rect className="connected-hiring__illumination" x="-31" y="-31" width="62" height="62" rx="19"
                    fill="white"/>
                  <path d="M-25-10v-4q0-11 11-11h12m4 50h12q11 0 11-11v-4" fill="none"
                    stroke="white" strokeOpacity=".73" strokeWidth="1.1" strokeLinecap="round"/>
                  <g className="connected-hiring__glyph">{icon}</g>
                </g>
              </g>
            </g>
          </g>
        ))}

        <g transform={`translate(${center.x} ${center.y})`}>
          <g className="connected-hiring__nucleus">
            <circle cy="6" r="44" filter={`url(#${shadowId})`} fill="var(--dark)" fillOpacity=".16"/>
            <circle cy="3" r="46" fill="#FFE6CA" fillOpacity=".58"/>
            <circle r="46" fill="var(--cream)" fillOpacity=".92"/>
            <circle className="connected-hiring__reflection" r="46" fill={`url(#${shineId})`}
              stroke={`url(#${edgeId})`} strokeWidth="1.6"/>
            <path d="M-34-13a37 37 0 0 1 32-24m8 74a37 37 0 0 0 27-19" fill="none"
              stroke="white" strokeOpacity=".85" strokeLinecap="round" strokeWidth="1.2"/>
            <path className="connected-hiring__glyph connected-hiring__building"
              d="M-16 17a3 3 0 0 1-3-3v-28a5 5 0 0 1 5-5H3a5 5 0 0 1 5 5v6h6a5 5 0 0 1 5 5v17a3 3 0 0 1-3 3ZM8-8v25m-21-28H2m-15 8H2m-15 8h4m-1 12v-6a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1v6m15-13h3m-3 6h3"
            />
          </g>
        </g>
      </svg>
    </div>
  );
}

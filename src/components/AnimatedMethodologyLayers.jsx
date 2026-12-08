import React, {useId} from 'react';
import './animated-methodology-layers.css';

const colors = ['#FFE6CA', '#FFEB99', '#F5C6DB', '#E8DFF8', '#CFE7B3', '#FF7900'];
const surface = 'M-106-7-11-46Q0-50 11-46L106-7Q120 0 106 7L11 46Q0 50-11 46L-106 7Q-120 0-106-7Z';
const edge = 'M-113 0Q-112 4-106 7L-11 46Q0 50 11 46L106 7Q112 4 113 0V9Q112 13 106 16L11 55Q0 59-11 55L-106 16Q-112 13-113 9Z';

function tiltLayers(event) {
  if (event.pointerType !== 'mouse') return;
  const art = event.currentTarget;
  const bounds = art.getBoundingClientRect();
  const x = (event.clientX - bounds.left) / bounds.width - 0.5;
  const y = (event.clientY - bounds.top) / bounds.height - 0.5;
  art.style.setProperty('--tilt-x', `${-y * 9}deg`);
  art.style.setProperty('--tilt-y', `${x * 12}deg`);
}

export function AnimatedMethodologyLayers() {
  const glassId = useId();
  const edgeId = useId();
  const shadowId = useId();

  return (
    <div className="methodology-layers" aria-hidden="true" onPointerMove={tiltLayers}>
      <svg className="methodology-layers__art" viewBox="0 0 340 350" width="340" height="350"
        focusable="false">
        <defs>
          <linearGradient id={glassId} x1="13%" y1="0%" x2="83%" y2="100%">
            <stop stopColor="white" stopOpacity=".9"/>
            <stop offset=".37" stopColor="white" stopOpacity=".25"/>
            <stop offset=".68" stopColor="white" stopOpacity="0"/>
            <stop offset="1" stopColor="white" stopOpacity=".55"/>
          </linearGradient>
          <linearGradient id={edgeId} x1="0%" y1="10%" x2="100%" y2="90%">
            <stop stopColor="white" stopOpacity=".64"/>
            <stop offset=".52" stopColor="white" stopOpacity=".08"/>
            <stop offset="1" stopColor="white" stopOpacity=".48"/>
          </linearGradient>
          <radialGradient id={shadowId}>
            <stop stopColor="var(--dark)" stopOpacity=".16"/>
            <stop offset="1" stopColor="var(--dark)" stopOpacity="0"/>
          </radialGradient>
        </defs>

        <ellipse className="methodology-layers__shadow" cx="170" cy="312" rx="120" ry="25"
          fill={`url(#${shadowId})`}/>

        <g transform="translate(170 171)">
          {colors.map((color, index) => (
            <g className="methodology-layers__spacing" key={color}
              style={{'--layer-position': 2.5 - index, '--layer-color': color}}>
              <g className="methodology-layers__plate">
                <path d={edge} fill="var(--layer-color)" fillOpacity=".53"/>
                <path d={edge} fill={`url(#${edgeId})`} stroke="white" strokeOpacity=".6"/>
                <path d={surface} fill="var(--layer-color)" fillOpacity={index === 5 ? '.38' : '.66'}/>
                <path d={surface} fill={`url(#${glassId})`} stroke="white" strokeOpacity=".88" strokeWidth="1.25"/>
                <path d="M-98-5-8-42Q0-45 8-42L50-25m-3 49L9 40Q0 44-9 40l-40-17"
                  fill="none" stroke="white" strokeWidth="1.1" strokeOpacity=".65" strokeLinecap="round"/>
              </g>
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}

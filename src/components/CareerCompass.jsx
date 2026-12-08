import React, {useId, useRef, useState} from 'react';
import {areasById} from '../content';
import {CareerGuide} from './CareerGuide';
import './career-compass.css';

const centre = 200;
const compassSize = centre * 2;
const outerRadius = 176;
const directions = ['north', 'north-east', 'south-east', 'south', 'south-west', 'north-west'];
const idleDescription = 'Six specialisations. Endless possibilities.';

const specialisations = Object.entries(areasById).map(([id, [title, description, icon]], index) => {
  const angle = (index * 60 - 90) * Math.PI / 180;

  return {
    id,
    title,
    description,
    icon,
    direction: directions[index],
    x: centre + outerRadius * Math.cos(angle),
    y: centre + outerRadius * Math.sin(angle),
  };
});

export function CareerCompass({renderIcon}) {
  const [selected, setSelected] = useState(null);
  const [preview, setPreview] = useState(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const trigger = useRef(null);
  const descriptionId = useId();
  const active = preview ?? selected;

  function openGuide(specialisation, button) {
    trigger.current = button;
    setSelected(specialisation);
    setPreview(null);
    setGuideOpen(true);
  }

  function closeGuide() {
    setGuideOpen(false);
    setPreview(null);
    trigger.current?.focus({preventScroll: true});
  }

  return (
    <div className="career-compass">
      <div className="career-compass-stage">
        <div className="career-compass-dial" data-has-active={Boolean(active)}>
          <svg
            className="career-compass-map"
            viewBox={`0 0 ${compassSize} ${compassSize}`}
            aria-hidden="true"
          >
            {[66, 121, outerRadius].map(radius => (
              <circle key={radius} className="career-compass-ring" cx={centre} cy={centre} r={radius}/>
            ))}
            {specialisations.map(specialisation => {
              const {title, x, y} = specialisation;

              return (
                <g key={title} className="career-compass-spoke" data-active={active === specialisation}>
                  <line x1={centre} y1={centre} x2={x} y2={y}/>
                  <circle className="career-compass-pulse" cx={x} cy={y} r={7}/>
                  <circle className="career-compass-point" cx={x} cy={y} r={3.5}/>
                </g>
              );
            })}
            <circle className="career-compass-centre" cx={centre} cy={centre} r={40}/>
          </svg>

          <div className="career-compass-icons" aria-hidden="true">
            <span className="career-compass-icon career-compass-icon--arrow" data-active={!active}>
              {renderIcon('arrow')}
            </span>
            {specialisations.map(specialisation => (
              <span key={specialisation.title} className="career-compass-icon" data-active={active === specialisation}>
                {renderIcon(specialisation.icon)}
              </span>
            ))}
          </div>

          {specialisations.map(specialisation => {
            const {title, direction, x, y} = specialisation;

            return (
              <button
                key={title}
                type="button"
                className="career-compass-label"
                data-direction={direction}
                data-active={active === specialisation}
                style={{
                  '--compass-x': `${100 * x / compassSize}%`,
                  '--compass-y': `${100 * y / compassSize}%`,
                }}
                aria-current={selected === specialisation ? 'true' : undefined}
                aria-haspopup="dialog"
                aria-controls={descriptionId}
                onPointerEnter={event => {
                  if (event.pointerType === 'mouse') setPreview(specialisation);
                }}
                onPointerLeave={() => setPreview(null)}
                onClick={event => openGuide(specialisation, event.currentTarget)}
              >
                {title}
                {direction === 'north' && !active && (
                  <svg className="career-compass-click-demo" viewBox="0 0 44 44" aria-hidden="true"
                    focusable="false" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path className="career-compass-demo-rays" d="M11 6V2M6.5 7 3.5 4M6 11H2"/>
                    <path className="career-compass-demo-cursor" d="M11 11 31 22l-9 2.8-4 8.2z"/>
                  </svg>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="career-compass-details" id={descriptionId}>
        <p className="career-compass-default" data-active={!active} aria-hidden="true">{idleDescription}</p>
        {specialisations.map(specialisation => (
          <p key={specialisation.title} data-active={active === specialisation} aria-hidden="true">
            {specialisation.description}
          </p>
        ))}
        <span className="visually-hidden" role="status">
          {active ? `${active.title}. ${active.description}` : idleDescription}
        </span>
      </div>

      {guideOpen && <CareerGuide specialisation={selected} renderIcon={renderIcon} onClose={closeGuide}/>}
    </div>
  );
}

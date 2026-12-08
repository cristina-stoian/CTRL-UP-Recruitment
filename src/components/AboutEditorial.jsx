import React, {useEffect, useRef} from 'react';
import './about-editorial.css';

// The rounded base flares out beneath the face like a moulded keycap.
function CeramicKey({arrow = false}) {
  const width = arrow ? 124 : 177;
  const tone = arrow ? 'sage' : 'lavender';
  const face = 'matrix(1 -.17 .32 .76 0 0)';
  return <g className={'ceramic-key ceramic-key--' + tone}
    transform={arrow ? 'translate(255 116) rotate(5)' : 'translate(37 184) rotate(-4)'}>
    <defs>
      <linearGradient id={'key-wall-' + tone} x2="1" y2=".24">
        <stop stopColor="var(--wall-light)"/><stop offset=".65" stopColor="var(--wall-mid)"/>
        <stop offset="1" stopColor="var(--wall-dark)"/>
      </linearGradient>
      <radialGradient id={'key-top-' + tone} cx=".65" cy=".35" r=".86">
        <stop stopColor="var(--face-mid)"/><stop offset="1" stopColor="var(--face-light)"/>
      </radialGradient>
    </defs>
    <g transform="translate(0 43)">
      <rect transform={face} width={width + 6} height="119" rx="18" fill="#584c40" opacity=".16" filter="url(#shortcut-shadow)"/>
      <rect transform={face} x="4" y="1" width={width - 1} height="114" rx="17" fill="var(--wall-dark)" opacity=".8"/>
    </g>
    <g className="shortcut-keypress">
      <g fill={'url(#key-wall-' + tone + ')'}>
        {Array.from({length: 33}, (_, level) => {
          const bevel = level / 32;
          return <g key={level} transform={'translate(0 ' + (35 - level) + ')'}>
            <rect transform={face} x={-2 + 8 * bevel} y={-2 + 6 * bevel}
              width={width + 8 - 16 * bevel} height={118 - 12 * bevel} rx="15"/>
          </g>;
        })}
      </g>
      <g transform="translate(0 3)"><g transform={face}>
        <rect x="6" y="4" width={width - 8} height="106" rx="15" fill={'url(#key-top-' + tone + ')'}
          stroke="var(--face-light)" strokeWidth="1.5"/>
        {arrow ? <path d="M63 77V38m-18 18 18-18 18 18" fill="none" stroke="var(--legend)"
          strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round"/> :
          <text x="34" y="76" fill="var(--legend)" fontSize="39" fontWeight="600" letterSpacing="-2">Ctrl</text>}
      </g></g>
    </g>
  </g>;
}

export function BehindTheName() {
  return <section className="section-shell about-shortcut" aria-labelledby="behind-the-name">
    <div>
      <p className="eyebrow">BEHIND THE NAME</p>
      <h2 id="behind-the-name">The thinking behind CtrlUp.</h2>
      <dl>
        <dt>Control.</dt><dd>Making informed, intentional decisions about people, careers and business.</dd>
        <dt>Progress.</dt><dd>Moving forward through knowledge, opportunity and continuous development.</dd>
      </dl>
      <p className="shortcut-signoff"><strong>Take control. Move forward.</strong></p>
    </div>
    <svg className="shortcut-sculpture" viewBox="0 55 465 300" role="img" aria-label="Ctrl and up-arrow keys forming the CtrlUp shortcut">
      <defs><filter id="shortcut-shadow" x="-.25" y="-.45" width="1.5" height="2"><feGaussianBlur stdDeviation="6"/></filter></defs>
      <CeramicKey arrow/><CeramicKey/>
    </svg>
  </section>;
}

const commitments = [
  ['We will not misrepresent', "a candidate's experience."],
  ['We will not submit profiles', 'simply to meet a target.'],
  ['We will not coach candidates', "to pretend they have skills they don't possess."],
  ['We will not prioritise a placement', 'over long-term compatibility.'],
  ['We will not recommend a candidate', 'without understanding the requirements of the role.'],
];

export function Manifesto() {
  const list = useRef(null);
  useEffect(() => {
    if (!window.IntersectionObserver || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const observer = new IntersectionObserver(entries => {
      for (const {target, isIntersecting} of entries) {
        if (!isIntersecting) continue;
        target.classList.add('manifesto-revealed');
        observer.unobserve(target);
      }
    }, {threshold: .2});
    for (const item of list.current.children) observer.observe(item);
    return () => observer.disconnect();
  }, []);
  return <section className="about-manifesto" aria-labelledby="manifesto-heading">
    <div className="section-shell manifesto-layout">
      <div className="manifesto-intro">
        <p className="eyebrow">OUR NON-NEGOTIABLES</p>
        <h2 id="manifesto-heading">What we will never compromise on.</h2>
      </div>
      <ol ref={list} role="list">
        {commitments.map(([opening, ending], index) => <li key={opening}>
          <span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
          <p><strong>{opening}</strong> {ending}</p>
        </li>)}
      </ol>
    </div>
  </section>;
}

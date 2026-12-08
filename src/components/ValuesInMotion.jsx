import React, {useEffect, useRef} from 'react';
import './values-in-motion.css';

const pairs = [
  [
    ['Integrity', 'Transparent assessments and honest communication.'],
    ['Clarity', 'Clear expectations for both sides of a partnership.'],
  ],
  [
    ['Expertise', 'Understanding the work behind the job title.'],
    ['Human connection', 'Respect for the people behind every application.'],
  ],
  [
    ['Growth', 'Recognising potential and supporting development.'],
    ['Accountability', 'Taking ownership of the process, the decisions we make and the outcomes we work towards.'],
  ],
];

export function ValuesInMotion() {
  const composition = useRef(null);
  useEffect(() => {
    if (!window.IntersectionObserver || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const observer = new IntersectionObserver(entries => {
      for (const {target, isIntersecting} of entries) {
        if (isIntersecting) {
          target.classList.add('in-view');
          observer.unobserve(target);
        }
      }
    }, {threshold: 0.15});
    composition.current.querySelectorAll('article').forEach(element => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  return <div className="values-editorial" ref={composition}>
    {pairs.map(values => <div className="values-pair" key={values[0][0]}>
      {values.map(([title, description]) => <article key={title} className="value-word">
        <h3>{title}</h3>
        <p>{description}</p>
      </article>)}
    </div>)}
  </div>;
}

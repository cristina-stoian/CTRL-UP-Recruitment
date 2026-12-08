import React, {useEffect, useId, useRef, useState} from 'react';
import {careerGuideContent} from '../career-guide-content';
import {salaryBenchmarks, salarySources} from '../career-salary-data';
import './career-guide.css';

const chapters = {
  reality: ['01', 'The Reality'],
  salary: ['02', 'Salary Intelligence'],
  skills: ['03', 'Skills You Actually Need'],
  enjoyment: ['04', 'You’ll Enjoy It If…'],
  'hard-truth': ['05', 'The Hard Truth'],
  knowledge: ['06', 'What You Need to Know'],
  roadmap: ['07', 'Your Learning Roadmap'],
  certifications: ['08', 'Certifications Worth Considering'],
  interviews: ['09', 'What Interviews Actually Test'],
  progression: ['10', 'Career Progression'],
  misconceptions: ['11', 'Common Misconceptions'],
  future: ['12', 'AI and the Future'],
};

const quickLinks = [
  ['salary', 'Salary'],
  ['skills', 'Skills'],
  ['roadmap', 'Learning roadmap'],
  ['progression', 'Career paths'],
];

const skillGroups = {
  technical: 'Essential technical skills',
  interpersonal: 'Essential interpersonal skills',
  additional: 'Valuable additional skills',
  advanced: 'Skills for advanced roles',
};

const salaryModes = [
  ['net', 'Net pay'],
  ['gross', 'Gross salary'],
  ['b2b', 'B2B rates'],
];

const numberFormat = new Intl.NumberFormat('en-GB');

function Chapter({name, guideId, children, wide = false}) {
  const [number, title] = chapters[name];
  const id = `${guideId}-${name}`;
  const classes = `career-guide-chapter career-guide-chapter--${name}${wide ? ' career-guide-chapter--wide' : ''}`;

  return (
    <section id={id} className={classes} aria-labelledby={`${id}-heading`} tabIndex={-1}>
      <header className="career-guide-chapter-heading">
        <span aria-hidden="true">{number}</span>
        <h3 id={`${id}-heading`}>{title}</h3>
      </header>
      <div className="career-guide-chapter-body">{children}</div>
    </section>
  );
}

function TextList({items}) {
  return <ul className="career-guide-text-list">{items.map(item => <li key={item}>{item}</li>)}</ul>;
}

function TopicList({items}) {
  return (
    <dl className="career-guide-topics">
      {items.map(([name, detail]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{detail}</dd>
        </div>
      ))}
    </dl>
  );
}

function SalaryIntelligence({benchmarks}) {
  const [mode, setMode] = useState(() => salaryModes.find(([key]) => benchmarks[key])?.[0] ?? 'net');
  const groupName = useId();
  const series = benchmarks[mode];
  const source = salarySources[mode];

  return (
    <div className="career-guide-salary">
      <fieldset className="career-guide-salary-modes">
        <legend className="visually-hidden">Salary basis</legend>
        {salaryModes.map(([key, label]) => (
          <label key={key}>
            <input
              type="radio"
              name={groupName}
              value={key}
              className="visually-hidden"
              checked={mode === key}
              onChange={() => setMode(key)}
            />
            <span>{label}</span>
          </label>
        ))}
      </fieldset>
      <p className="career-guide-salary-meta">Romania · {source.title} · {source.unit}</p>
      {series?.rows.length
        ? <SalaryChart rows={series.rows} source={source} href={series.href} mode={mode}/>
        : <p className="career-guide-salary-empty" role="status">Salary data coming soon</p>}
    </div>
  );
}

function SalaryChart({rows, source, href, mode}) {
  const tick = mode === 'b2b' ? 50 : 5000;
  const highest = Math.max(...rows.map(([, , low, high]) => high ?? low));
  const scaleMax = Math.ceil(highest / tick) * tick;

  return (
    <figure className="career-guide-salary-chart">
      <ul className="career-guide-ranges" role="list">
        {rows.map(([role, level, low, high]) => {
          const from = high === undefined ? 0 : low;
          const to = high ?? low;
          const amount = high === undefined
            ? `RON ${numberFormat.format(low)}`
            : `RON ${numberFormat.format(low)}–${numberFormat.format(high)}`;

          return (
            <li key={`${role}-${level}`} data-level={level}>
              <div className="career-guide-range-label">
                <div>
                  <strong>{role}</strong>
                  <span>{level}{high === undefined && ' · Reported average'}</span>
                </div>
                <strong className="career-guide-range-amount">{amount}</strong>
              </div>
              <div className="career-guide-range-track" aria-hidden="true">
                <span style={{insetInlineStart: `${100 * from / scaleMax}%`, inlineSize: `${100 * (to - from) / scaleMax}%`}}/>
              </div>
            </li>
          );
        })}
      </ul>
      <div className="career-guide-salary-axis" aria-hidden="true">
        <span>0</span><span>{numberFormat.format(scaleMax)} RON</span>
      </div>
      <figcaption className="career-guide-salary-source">
        <p>{source.method}</p>
        <p>{source.date} · <a href={href ?? source.href} target="_blank" rel="noopener noreferrer">{source.source}</a></p>
      </figcaption>
    </figure>
  );
}

function Skills({skills}) {
  return (
    <div className="career-guide-skills">
      {Object.entries(skillGroups).map(([key, label]) => (
        <div key={key} data-skill={key}>
          <h4>{label}</h4>
          <ul className="career-guide-skill-tags" role="list">
            {skills[key].map(skill => <li key={skill}>{skill}</li>)}
          </ul>
        </div>
      ))}
    </div>
  );
}

function LearningRoadmap({steps}) {
  return (
    <ol className="career-guide-roadmap" role="list">
      {steps.map(([title, detail], index) => (
        <li key={title}>
          <span className="career-guide-roadmap-step" aria-hidden="true">{index + 1}</span>
          <div>
            <h4>{title}</h4>
            <p>{detail}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

function Progression({progression}) {
  return (
    <div className="career-guide-progress-chart">
      <p className="career-guide-progress-origin">{progression.from}</p>
      <svg className="career-guide-progress-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {progression.paths.map(([label], index) => {
          const end = 100 * (index + .5) / progression.paths.length;

          return (
            <g key={label}>
              <path className="career-guide-path-wide" d={`M0 50 C46 50 53 ${end} 94 ${end}`}/>
              <path className="career-guide-path-narrow" d={`M8 0 V${Math.max(0, end - 7)} Q8 ${end} 94 ${end}`}/>
              <ellipse cx="94" cy={end} rx="3" ry=".8"/>
            </g>
          );
        })}
      </svg>
      <ul className="career-guide-progress-paths" role="list">
        {progression.paths.map(([label, detail]) => (
          <li key={label}>
            <h4>{label}</h4>
            <p>{detail}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function CareerGuide({specialisation, renderIcon, onClose}) {
  const guideId = useId();
  const dialog = useRef(null);
  const heading = useRef(null);
  const {id, title, icon} = specialisation;
  const guide = careerGuideContent[id];

  useEffect(() => {
    const element = dialog.current;
    if (!element.open) element.showModal();
    heading.current.focus({preventScroll: true});
  }, []);

  function jumpTo(name) {
    const chapter = document.getElementById(`${guideId}-${name}`);
    chapter.focus({preventScroll: true});
    chapter.scrollIntoView({block: 'start'});
  }

  return (
    <dialog
      className="career-guide"
      data-tone={guide.tone}
      ref={dialog}
      aria-labelledby={`${guideId}-title`}
      onClose={onClose}
    >
      <div className="career-guide-toolbar">
        <p>Career Intelligence</p>
        <button type="button" className="career-guide-close" onClick={() => dialog.current.close()} aria-label="Close career guide">
          Close
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
            <path d="m6 6 12 12M18 6 6 18"/>
          </svg>
        </button>
      </div>

      <article className="career-guide-sheet" aria-labelledby={`${guideId}-title`}>
        <header className="career-guide-hero">
          <div>
            <h2 id={`${guideId}-title`} ref={heading} tabIndex={-1}>{title}</h2>
            <p>{guide.intro}</p>
          </div>
          <div className="career-guide-hero-mark" aria-hidden="true">
            {renderIcon(icon)}
          </div>
        </header>

        <nav className="career-guide-quick-links" aria-label="Career guide sections">
          {quickLinks.map(([name, label]) => (
            <button type="button" key={name} onClick={() => jumpTo(name)}>{label}</button>
          ))}
        </nav>

        <Chapter name="reality" guideId={guideId}>
          <p className="career-guide-lead">{guide.reality}</p>
          <TopicList items={guide.roles}/>
        </Chapter>

        <Chapter name="salary" guideId={guideId} wide>
          <SalaryIntelligence benchmarks={salaryBenchmarks[id]}/>
        </Chapter>

        <Chapter name="skills" guideId={guideId}>
          <Skills skills={guide.skills}/>
        </Chapter>

        <div className="career-guide-perspectives">
          <Chapter name="enjoyment" guideId={guideId}>
            <TextList items={guide.enjoyment}/>
          </Chapter>
          <Chapter name="hard-truth" guideId={guideId}>
            <TextList items={guide.hardTruth}/>
          </Chapter>
        </div>

        <Chapter name="knowledge" guideId={guideId}>
          <div className="career-guide-columns">
            <div><h4>Essential foundations</h4><TextList items={guide.knowledge.essential}/></div>
            <div><h4>Optional depth</h4><TextList items={guide.knowledge.optional}/></div>
          </div>
        </Chapter>

        <Chapter name="roadmap" guideId={guideId} wide>
          <LearningRoadmap steps={guide.roadmap}/>
        </Chapter>

        <Chapter name="certifications" guideId={guideId}>
          <ul className="career-guide-certifications" role="list">
            {guide.certifications.map(([name, value, detail, href]) => (
              <li key={name}>
                <span className="career-guide-certification-value" data-value={value}>{value}</span>
                <h4>{name}</h4>
                <p>{detail} <a href={href} target="_blank" rel="noopener noreferrer" aria-label={`Issuer details for ${name}`}>Issuer details <span aria-hidden="true">↗</span></a></p>
              </li>
            ))}
          </ul>
          <p className="career-guide-certification-note">{guide.certificationNote}</p>
        </Chapter>

        <Chapter name="interviews" guideId={guideId}>
          <TopicList items={guide.interviews}/>
        </Chapter>

        <Chapter name="progression" guideId={guideId} wide>
          <Progression progression={guide.progression}/>
        </Chapter>

        <Chapter name="misconceptions" guideId={guideId}>
          <TopicList items={guide.misconceptions}/>
        </Chapter>

        <Chapter name="future" guideId={guideId}>
          <div className="career-guide-columns">
            <div><h4>Tasks AI can assist</h4><p>{guide.future.assisted}</p></div>
            <div><h4>Where judgement matters</h4><p>{guide.future.judgement}</p></div>
          </div>
        </Chapter>
      </article>
    </dialog>
  );
}

import {CookieSettings} from './components/CookieSettings';
import {track} from './analytics';
import {PrivacyPolicy} from './components/PrivacyPolicy';
import {BusinessNotice} from './components/PrivacyNotices';
import {RecruitmentForm, BookingPage} from './components/RecruitmentForms';
import romanianCover from './assets/ebook-cover.png';
import englishCover from './assets/ebook-cover-en.png';
import spanishCover from './assets/ebook-cover-es.png';
import React, {useEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {config} from './config';
import {areas, hiringChallenges, hiringDifferentiators, services, steps} from './content';
import {AnimatedPerspectives} from './components/AnimatedPerspectives';
import {AnimatedPuzzle} from './components/AnimatedPuzzle';
import {AnimatedKnowledgeBloom} from './components/AnimatedKnowledgeBloom';
import {AnimatedMethodologyLayers} from './components/AnimatedMethodologyLayers';
import {ConnectedHiringSystem} from './components/ConnectedHiringSystem';
import {MomentumSculpture} from './components/MomentumSculpture';
import {GoldenSpiralShell} from './components/GoldenSpiralShell';
import {BehindTheName, Manifesto} from './components/AboutEditorial';
import {ValuesInMotion} from './components/ValuesInMotion';
import {ContactConversation} from './components/ContactConversation';
import {GlassRefraction} from './components/GlassRefraction';
import {CvAnalyser} from './components/CvAnalyser';
import {CareerGallery} from './components/CareerGallery';
import {CareerCompass} from './components/CareerCompass';
import {RecruitmentCostCalculator} from './components/RecruitmentCostCalculator';
import {HoverNotes, canHover} from './motion';
import './styles.css';
import './motion.css';
import './home-sections.css';
import './companies.css';

const nav=[['For Companies','companies'],['For Candidates','candidates'],['Our Approach','approach'],['About Us','about'],['Resources','resources']];
const page=location.pathname.split('/').pop()?.replace(/\.html$/,'')||'index';
const href=(p)=>p==='index'?'/':`/${p}.html`;
const paths={target:<><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="m10 12 1.5 1.5L15 10"/></>,code:<><path d="m8 6-6 6 6 6m8-12 6 6-6 6m-3-15-2 18"/></>,users:<><circle cx="9" cy="8" r="3"/><path d="M2 20v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2M17 5a3 3 0 0 1 0 6m1 3a5 5 0 0 1 4 5"/></>,search:<><circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/></>,network:<><rect x="9" y="2" width="6" height="5" rx="1"/><rect x="2" y="17" width="6" height="5" rx="1"/><rect x="16" y="17" width="6" height="5" rx="1"/><path d="M12 7v5M5 17v-5h14v5"/></>,shield:<><path d="m12 2 9 4v6c0 5-5 9-9 10-4-1-9-5-9-10V6z"/><path d="m8 12 3 3 5-6"/></>,calendar:<><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 2v6m10-6v6M3 10h18m-14 5h5"/></>,layers:<><path d="m12 3 10 6-10 6L2 9zm-10 12 10 6 10-6"/></>,clipboard:<><rect x="5" y="4" width="14" height="18" rx="2"/><rect x="9" y="2" width="6" height="4" rx="1"/><path d="m8 12 2 2 5-5m-7 9h8"/></>,book:<><path d="M12 5c-3-3-7-3-10-2v16c4-1 7 0 10 2 3-2 6-3 10-2V3c-3-1-7-1-10 2zm0 0v16"/></>,heart:<><path d="M12 20 3 11C-2 5 7 0 12 7c5-7 14-2 9 4z"/></>,arrow:<><path d="M4 12h15m-6-6 6 6-6 6"/></>,check:<path d="m5 12 4 4L19 6"/>,mail:<><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m2 5 10 8L22 5"/></>,download:<><path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/></>};
function Icon({name,size=24}){return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]||paths.check}</svg>}
function Logo(){return <a className="logo" href="/" aria-label="CTRL-UP home">Ctrl<span>Up</span></a>}
function Button({to,children,secondary=false}){return <a className={`btn ${secondary?'btn-ghost':'btn-primary'}`} href={to}>{children}<Icon name="arrow" size={17}/></a>}
function Header(){const [open,setOpen]=useState(false);return <header className="site-header"><div className="nav-wrap"><Logo/><button className="mobile-toggle" aria-expanded={open} aria-controls="main-nav" onClick={()=>setOpen(!open)}>{open?'Close':'Menu'} <span aria-hidden="true">{open?'×':'☰'}</span></button><nav id="main-nav" className={open?'nav open':'nav'} aria-label="Main navigation">{nav.map(([label,p])=><a key={p} href={href(p)} aria-current={page===p?'page':undefined}>{label}</a>)}<a className="mobile-contact" href={href('contact')}>Contact</a></nav><a className="btn btn-primary header-cta" href={href('contact')}>Let's talk <Icon name="arrow" size={16}/></a></div></header>}
function Footer(){return <footer className="site-footer"><div className="footer-grid"><div><Logo/><p className="footer-tag">Recruitment, reengineered.</p><p>Built by IT professionals.<br/>Designed for better hiring.</p></div><div><h3>Explore</h3>{nav.slice(0,3).map(([l,p])=><a key={p} href={href(p)}>{l}</a>)}</div><div><h3>CTRL-UP</h3><a href={href('about')}>About us</a><a href={href('resources')}>Resources</a><a href={href('privacy')}>Privacy Policy</a></div><div><h3>Get in touch</h3><a href={`mailto:${config.email}`}>{config.email}</a><a href={href('contact')}>Contact us</a>{config.linkedin&&<a onClick={()=>track('linkedin_clicked')} href={config.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>}<p>Bucharest, Romania</p></div></div><CookieSettings/><div className="footer-bottom">© {new Date().getFullYear()} CTRL-UP Recruitment. All rights reserved.</div></footer>}
function Heading({eyebrow,title,children,id}){return <div className="section-heading">{eyebrow&&<p className="eyebrow">{eyebrow}</p>}<h2 id={id}>{title}</h2>{children&&<p className="lead">{children}</p>}</div>}
const notes = [
  {tone: 'yellow', lines: ['Technical', 'expertise'], icon: 'code', size: 41},
  {tone: 'pink', lines: ['Human', 'potential'], icon: 'heart', size: 37},
  {tone: 'green', lines: ['Long-term', 'impact'], icon: 'layers', size: 36},
];

function NoteArt({interactive = false}) {
  const Foreground = interactive ? 'div' : React.Fragment;
  return (
    <HoverNotes enabled={interactive} role="img"
      aria-label="Three colourful notes: technical expertise, human potential and long-term impact">
      <div className="art-orbit"/>
      <Foreground {...(interactive && {className: "note-foreground"})}>
        <svg className="art-spark" aria-hidden="true" focusable="false" width="1em" height="1em" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2.6">
          <path d="M16 3v26M3 16h26M7 7l18 18M7 25 25 7"/>
        </svg>
        {notes.map(({tone, lines, icon, size}) => (
          <div className={`sticky note-${tone}`} key={tone}>
            {interactive && <span className="note-glass glass-card" aria-hidden="true"/>}
            <span className="note-icon"><Icon name={icon} size={size}/></span>
            <span className="note-label">{lines[0]}<br/>{lines[1]}</span>
          </div>
        ))}
        <svg className="art-arrow" viewBox="0 0 150 80" fill="none" aria-hidden="true">
          <path d="M5 5c12 51 65 73 103 30 13-16 4-27-8-17-15 15 10 42 40 33m-14-10 14 10-15 10"
            stroke="#111" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </Foreground>
    </HoverNotes>
  );
}

function PageHero({eyebrow,title,children,action,art}){return <section className={`section-shell page-hero${art ? " page-hero-with-art" : ""}`}><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p className="lead">{children}</p>{action&&<div className="actions">{action}</div>}</div>{art === true ? <NoteArt/> : art}</section>}
function Cards({items,columns=3,className=''}){return <div className={`cards columns-${columns} ${className}`}>{items.map(([title,desc,icon,color])=><article className={`feature-card glass-card ${color||'white'}`} key={title}><span className="card-icon"><Icon name={icon}/></span><h3>{title}</h3><p>{desc}</p></article>)}</div>}
function Callout({
  title = 'Better hiring starts with a conversation.',
  text = 'Tell us what your team needs. Together, we can explore the right approach.',
  to = '/contact.html?type=company',
  label = "Let's talk",
}) {
  return (
    <section className="section-shell callout-shell">
      <div className="callout">
        <div>
          <p className="eyebrow">THE NEXT STEP</p>
          <h2>{title}</h2>
          <p>{text}</p>
        </div>
        <Button to={to}>{label}</Button>
      </div>
    </section>
  );
}
function MethodStep({step, index}) {
  const [title, description, icon, color, detail] = step;
  const [pinned, setPinned] = useState(false);
  const [preview, setPreview] = useState(false);
  const expanded = pinned || preview;
  const detailId = `method-detail-${index}`;

  return (
    <article
      className="method-row glass-card"
      data-tone={color}
      data-expanded={expanded}
      onPointerEnter={event => {
        if (canHover(event)) setPreview(true);
      }}
      onPointerLeave={() => setPreview(false)}
    >
      <div className="method-summary">
        <span className={`step-number ${color}`} aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
        <div>
          <h3>
            <button type="button" className="method-toggle" aria-expanded={expanded}
              aria-controls={detailId} aria-describedby={`${detailId}-summary`}
              onClick={event => {
                if (event.detail === 0) setPinned(!expanded);
                else setPinned(!pinned);
                setPreview(false);
              }}>
              <span className="visually-hidden">Step {index + 1}. </span>{title}
              <span className="method-chevron" aria-hidden="true"/>
            </button>
          </h3>
          <p id={`${detailId}-summary`}>{description}</p>
        </div>
        <span className="method-icon"><Icon name={icon}/></span>
      </div>
      <div className="method-detail" id={detailId} inert={!expanded}>
        <div><p>{detail}</p></div>
      </div>
    </article>
  );
}

function StepList() {
  return <div className="method-list">{steps.map((step, index) =>
    <MethodStep key={step[0]} step={step} index={index}/>
  )}</div>;
}

function reflectPointer(event) {
  if (!canHover(event)) return;
  const card = event.currentTarget;
  const bounds = card.getBoundingClientRect();
  card.style.setProperty('--light-x', `${event.clientX - bounds.left}px`);
  card.style.setProperty('--light-y', `${event.clientY - bounds.top}px`);
}

const trustPoints = ['Hands-on IT experience', 'Potential-based selection', 'Candidate readiness'];

function TrustStrip() {
  return (
    <div className="trust-strip section-shell">
      {trustPoints.map(text => <span className="glass-card" onPointerMove={reflectPointer} key={text}>
        <Icon name="check" size={19}/>{text}
      </span>)}
    </div>
  );
}

const specialisationTones = {
  code: 'peach',
  network: 'lilac',
  shield: 'green',
  calendar: 'yellow',
  layers: 'pink',
  users: 'blue',
};

function HomeSpecialisations() {
  return (
    <section className="section-shell home-specialisations">
      <Heading eyebrow="OUR SPECIALISATIONS" title="Technology is our language."/>
      <ul className="specialisations-grid" role="list">
        {areas.map(([title, description, icon], index) => (
          <li key={title} data-tone={specialisationTones[icon]} style={{'--float-index': index}}>
            <div className="specialisation-visual" aria-hidden="true">
              <span className="home-glass specialisation-bubble"><Icon name={icon} size={34}/></span>
            </div>
            <h3>{title}</h3>
            <p>{description}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function useScrollReveal() {
  const ref = useRef(null);
  useEffect(() => {
    if (!window.IntersectionObserver || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const element = ref.current;
    if (element.getBoundingClientRect().top < window.innerHeight) return;

    element.dataset.reveal = 'pending';
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      element.dataset.reveal = 'visible';
      observer.disconnect();
    }, {threshold: 0.12});
    observer.observe(element);
    return () => {
      observer.disconnect();
      delete element.dataset.reveal;
    };
  }, []);
  return ref;
}

function HiringChallenge() {
  const list = useScrollReveal();

  return (
    <section className="section-shell company-editorial hiring-challenge" aria-labelledby="hiring-challenge-heading">
      <div className="hiring-challenge-layout">
        <div className="hiring-challenge-copy">
          <Heading
            id="hiring-challenge-heading"
            eyebrow="THE HIRING CHALLENGE"
            title={<>Hiring is hard.{' '}<br/>Hiring the right people{' '}<br/>shouldn't <span className="orange-ink">be harder.</span></>}
          >
            Technical hiring requires more than matching keywords on a CV. It requires time, technical understanding and the ability to recognise genuine potential.
          </Heading>
          <p className="hiring-challenge-statement">More than a recruitment problem.<br/>A business challenge.</p>
        </div>
        <ol className="hiring-challenge-list company-reveal" ref={list} role="list">
          {hiringChallenges.map(([title, description], index) => (
            <li key={title} style={{'--company-reveal-index': index}}>
              <span className="hiring-challenge-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
              <div><h3>{title}</h3><p>{description}</p></div>
            </li>
          ))}
        </ol>
      </div>
      <p className="hiring-challenge-transition">
        But what does all of this actually cost your{' '}
        <span className="hiring-challenge-transition-end">
          business?
          <a className="home-glass hiring-challenge-arrow" href="#hiring-cost" aria-label="Go to the hidden cost of hiring">
            <Icon name="arrow" size={22}/>
          </a>
        </span>
      </p>
    </section>
  );
}

function HiringCost() {
  return (
    <section className="section-shell company-editorial hiring-cost" id="hiring-cost" aria-labelledby="hiring-cost-heading" tabIndex={-1}>
      <Heading id="hiring-cost-heading" eyebrow="THE HIDDEN COST OF HIRING" title="What is recruitment really costing your business?">
        Every interview takes time away from your core business. Discover the resources your team invests in filling just one position.
      </Heading>
      <RecruitmentCostCalculator/>
      <div className="hiring-cost-cta">
        <div>
          <h3>Your engineers should be engineering.</h3>
          <p>Let CTRL-UP handle technical sourcing and pre-screening, so your team can focus on the candidates who deserve their time.</p>
        </div>
        <Button to="/request-proposal.html">Request a commercial proposal</Button>
      </div>
    </section>
  );
}

function RecruitmentDifference() {
  const list = useScrollReveal();

  return (
    <section className="section-shell company-editorial recruitment-difference" aria-labelledby="recruitment-difference-heading">
      <div className="recruitment-difference-intro">
        <Heading
          id="recruitment-difference-heading"
          eyebrow="THE CTRL-UP DIFFERENCE"
          title="We don't just recruit for technology. We understand it."
        >
          CTRL-UP brings real-world technical and delivery experience into recruitment. We understand the environments our clients operate in, the challenges their teams face and the capabilities that make a difference.
        </Heading>
        <div className="recruitment-difference-art" role="img" aria-label="Overlapping glass spheres for Technical Intelligence and Human Understanding">
          <span className="home-glass company-satellite difference-satellite difference-satellite--small company-float" aria-hidden="true"/>
          <span className="home-glass company-satellite difference-satellite difference-satellite--large company-float" aria-hidden="true"/>
          <div className="home-glass difference-sphere difference-sphere--technical company-float">
            <Icon name="code" size={38}/><span>Technical Intelligence</span>
          </div>
          <div className="home-glass difference-sphere difference-sphere--human company-float">
            <Icon name="heart" size={38}/><span>Human Understanding</span>
          </div>
        </div>
      </div>
      <ul className="recruitment-difference-list company-reveal" ref={list} role="list">
        {hiringDifferentiators.map(([title, description], index) => (
          <li key={title} style={{'--company-reveal-index': index}}>
            <h3>{title}</h3>
            <p>{description}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function MethodPreview() {
  const stepsList = useScrollReveal();

  return (
    <section className="section-shell home-method">
      <div className="method-layout">
        <div className="method-copy">
          <Heading
            eyebrow="OUR RECRUITMENT METHOD"
            title={
              <>From understanding{' '}<br className="method-copy-break"/>
                to lasting{' '}<br className="method-copy-break"/>connections.</>
            }
          >
            A thoughtful approach to finding{' '}<br className="method-copy-break"/>
            the right people, not just filling roles.
          </Heading>
          <a className="method-link" href={href('approach')}>
            Discover our approach <Icon name="arrow" size={23}/>
          </a>
        </div>
        <ol className="method-capsules" ref={stepsList} role="list">
          {steps.map(([title, , , color], index) => (
            <li key={title} data-tone={title === 'Support' ? 'orange' : color} style={{'--float-index': index}}>
              <div className="method-capsule-float">
                <div className="method-capsule">
                  <span className="method-capsule-number">{String(index + 1).padStart(2, '0')}</span>
                  <strong className="method-capsule-title">{title}</strong>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
const bookCovers = {
  RO: { src: romanianCover, lang: 'ro', alt: 'Coperta ghidului Ctrl Up «Tu vorbești corporateză?»' },
  EN: { src: englishCover, lang: 'en', alt: 'Cover of the Ctrl Up guide “Do you speak corporate?”' },
  ES: { src: spanishCover, lang: 'es', alt: 'Portada de la guía de Ctrl Up «¿Hablas corporatés?»' },
};

function BookCover({ language = 'RO' }) {
  const cover = bookCovers[language];
  return (
    <img
      className="book-cover"
      src={cover.src}
      alt={cover.alt}
      lang={cover.lang}
      width={1024}
      height={1536}
      loading="lazy"
    />
  );
}
function ResourcePreview({ language = 'EN' }){return <section className="section-shell"><div className="resource-panel glass-card"><BookCover language={language}/><div><p className="eyebrow">FREE CAREER RESOURCES</p><h2>Do you speak corporate?</h2><p className="lead">A practical guide to the unwritten rules of corporate life. Explore communication, feedback, visibility and professional growth.</p><Button to={href('resources')} secondary>Explore resources</Button></div></div></section>}
function Home(){return <><section className="section-shell hero"><div className="hero-content"><p className="eyebrow">A different kind of recruitment</p><h1>Recruitment,<br/><span className="orange-ink">reengineered.</span></h1><p className="subtitle">Built by IT professionals. Designed for better hiring.</p><p className="lead">We connect technical expertise, human potential and business needs to create a more thoughtful recruitment experience.</p><div className="actions"><Button to={href('hiring-request')}>I'm hiring</Button><Button to={href('candidates')} secondary>I'm looking for a job</Button></div></div><NoteArt interactive/></section><TrustStrip/><section className="section-shell"><Heading eyebrow="WHY CTRL-UP" title="Better hiring starts with better understanding.">We know what it is like to work in technical teams, interview candidates and translate complex requirements into real outcomes. That's the perspective we bring to recruitment.</Heading><Cards items={[['Technical expertise','Real industry experience informs the way we understand roles and assess candidates.','code','peach'],['Human potential','We look beyond job titles and keywords to understand what people can genuinely do and learn.','heart','pink'],['Readiness to succeed','We prepare candidates to understand the role, the team and its expectations.','book','green']]}/></section><HomeSpecialisations/><section className="section-shell"><div className="cards columns-2"><article className="audience-card glass-card peach"><p className="eyebrow">FOR COMPANIES</p><h2>Build stronger teams.</h2><p>Spend less time on irrelevant interviews. Explore technical recruitment and meaningful candidate assessment.</p><Button to={href('companies')} secondary>Explore hiring services</Button></article><article className="audience-card glass-card pink"><p className="eyebrow">FOR CANDIDATES</p><h2>Make your next move count.</h2><p>Discover a recruitment experience that values your abilities, ambition and professional growth.</p><Button to={href('candidates')} secondary>Explore your next step</Button></article></div></section><ResourcePreview/><Callout to="/hiring-request.html" label="Submit a hiring request"/></>}
function Companies() {
  return (
    <>
      <PageHero eyebrow="FOR COMPANIES" title="Better hiring starts with better understanding." action={<Button to="/hiring-request.html">Submit a hiring request</Button>} art={<ConnectedHiringSystem/>}>We help technical teams find relevant talent through structured assessment, a clear understanding of your requirements and preparation that goes beyond the CV.</PageHero>
      <HiringChallenge/>
      <HiringCost/>
      <MethodPreview/>
      <section className="section-shell"><Heading eyebrow="OUR SERVICES" title="A recruitment partner who speaks your language."/><Cards items={services}/></section>
      <section className="section-shell commercial-model" aria-labelledby="commercial-model-heading">
        <div>
          <Heading id="commercial-model-heading" eyebrow="COMMERCIAL MODEL" title="A partnership built around results.">
            Our proposed model is success-based recruitment, with fees and guarantee conditions agreed before work begins. We start by understanding your role and tailoring the recruitment scope to your needs.
          </Heading>
          <Button to={`mailto:${config.email}`} secondary>Send us a direct email</Button>
        </div>
        <MomentumSculpture/>
      </section>
      <Callout/>
    </>
  );
}
function Candidates() {
  return (
    <>
      <PageHero
        eyebrow="FOR CANDIDATES"
        title="Your next role should be more than just your next job."
        action={<Button to="/talent-network.html">Join our Talent Network</Button>}
        art={<AnimatedPuzzle/>}
      >
        We believe good recruitment should recognise genuine skills and potential, help you prepare and support you in making informed career decisions.
      </PageHero>
      <section className="section-shell">
        <Heading eyebrow="YOUR EXPERIENCE" title="More than a CV."/>
        <Cards items={[
          ['Understand your strengths', 'We discuss your experience, aspirations and transferable skills.', 'search', 'peach'],
          ['Prepare with purpose', 'We use realistic mock interviews and targeted guidance when there is a relevant opportunity.', 'book', 'pink'],
          ['Make informed choices', 'Understand the team, the company culture and the role before deciding.', 'users', 'green'],
        ]}/>
      </section>
      <section className="section-shell career-compass-section" aria-labelledby="career-compass-heading">
        <Heading id="career-compass-heading" eyebrow="OUR SPECIALISATIONS" title="Find your direction."/>
        <CareerCompass renderIcon={name => <Icon name={name} size={36}/>}/>
      </section>
      <CareerGallery/>
      <ResourcePreview language="EN"/>
      <CvAnalyser/>
      <Callout
        title="Let's get to know you."
        text="Share your professional interests and the kind of role you are looking for. We will get in touch when there is a relevant opportunity."
        to="/talent-network.html"
        label="Join our network"
      />
    </>
  );
}
function Approach() {
  return (
    <>
      <PageHero
        eyebrow="THE CTRL-UP METHOD"
        title="Recruitment with intention, from start to finish."
        action={<Button to="/partnership.html">Become a recruitment partner</Button>}
        art={<AnimatedMethodologyLayers/>}
      >
        A six-step process designed to bring technical expertise, transparency and candidate development together.
      </PageHero>
      <section className="section-shell narrow"><StepList/></section>
      <RecruitmentDifference/>
      <section className="section-shell our-commitment" aria-labelledby="commitment-heading">
        <Heading id="commitment-heading" eyebrow="OUR COMMITMENT" title="Real capability. Honest preparation.">
          We distinguish existing experience from transferable skills and learning potential. Candidates prepare for interviews independently, with guidance and realistic practice beforehand. We aim to create lasting alignment, not simply fill vacancies.
        </Heading>
        <GoldenSpiralShell/>
      </section>
      <Callout/>
    </>
  );
}
function About(){return <><PageHero eyebrow="ABOUT CTRL-UP" title="Created by people who have been on both sides of the interview." art={<AnimatedPerspectives/>}>Founded by IT professionals with hands-on experience in software development, infrastructure, technical delivery and management, CTRL-UP was built to bridge the gap between traditional recruitment and the real needs of technical teams.</PageHero><section className="section-shell"><div className="cards columns-2"><article className="audience-card glass-card peach"><p className="eyebrow">OUR MISSION</p><h2>Make technical hiring more meaningful.</h2><p>We aim to reduce unnecessary interviews, improve hiring quality and help professionals enter their next role with confidence, clarity and purpose.</p></article><article className="audience-card glass-card pink"><p className="eyebrow">OUR VISION</p><h2>Redefine the way recruitment works.</h2><p>Build lasting relationships with businesses and people, with genuine expertise, potential and growth at the centre.</p></article></div></section><BehindTheName/><section className="section-shell about-values" aria-labelledby="about-values-heading">
      <Heading id="about-values-heading" eyebrow="OUR VALUES" title="What matters to us."/>
      <ValuesInMotion/>
    </section><Manifesto/><Callout/></>}
function Resources(){const [lang,setLang]=useState('RO');const book=config.books.find(x=>x.code===lang);return <><PageHero eyebrow="CTRL-UP RESOURCES" title="Knowledge should open doors." art={<AnimatedKnowledgeBloom/>}>Practical resources to help professionals navigate their career with greater confidence and clarity.</PageHero><section className="section-shell"><div className="resource-panel glass-card"><BookCover language={book.code}/><div><p className="eyebrow">FREE DIGITAL GUIDE</p><h2>Do you speak corporate?</h2><p className="lead">Understand the unwritten rules of corporate life, from ownership and stakeholder communication to feedback and visibility.</p><label className="field">Select your language<select value={lang} onChange={e=>setLang(e.target.value)}>{config.books.map(b=><option key={b.code} value={b.code}>{b.language}</option>)}</select></label>{book.available?<a className="btn btn-primary" href={book.path} onClick={()=>track('resource_downloaded')} download><Icon name="download" size={18}/> Download free PDF</a>:<p className="availability" role="status">The {book.language} edition is not yet available on this website.</p>}<p className="fine-print">No payment or registration required for published editions.</p></div></div></section><CvAnalyser/></>}
function Contact(){const initial=new URLSearchParams(location.search).get('type')==='candidate'?'candidate':'company';const [type,setType]=useState(initial);const [status,setStatus]=useState('');const [busy,setBusy]=useState(false);async function submit(e){e.preventDefault();const data=new FormData(e.currentTarget);data.set('type',type);data.set('classification','GENERAL_CONTACT');setBusy(true);setStatus('');try{const res=await fetch('/api/enquiries.php',{method:'POST',body:data,headers:{Accept:'application/json'}});const receipt=await res.json();if(!res.ok || !receipt.reference){setStatus(receipt.error || 'Your enquiry could not be submitted.');return;}track('contact_submitted',receipt.reference);setStatus('Thank you. Your enquiry has been received.');e.target.reset();}catch{setStatus(`We could not submit your enquiry. Please email ${config.email} directly.`);}finally{setBusy(false);}}return <><PageHero eyebrow="CONTACT" title="Let's start a conversation.">Tell us a little about your hiring needs or your next career move.</PageHero><section className="section-shell contact-section"><div><h2>Get in touch.</h2><p className="lead">Based in Bucharest, Romania. Available for remote collaboration.</p><a className="email-link" href={`mailto:${config.email}`}><Icon name="mail"/>{config.email}</a><div className="actions"><Button secondary to="/book-a-call.html">Book an introductory call</Button></div><ContactConversation/><section className="contact-next glass-card green" aria-labelledby="contact-next-heading"><h3 id="contact-next-heading">What happens next?</h3><p>We review your message, understand your needs and get back to you with the right next steps.</p></section></div><form className="contact-form glass-card" onSubmit={submit}><div className="tabs" aria-label="Enquiry type">{[['company',"I'm hiring"],['candidate',"I'm a candidate"]].map(([k,t])=><button key={k} type="button" aria-pressed={type===k} className={type===k?'active':''} onClick={()=>{setType(k);setStatus('')}}>{t}</button>)}</div><input className="enquiry-trap" name="fax" tabIndex="-1" aria-hidden="true" autoComplete="off"/><h3>{type==='company'?'Discuss a partnership':'Join our Talent Network'}</h3><label className="field">Full name<input name="Name" required autoComplete="name"/></label>{type==='company'&&<label className="field">Company name<input name="Company" required autoComplete="organization"/></label>}<label className="field">{type==='company'?'Business email':'Email address'}<input name="email" type="email" required autoComplete="email"/></label>{type==='candidate'&&<label className="field">Current role or area of expertise<input name="Role"/></label>}<label className="field">{type==='company'?'Hiring requirements':'Career interests'}<textarea name="Message" required rows="5"/></label><BusinessNotice candidate={type==='candidate'}/><button className="btn btn-primary" disabled={busy} type="submit">{busy?'Sending…':'Send enquiry'}<Icon name="arrow" size={18}/></button>{status&&<p role="status" className="form-status">{status}</p>}</form></section></>}
const pages={'hiring-request':()=> <RecruitmentForm route="hiring-request"/>,'request-proposal':()=> <RecruitmentForm route="request-proposal"/>,'partnership':()=> <RecruitmentForm route="partnership"/>,'talent-network':()=> <RecruitmentForm route="talent-network"/>,'book-a-call':BookingPage,index:Home,companies:Companies,candidates:Candidates,approach:Approach,about:About,resources:Resources,contact:Contact,privacy:PrivacyPolicy};const Screen=pages[page]||Home;
createRoot(document.getElementById('root')).render(<React.StrictMode><GlassRefraction/><a className="skip-link" href="#main">Skip to content</a><Header/><main id="main"><Screen/></main><Footer/></React.StrictMode>);

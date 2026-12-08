import {BusinessNotice, TalentNotice, PolicyLink} from './PrivacyNotices';
import terms from '../privacy-terms.json';
import React, {useEffect, useRef, useState} from 'react';
import {config} from '../config';
import './recruitment-forms.css';

function useResource(url) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    fetch(url, {signal: controller.signal}).then(response => {
      if (!response.ok) throw Error();
      return response.json();
    }).then(setData).catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [url]);
  return {data, error};
}

function Field({field}) {
  const {name, label, type, options, required} = field;
  const props = {name, required};
  if (type === 'multi') return <fieldset className="recruit-options"><legend>{label}</legend>
    {options.map(option => <label key={option}><input type="checkbox" name={name + '[]'} value={option}/> {option}</label>)}
  </fieldset>;
  if (type === 'consent') return <label className="recruit-consent"><input {...props} type="checkbox" value="yes"/> {label}</label>;
  let input;
  if (type === 'select') input = <select {...props} defaultValue=""><option value="">Select an option</option>{options.map(o => <option key={o}>{o}</option>)}</select>;
  else if (type === 'textarea') input = <textarea {...props} rows="3" maxLength="3000"/>;
  else if (type === 'file') input = <><input {...props} type="file" accept=".pdf,.docx" onChange={e => {
    const file = e.target.files[0];
    e.target.setCustomValidity(file && (file.size > 5242880 || !/\.(pdf|docx)$/i.test(file.name)) ? 'Choose a PDF or DOCX up to 5 MB.' : '');
  }}/><small>PDF or DOCX, up to 5 MB.</small></>;
  else if (type === 'number' || type === 'years') input = <input {...props} type="number" min={type === 'years' ? 0 : 1} max={type === 'years' ? 100 : 100000} step="1"/>;
  else input = <input {...props} type={type} maxLength="300"/>;
  return <label className={'field recruit-' + type}><span>{label}{required && ' *'}</span>{input}</label>;
}

export function RecruitmentForm({route}) {
  const {data, error} = useResource('/enquiry-fields.json');
  const spec = data?.[route];
  const talent = route === 'talent-network';
  const privacy = useResource(talent && !import.meta.env.DEV ? '/api/privacy.php' : null);
  const closed = talent && !import.meta.env.DEV && !privacy.data?.candidateEnabled;
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [receipt, setReceipt] = useState('');
  const stepTitle = useRef(null);
  const firstRender = useRef(true);
  useEffect(() => {
    if (!firstRender.current) stepTitle.current?.focus();
    firstRender.current = false;
  }, [step]);
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    for (const control of form.elements) {
      if (!control.closest('[hidden]') && control.willValidate && !control.reportValidity()) return;
    }
    setMessage('');
    if (talent && step < spec.groups.length - 1) { setStep(step + 1); return; }
    setBusy(true);
    try {
      const body = new FormData(form);
      body.set('classification', spec.classification);
      if (talent) body.set('privacyVersion', terms.version);
      const response = await fetch('/api/enquiries.php', {method:'POST', body});
      const result = await response.json();
      if (!response.ok || !result.reference) throw Error(result.error || 'Please try again later.');
      setReceipt(result.reference);
    } catch (error) {
      setMessage(error instanceof SyntaxError ? 'Submission is unavailable. Please try again later.' : error.message);
    } finally { setBusy(false); }
  }
  if (!spec) return <section className="section-shell" role="status">{error ? 'The form could not load. Please refresh the page.' : 'Loading form…'}</section>;
  return <section className="section-shell recruitment-page" data-route={route}>
    <p className="eyebrow">{talent ? 'For candidates' : 'For companies'}</p><h1>{spec.title}</h1>
    {closed ? <p role="status">{privacy.data || privacy.error ? 'Talent Network registration is currently unavailable.' : 'Checking registration availability…'}</p> : receipt ? <p className="lead" role="status">Thank you. We received your submission. Your reference is {receipt}.</p> :
    <form noValidate onSubmit={submit}>
      {talent && <div className="recruit-progress"><label htmlFor="registration-progress">Step {step + 1} of 4</label><progress id="registration-progress" value={step + 1} max="4"/></div>}
      <input className="enquiry-trap" name="fax" tabIndex="-1" aria-hidden="true" autoComplete="off"/>
      {spec.groups.map((group, i) => <section key={group.title} hidden={talent && step !== i}>
        <h2 tabIndex="-1" ref={talent && step === i ? stepTitle : null}>{group.title}</h2>
        {talent && i === 3 && <TalentNotice/>}
        <div className="recruit-fields">{group.fields.map(field => <Field key={field.name} field={field}/>)}</div>
      </section>)}
      <p className="fine-print">Fields marked * are required.</p>
      {!talent && <BusinessNotice/>}
      {!talent && <p className="fine-print recruit-fee">
        <strong>No upfront fees. No hire, no fee.</strong>{' '}
        Our recruitment fee ranges from 10% to 15% of the candidate’s annual gross base salary, depending on the role and recruitment complexity, and is payable only once the candidate officially starts employment with your company.
      </p>}
      <div className="actions">{talent && step > 0 && <button className="btn btn-ghost" type="button" disabled={busy} onClick={() => {setMessage(''); setStep(step - 1);}}>Back</button>}
      <button className="btn btn-primary" disabled={busy}>{busy ? 'Sending…' : talent && step < 3 ? 'Continue' : spec.button}</button></div>
      <p role="status">{message}</p>
    </form>}
  </section>;
}

export function BookingPage() {
  const {data, error} = useResource('/api/booking.php');
  return <section className="section-shell recruitment-page booking-page"><p className="eyebrow">Get in touch</p><h1>Book an introductory call.</h1>
    {data?.url ? <><p className="privacy-note">Cal.com uses your name, email, company and appointment details to check availability, arrange the call and manage changes. {data.googleCalendar && 'Google Calendar manages the calendar event. '}{data.googleMeet && 'Google Meet provides the meeting link. '}{data.hostingerEmail && 'Hostinger Email delivers internal booking notifications. '}See our <PolicyLink section="#booking"/>.</p><iframe src={data.embedUrl} title="Select an appointment and book your introductory call"/><a href={data.url}>Open the scheduling calendar</a></> :
    <p role="status">{error || data ? <>Online scheduling is currently unavailable. Email <a href={'mailto:' + config.email}>{config.email}</a> to arrange a call.</> : 'Loading calendar…'}</p>}
  </section>;
}

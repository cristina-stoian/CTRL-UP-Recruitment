import {track} from '../analytics';
import {AssessmentNotice, PolicyLink} from './PrivacyNotices';
import terms from '../privacy-terms.json';
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {areas} from '../content';
import './career-gallery.css';

const categoryIds = ['software-engineering', 'networking', 'cloud-security', 'project-management', 'business-product', 'technical-leadership'];
const categories = Object.fromEntries(areas.map(([title], index) => [categoryIds[index], title]));
const emptyResult = {status: 'loading', jobs: []};
const dateFormat = new Intl.DateTimeFormat('en-GB', {dateStyle: 'medium'});
const checkedFormat = new Intl.DateTimeFormat('en-GB', {dateStyle: 'medium', timeStyle: 'short'});

function safeJobLink(link) {
  try {
    const url = new URL(link);
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password;
  } catch {
    return false;
  }
}

function useOpportunities(category, refresh, requestRefresh) {
  const [result, setResult] = useState(emptyResult);

  useEffect(() => {
    const request = new AbortController();
    let active = true;
    let timeout;
    let retry;
    let expiry;
    let expiresAt = 0;
    let expiryRequested = false;
    setResult({...emptyResult, category, refresh});

    function checkExpiry() {
      if (expiresAt && Date.now() >= expiresAt && !expiryRequested) {
        expiryRequested = true;
        requestRefresh();
      }
    }

    async function load(attempt = 0) {
      timeout = window.setTimeout(() => request.abort(), 12000);
      try {
        const response = await fetch(`/api/jobs?category=${encodeURIComponent(category)}`, {
          signal: request.signal, cache: 'no-store',
        });
        const payload = await response.json();
        if (!active) return;
        if (payload.status === 'refreshing' && attempt < 2) {
          retry = window.setTimeout(() => load(attempt + 1), 2000);
          return;
        }
        expiresAt = Date.parse(payload.expiresAt);
        if (!response.ok || !['ready', 'partial', 'empty'].includes(payload.status)
          || !Array.isArray(payload.jobs) || !(expiresAt > Date.now())) {
          setResult({category, refresh, status: 'unavailable', reason: payload.reason, jobs: []});
          return;
        }
        const jobs = payload.jobs.filter(job => typeof job?.title === 'string'
          && typeof job.id === 'string' && Object.hasOwn(categories, job.category) && safeJobLink(job.link)).slice(0, 6);
        setResult({...payload, jobs, category, refresh});
        expiry = window.setTimeout(checkExpiry, expiresAt - Date.now() + 10);
      } catch {
        if (active) setResult({category, refresh, status: 'unavailable', jobs: []});
      } finally {
        window.clearTimeout(timeout);
      }
    }

    load();
    document.addEventListener('visibilitychange', checkExpiry);
    return () => {
      active = false;
      request.abort();
      window.clearTimeout(timeout);
      window.clearTimeout(retry);
      window.clearTimeout(expiry);
      document.removeEventListener('visibilitychange', checkExpiry);
    };
  }, [category, refresh, requestRefresh]);

  return result.category === category && result.refresh === refresh ? result : emptyResult;
}

function JobMeta({job}) {
  const updated = Date.parse(job.updated);
  const fields = [job.company, job.location, job.salary].filter(Boolean);
  const hasSource = job.source || Number.isFinite(updated);
  if (!fields.length && !hasSource) return null;

  return (
    <div className="career-job-meta">
      {fields.length > 0 && <p>{fields.join(' · ')}</p>}
      {hasSource && <p className="career-job-source">
        {job.source && <span>Source: {job.source}</span>}
        {Number.isFinite(updated) && <span>Updated <time dateTime={job.updated}>{dateFormat.format(updated)}</time></span>}
      </p>}
    </div>
  );
}

function JobActions({job, onRegister}) {
  return (
    <div className="career-job-actions">
      {onRegister && <button className="btn btn-primary" type="button" onClick={event => onRegister(job, event.currentTarget)}>Apply with CtrlUp</button>}
      <a className="career-ad-link" onClick={()=>track('job_outbound_clicked')} href={job.link} target="_blank" rel="noopener">Open external job ad <span aria-hidden="true">↗</span></a>
    </div>
  );
}

function CandidateRegistration({job, policy, onClose}) {
  const dialog = useRef(null);
  const heading = useRef(null);
  const pending = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [reference, setReference] = useState(null);

  useEffect(() => {
    if (!dialog.current.open) dialog.current.showModal();
    heading.current.focus();
    return () => pending.current?.abort();
  }, []);

  async function submit(event) {
    event.preventDefault();
    if (pending.current) return;
    const data = new FormData(event.currentTarget);
    const cv = data.get('cv');
    if (!cv?.size || cv.size > 5 * 1024 * 1024 || !/\.pdf$/i.test(cv.name)) {
      setError('Choose a non-empty PDF CV that is 5 MB or smaller.');
      return;
    }
    const selection = {
      selectedOpportunityId: job.id,
      selectedOpportunityTitle: job.title,
      selectedOpportunityCompany: job.company,
      selectedOpportunityLocation: job.location,
      selectedOpportunityUrl: job.link,
      selectedOpportunitySource: job.source,
      selectedOpportunityCategory: job.category,
      registrationTimestamp: new Date().toISOString(),
      privacyVersion: terms.version,
    };
    Object.entries(selection).forEach(([key, value]) => data.set(key, value ?? ''));
    data.set('futureContactConsent', data.has('futureContactConsent') ? '1' : '0');
    const request = new AbortController();
    pending.current = request;
    setBusy(true);
    setError('');
    const timeout = window.setTimeout(() => request.abort(), 30000);
    try {
      const response = await fetch('/api/candidates/register', {method: 'POST', body: data, signal: request.signal});
      const payload = await response.json();
      if (response.status !== 201 || payload?.ok !== true || !/^[a-f0-9]{32}$/.test(payload.reference ?? '')) {
        setError(typeof payload?.error === 'string' ? payload.error : 'We could not confirm your registration. Please try again later.');
        return;
      }
      track('candidate_registered',payload.reference);
      setReference(payload.reference);
    } catch {
      setError('We could not confirm your registration. Please try again later.');
    } finally {
      window.clearTimeout(timeout);
      pending.current = null;
      setBusy(false);
    }
  }

  return (
    <dialog className="career-dialog" ref={dialog} aria-labelledby="career-registration-heading" onClose={onClose}
      onCancel={event => { if (pending.current) event.preventDefault(); }}>
      <header className="career-dialog-header">
        <h2 id="career-registration-heading" ref={heading} tabIndex={-1}>Apply with CtrlUp</h2>
        <button type="button" className="career-dialog-close" aria-label="Close registration" disabled={busy}
          onClick={() => dialog.current.close()}>×</button>
      </header>
      <div className="career-selection">
        <p className="career-kicker">Selected opportunity · {categories[job.category]}</p>
        <h3>{job.title}</h3>
        <JobMeta job={job}/>
        <JobActions job={job}/>
      </div>
      {reference ? (
        <p className="career-submission-status" role="status">Your assessment request has been received. This is not a direct job application. Our team will review your profile and contact you regarding the next steps. Your reference is <strong>{reference}</strong>.</p>
      ) : !policy?.enabled ? (
        <p className="career-submission-status">CtrlUp assessment requests are currently unavailable. You can apply through the external job ad above.</p>
      ) : (
        <form className="career-registration-form" onSubmit={submit}>
          <AssessmentNotice/>
          <p className="privacy-note">For this assessment, we keep your details and CV for up to {policy.retentionDays} days.</p>
          <div className="career-registration-fields">
            <label className="field">Full name<input name="fullName" required maxLength={160} autoComplete="name"/></label>
            <label className="field">Email address<input name="email" type="email" required maxLength={254} autoComplete="email"/></label>
            <label className="field">Phone number (optional)<input name="phone" type="tel" maxLength={40} autoComplete="tel"/></label>
            <label className="field">LinkedIn profile (optional)<input name="linkedin" type="url" maxLength={500}/></label>
            <label className="field">Current location<input name="currentLocation" required maxLength={160} autoComplete="address-level2"/></label>
            <label className="field">Current role<input name="currentRole" required maxLength={160} autoComplete="organization-title"/></label>
            <label className="field">Years of experience<input name="yearsOfExperience" type="number" min="0" max="80" step="0.5" required/></label>
            <label className="field">CV (PDF, max. 5 MB)<input name="cv" type="file" accept=".pdf,application/pdf" required/></label>
            <label className="field career-full-width">Additional skills<input name="additionalSkills" maxLength={1600}/></label>
            <label className="field career-full-width">Optional message<textarea name="message" maxLength={2400} rows={3}/></label>
          </div>
          <div hidden><label>Website<input name="website" tabIndex={-1} autoComplete="off"/></label></div>
          <p className="privacy-note">Your personal data will be processed by CtrlUp for the purpose of reviewing your request, assessing your professional profile and contacting you regarding this opportunity. For information about how we collect, store, protect and retain your data, please read our <PolicyLink section="#candidate-registration"/>.</p>
          <label className="career-consent">
            <input name="registrationConsent" type="checkbox" value="1" required/>
            <span>{terms.acknowledgement}</span>
          </label>
          <label className="career-consent">
            <input name="futureContactConsent" type="checkbox" value="1"/>
            <span>{terms.futureContact} (Optional)</span>
          </label>
          {error && <p className="career-form-error" role="alert">{error}</p>}
          <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Submitting registration…' : 'Request an assessment'}</button>
        </form>
      )}
    </dialog>
  );
}

export function CareerGallery() {
  const [category, setCategory] = useState('all');
  const [refresh, setRefresh] = useState(0);
  const [selectedJobId, setSelectedJobId] = useState(null);
  const [selection, setSelection] = useState(null);
  const opener = useRef(null);
  const filters = useRef(null);
  const requestRefresh = useCallback(() => setRefresh(previous => previous + 1), []);
  const result = useOpportunities(category, refresh, requestRefresh);
  const selectedJob = result.jobs.find(job => job.id === selectedJobId) ?? result.jobs[0];
  // Jooble sometimes supplies disconnected search excerpts instead of a paragraph.
  const preview = selectedJob?.snippet?.split(/\.{3,}|…+/u).map(part => part.trim()).find(Boolean);
  const checkedAt = Date.parse(result.fetchedAt);

  function register(job, trigger) {
    opener.current = trigger;
    setSelection({job, policy: result.registration});
  }

  return (
    <section className="section-shell career-gallery" id="career-gallery" aria-labelledby="career-gallery-heading">
      <div className="section-heading">
        <h2 id="career-gallery-heading">CTRL-UP Career Gallery</h2>
        <p className="lead">Explore technical opportunities in Romania. These are third-party listings provided by <a href="https://ro.jooble.org/" target="_blank" rel="noopener noreferrer">Jooble</a>.</p>
      </div>
      <div className="career-filters" role="group" aria-label="Recruitment categories" ref={filters}>
        {Object.entries({all: 'All opportunities', ...categories}).map(([id, label]) => (
          <button key={id} type="button" className="career-filter" aria-pressed={category === id} onClick={() => setCategory(id)}>{label}</button>
        ))}
      </div>

      {result.status === 'loading' && <p className="career-gallery-state" role="status">Checking for opportunities…</p>}
      {result.status === 'empty' && <p className="career-gallery-state" role="status">There are no current opportunities in this category.</p>}
      {result.status === 'unavailable' && (
        <div className="career-gallery-state">
          <p role="status">{result.reason === 'quota' ? 'The gallery has reached its daily refresh limit.' : 'Live opportunities are temporarily unavailable.'}</p>
          <button className="btn btn-ghost" type="button" onClick={requestRefresh}>Try again</button>
        </div>
      )}

      {selectedJob && (
        <>
          <div className="career-gallery-grid" data-single={result.jobs.length === 1}>
            <article id="selected-opportunity" className="career-feature glass-card peach" tabIndex={-1} aria-labelledby="selected-opportunity-title">
              <p className="career-kicker">Selected opportunity <span>· {categories[selectedJob.category]}</span></p>
              <h3 id="selected-opportunity-title">{selectedJob.title}</h3>
              <JobMeta job={selectedJob}/>
              {preview && <p className="career-feature-snippet">{preview}</p>}
              <JobActions job={selectedJob} onRegister={register}/>
            </article>
            {result.jobs.length > 1 && (
              <ul className="career-listings" role="list" aria-label="All opportunities">
                {result.jobs.map(job => (
                  <li className="career-listing" key={job.id}>
                    <p className="career-kicker">{categories[job.category]}</p>
                    <h3>
                      <a className="career-title-link" href="#selected-opportunity"
                        aria-current={job.id === selectedJob.id ? 'true' : undefined}
                        onClick={() => setSelectedJobId(job.id)}>{job.title}</a>
                    </h3>
                    <JobMeta job={job}/>
                    <JobActions job={job}/>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <p className="career-freshness" role="status">
            {Number.isFinite(checkedAt) && <>Listings checked {checkedFormat.format(checkedAt)}. </>}
            {result.status === 'partial' && 'Some categories are temporarily unavailable. '}
          </p>
        </>
      )}
      {selection && <CandidateRegistration {...selection} onClose={() => {
        setSelection(null);
        const trigger = opener.current?.isConnected ? opener.current : filters.current?.querySelector('[aria-pressed="true"]');
        trigger?.focus();
      }}/>}
    </section>
  );
}

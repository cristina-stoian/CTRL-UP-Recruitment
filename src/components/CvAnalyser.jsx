import {track} from '../analytics';
import terms from '../privacy-terms.json';
import React, {useEffect, useRef, useState} from 'react';
import './cv-analyser.css';

const MAX_PDF_SIZE = 5 * 1024 * 1024;
const API_URL = '/api/analyze-cv.php';
const scoreLabel = score => score >= 80 ? 'Strong CV' : score >= 50 ? 'Room to improve' : 'Needs work';
const sharingMessages = {
  not_requested: 'Your CV is not retained by CTRL-UP after processing. It is processed by our AI service provider as described in our Privacy Policy.',
  sent: 'Your CV has been shared with CTRL-UP for consideration regarding relevant career opportunities.',
  duplicate: 'This PDF was already shared with CTRL-UP. No additional email was sent.',
  unavailable: 'CV sharing is currently unavailable. Your analysis is complete, and no new sharing email was sent.',
  rate_limited: 'The daily CV sharing limit has been reached. Your analysis is complete, and no new sharing email was sent.',
  unconfirmed: 'We could not confirm CV sharing. Your analysis is complete. To avoid a duplicate email, please contact CTRL-UP before uploading again.',
};

function ScoreRing({score}) {
  const hasScore = Number.isFinite(score);
  const value = hasScore ? Math.max(0, Math.min(100, Math.round(score))) : 0;
  return (
    <div className={`cv-ring${hasScore ? ' cv-ring--result' : ''}`}
      role="img" aria-label={hasScore ? `CV score: ${value} out of 100` : 'CV score available after analysis'}>
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle className="cv-ring-track" cx="60" cy="60" r="52"/>
        <circle className="cv-ring-progress" cx="60" cy="60" r="52" pathLength="100"
          style={{'--cv-progress': hasScore ? value : 28}}/>
      </svg>
      <span aria-hidden="true"><strong>{hasScore ? value : '?'}</strong><small> /100</small></span>
    </div>
  );
}

function AnalysisResults({result, onReset}) {
  const sharing = result.cv_sharing;
  const message = sharingMessages[sharing?.status] || sharingMessages.unconfirmed;
  return (
    <div className="cv-results">
      <div className="cv-result-summary">
        <ScoreRing score={result.score}/>
        <div><p className="eyebrow">{scoreLabel(result.score)}</p><p>{result.verdict}</p></div>
      </div>
      <div className="cv-categories">
        {result.categories.map(category => (
          <section className="cv-category" key={category.key}>
            <div><h3>{category.name}</h3><strong>{category.score}/{category.max}</strong></div>
            <progress aria-label={category.name} value={category.score} max={category.max}/>
            <p>{category.comment}</p>
          </section>
        ))}
      </div>
      {result.strengths.length > 0 && <section><h3>Strengths</h3><ul>{result.strengths.map((text, index) => <li key={index}>{text}</li>)}</ul></section>}
      {result.fixes.length > 0 && <section><h3>Recommendations</h3><ol>{result.fixes.map((text, index) => <li key={index}>{text}</li>)}</ol></section>}
      <p className="cv-sharing-status" role="status">{message}{sharing?.reference && <> Reference: <strong>{sharing.reference}</strong>.</>}</p>
      <p className="fine-print">To withdraw sharing consent, email <a href="mailto:contact@ctrl-up.ro">contact@ctrl-up.ro</a>. This AI feedback is advisory. CTRL-UP does not use this score to select, rank, or reject candidates. <a href="/privacy.html#cv-analysis">Privacy Policy</a></p>
      <button type="button" className="btn btn-ghost" onClick={onReset}>Analyse another CV</button>
    </div>
  );
}

export function CvAnalyser() {
  const dialog = useRef(null);
  const trigger = useRef(null);
  const heading = useRef(null);
  const request = useRef(null);
  const dragDepth = useRef(0);
  const [file, setFile] = useState(null);
  const [consent, setConsent] = useState(false);
  const [share, setShare] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [phase, setPhase] = useState('upload');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (dialog.current?.open) heading.current?.focus();
  }, [phase]);

  useEffect(() => () => request.current?.abort(), []);

  function reset() {
    request.current?.abort();
    request.current = null;
    dragDepth.current = 0;
    setFile(null);
    setConsent(false);
    setShare(false);
    setDragging(false);
    setPhase('upload');
    setResult(null);
    setError('');
  }

  function selectFile(selected) {
    setError('');
    if (!selected) {
      setFile(null);
      return;
    }
    if (!/\.pdf$/i.test(selected.name)) {
      setFile(null);
      setError('Please choose a PDF file.');
    } else if (selected.size === 0 || selected.size > MAX_PDF_SIZE) {
      setFile(null);
      setError('Choose a non-empty PDF that is 5 MB or smaller.');
    } else {
      setFile(selected);
    }
  }

  async function analyse(event) {
    event.preventDefault();
    if (!file || !consent || request.current) return;
    const data = new FormData(event.currentTarget);
    data.set('cv', file);
    data.set('privacyVersion', terms.version);
    data.set('consent', 'da');
    data.set('share_cv_with_ctrlup', share ? '1' : '0');
    const controller = new AbortController();
    request.current = controller;
    setError('');
    setPhase('loading');
    const timeout = window.setTimeout(() => controller.abort(), 150000);

    try {
      const response = await fetch(API_URL, {method: 'POST', body: data, signal: controller.signal});
      const payload = await response.json().catch(() => null);
      if (request.current !== controller) return;
      if (!response.ok || !payload?.ok) {
        const fallback = import.meta.env.DEV && !payload
          ? 'The local CV API did not respond. Check that the PHP server is running with npm run dev:php.'
          : 'CV analysis is currently unavailable. Please try again later.';
        throw new Error(typeof payload?.error === 'string' ? payload.error : fallback);
      }
      if (!Number.isFinite(payload.score) || !Array.isArray(payload.categories)
        || !Array.isArray(payload.strengths) || !Array.isArray(payload.fixes)) {
        throw new Error('The analysis response was incomplete. Please try again.');
      }
      track('cv_analysis_completed');
      setResult(payload);
      setFile(null);
      setPhase('result');
    } catch (failure) {
      if (request.current !== controller) return;
      setPhase('upload');
      setError(controller.signal.aborted
        ? 'The request timed out. If you opted to share your CV, we could not confirm sharing.'
        : failure instanceof Error ? failure.message : 'CV analysis could not be completed.');
    } finally {
      window.clearTimeout(timeout);
      if (request.current === controller) request.current = null;
    }
  }

  const title = phase === 'loading' ? 'Analysing your CV' : phase === 'result' ? 'Your CV analysis' : 'Analyse your CV';

  return (
    <section className="section-shell" aria-labelledby="cv-analyser-heading">
      <div className="cv-promo glass-card green">
        <div>
          <p className="eyebrow">FREE AI-POWERED TOOL</p>
          <h2 id="cv-analyser-heading">Is your CV working for you?</h2>
          <p className="lead">Get a clearer understanding of your CV, discover your strengths and identify what you could improve.</p>
          <ul className="cv-benefits">
            <li>Personalised AI-powered feedback</li>
            <li>Actionable recommendations</li>
            <li>Free and confidential analysis</li>
          </ul>
          <button ref={trigger} type="button" className="btn btn-primary" onClick={() => {
            reset();
            dialog.current.showModal();
            heading.current.focus();
          }}>Analyse my CV for free <span aria-hidden="true">→</span></button>
        </div>
        <ScoreRing/>
      </div>

      <dialog ref={dialog} className="cv-dialog" aria-labelledby="cv-dialog-title" onClose={() => {
        reset();
        trigger.current?.focus();
      }}>
        <header className="cv-dialog-header">
          <h2 id="cv-dialog-title" ref={heading} tabIndex={-1}>{title}</h2>
          <button type="button" className="cv-close" aria-label="Close CV analyser" onClick={() => dialog.current.close()}>×</button>
        </header>

        {phase === 'upload' && (
          <form className="cv-form" onSubmit={analyse}>
            <div className={`cv-drop${dragging ? ' cv-drop--active' : ''}`}
              onDragOver={event => event.preventDefault()}
              onDragEnter={event => { event.preventDefault(); dragDepth.current += 1; setDragging(true); }}
              onDragLeave={() => { dragDepth.current = Math.max(0, dragDepth.current - 1); if (!dragDepth.current) setDragging(false); }}
              onDrop={event => {
                event.preventDefault();
                dragDepth.current = 0;
                setDragging(false);
                selectFile(event.dataTransfer.files[0]);
              }}>
              <input id="cv-pdf" className="visually-hidden" type="file" accept=".pdf,application/pdf"
                aria-describedby="cv-file-help" onChange={event => {
                  selectFile(event.target.files[0]);
                  event.target.value = '';
                }}/>
              <label htmlFor="cv-pdf">Choose a PDF</label>
              <p id="cv-file-help">Or drag and drop it here. Maximum 5 MB.</p>
              {file && <p className="cv-file" role="status">Selected: {file.name}</p>}
            </div>

            <p className="privacy-note">CtrlUp sends your PDF to Anthropic’s Claude API to generate feedback. The server reads a temporary upload and returns the assessment to your browser. Analysis alone does not add your CV or score to a recruitment database. If you also choose to share it, the original PDF is sent to the CtrlUp recruitment mailbox after analysis. Avoid uploading unnecessary sensitive information.</p>
            <div className="cv-consent">
              <input id="cv-ai-consent" type="checkbox" required checked={consent} onChange={event => setConsent(event.target.checked)}/>
              <div>
                <label htmlFor="cv-ai-consent">{terms.aiAnalysis}</label>
                <a className="cv-privacy-link" href="/privacy.html#cv-analysis" target="_blank" rel="noopener">Read the Privacy Policy (opens in a new tab)</a>
              </div>
            </div>

            <div className="cv-opt-in">
              <h3>Open to new opportunities?</h3>
              <div className="cv-consent">
                <input id="cv-share-consent" type="checkbox" checked={share} aria-describedby="cv-sharing-help" onChange={event => setShare(event.target.checked)}/>
                <div>
                  <label htmlFor="cv-share-consent">{terms.cvSharing}</label>
                  <p id="cv-sharing-help">This is entirely optional and does not affect your free CV analysis.</p>
                </div>
              </div>
            </div>
            <div hidden><label>Website<input name="website" tabIndex={-1} autoComplete="off"/></label></div>
            {error && <p className="cv-error" role="alert">{error}</p>}
            <button type="submit" className="btn btn-primary" disabled={!file || !consent}>Analyse my CV for free</button>
          </form>
        )}

        {phase === 'loading' && (
          <div className="cv-loading" role="status">
            <span className="cv-spinner" aria-hidden="true"/>
            <p>Reviewing your CV and preparing recommendations. This may take a minute.</p>
          </div>
        )}

        {phase === 'result' && result && <AnalysisResults result={result} onReset={reset}/>}
      </dialog>
    </section>
  );
}

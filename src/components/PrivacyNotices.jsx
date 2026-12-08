import React from 'react';
import './privacy-notices.css';

export function PolicyLink({section = ''}) {
  return <a className="policy-link" href={'/privacy.html' + section} target="_blank" rel="noopener noreferrer">Privacy Policy</a>;
}

export function AssessmentNotice() {
  return <div className="privacy-note assessment-notice">
    <p>By applying through CtrlUp, you are submitting a request for an initial suitability assessment, not a direct application to the employer. We review your profile, experience and career preferences to help determine whether this opportunity is the right fit for you. We will discuss any next steps with you before forwarding your profile to an employer.</p>
    <p><strong>Your profile will not be forwarded to an employer without your prior approval.</strong></p>
  </div>;
}

export function BusinessNotice({candidate = false}) {
  return <p className="privacy-note">{candidate
    ? 'CtrlUp uses your contact details and message to respond to your career enquiry.'
    : 'CtrlUp processes your contact details and the information you provide to respond to your enquiry and manage potential business collaboration.'} See our <PolicyLink/>.</p>;
}

export function TalentNotice() {
  return <p className="privacy-note">With your consent, CtrlUp stores your professional profile and any CV to contact you about relevant career opportunities for up to 12 months. You can choose a shorter period below. We will ask for your approval before sharing your profile with a prospective employer. To withdraw consent or request deletion, email contact@ctrl-up.ro. See our <PolicyLink section="#talent-network"/>.</p>;
}

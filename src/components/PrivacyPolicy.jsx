import React, {useEffect, useState} from 'react';
import terms from '../privacy-terms.json';
import {config} from '../config';

const preview = {
  controller: '[Confirm the registered legal name of the CtrlUp controller.]',
  address: '[Confirm registered postal address and any applicable DPO contact.]',
  hosting: '[Confirm hosting entity, storage countries, backups and authorised processors.]',
  transfers: '[Confirm destinations, applicable adequacy decisions or safeguards and how to obtain a copy.]',
  provider_retention: '[Confirm provider, mailbox, security-log and backup retention periods and deletion arrangements.]',
};

export function PrivacyPolicy() {
  const [settings, setSettings] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/privacy.php', {signal: controller.signal}).then(response => response.json())
      .then(setSettings).catch(() => { if (!controller.signal.aborted) setSettings({}); });
    return () => controller.abort();
  }, []);
  const policy = settings?.policy || (import.meta.env.DEV ? preview : null);
  const contact = <a href={'mailto:' + config.email}>{config.email}</a>;
  return <section className="section-shell narrow legal privacy-policy">
    <h1>Privacy Policy</h1>
    <h2 id="cookies">Cookie settings and analytics</h2><p>Your browser stores a versioned cookie preference. If you accept analytics, Google Analytics 4 uses first-party cookies to measure page visits and selected interactions. Advertising features are disabled. You can withdraw permission and clear accessible analytics cookies through Cookie Settings in the footer.</p>
    {!policy ? <p role="status">{settings ? <>For current privacy information or a data request, contact {contact}.</> : 'Loading policy…'}</p> : <>
      <p>Version {terms.version} · {policy.effective_date ? 'Effective ' + policy.effective_date : 'Review draft · Effective date pending approval'}</p>
      <h2>Who looks after your data?</h2>
      <p>{policy.controller} operates CtrlUp and determines how information submitted through this site is used. {policy.address} For privacy questions and requests, write to {contact}.</p>
      <h2>Business enquiries and contact</h2>
      <p>We use names, contact details, company and role information, hiring budgets, vacancy requirements, uploaded job descriptions and messages to answer enquiries, prepare proposals and manage potential collaborations. The basis is taking steps you request before a contract where you would be a party (Article 6(1)(b)), or our legitimate interest in responding to professional contacts (Article 6(1)(f)). General career enquiries are used to reply to you.</p>
      <p>Required fields identify the information needed to handle your request. Other fields are optional. New enquiry and local booking records are scheduled for deletion after {settings?.enquiryDays ?? 365} days. These forms do not enrol you in a marketing list.</p>
      <h2 id="candidate-registration">Opportunity assessments and employer approval</h2>
      <p>Jooble supplies vacancy listings. Opening an external ad takes you to the provider’s site and its privacy terms. Applying through CtrlUp creates an internal suitability assessment. We review your contact details, CV, experience, preferences and selected vacancy under our legitimate interest in responding to your assessment request. Acknowledging this policy records that you have read it.</p>
      <p>The form shows the assessment retention period. Separately, you can consent to keeping your profile for other opportunities for up to 12 months. A recruiter must first identify the employer, role and material to share and obtain your specific approval. Neither submission nor talent-pool consent authorises forwarding a CV.</p>
      <h2 id="talent-network">Talent Network</h2>
      <p>With your explicit consent (Article 6(1)(a)), we store the details you supply about your skills, experience, preferences and optional CV to contact you about relevant roles. Select 3, 6 or 12 months. Your record and uploaded document expire together. You may withdraw and request deletion sooner by emailing {contact}.</p>
      <h2 id="cv-analysis">AI-powered CV analysis</h2>
      <p>With your consent we send your PDF to Anthropic’s Claude API to assess its structure, impact, clarity and suitability for applicant tracking systems. PHP reads a temporary upload and removes it during processing. The results are returned to your browser. We do not use the score to automatically select or reject candidates. Avoid including sensitive information that is unnecessary for feedback.</p>
      <p>If you separately opt in to career contact and sharing is available, the original PDF is sent to our recruitment mailbox after analysis. The email excludes the score. The application keeps a 30-day analysis consent receipt, a separate receipt for a shared CV and pseudonymised usage counters. Deletion of a server receipt is separate from deletion of a mailbox attachment. Anthropic and email service retention are described below.</p>
      <h2 id="booking">Introductory calls</h2>
      <p>When direct scheduling is enabled, CTRL-UP stores your name, email, company, selected time and optional discussion topic to arrange or change the meeting. Google Calendar receives your email address and appointment time and creates a Google Meet conference; Hostinger Email may deliver booking notifications and management links. We rely on requested pre-contractual steps or our legitimate interest in managing business appointments.</p>
      <h2>Storage, recipients and international transfers</h2>
      <p>{policy.hosting}</p>
      <p>The application uses private server storage for candidate records and documents, restricts upload formats and sizes, and limits submission attempts. SMTP delivers authorised notifications to our internal recruitment mailbox. Hosting, email, scheduling and AI providers receive the data needed for their respective services. Google Fonts requests can transmit your IP address and browser connection information to Google when the site’s fonts load.</p>
      <p>{policy.provider_retention}</p><p>{policy.transfers}</p>
      <h2>Your rights and choices</h2>
      <p>Email {contact} to request access, correction, erasure, restriction or, where applicable, a portable copy of your information. You may object to processing based on legitimate interests and withdraw consent at any time. Withdrawal does not affect the lawfulness of processing before you withdrew. Include your submission reference if available. We may ask for proportionate information to verify your identity.</p>
      <p>You may lodge a complaint with Romania’s National Supervisory Authority for Personal Data Processing (ANSPDCP). <a href="https://www.dataprotection.ro/?page=Plangeri_pagina_principala">ANSPDCP complaint procedure</a>.</p>
    </>}
  </section>;
}

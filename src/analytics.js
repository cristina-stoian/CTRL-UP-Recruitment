const productionId = 'G-WD3LHP7SF7';
const events = new Set(['hiring_request_submitted','booking_completed','contact_submitted','candidate_registered','resource_downloaded','cv_analysis_completed','calculator_completed','job_outbound_clicked','linkedin_clicked']);
const publicPath = /^\/(?:index|companies|candidates|approach|about|resources|contact|privacy|hiring-request|request-proposal|partnership|talent-network|book-a-call)\.html$/;
const key = 'ctrlup.cookie-choice.v1';
export function preference() {
  try { return localStorage.getItem(key); } catch { return null; }
}
function measurementId() {
  if (location.origin === 'https://ctrl-up.ro') return productionId;
  const staging = import.meta.env.VITE_STAGING_GA4_ID;
  if (location.origin === 'https://staging.ctrl-up.ro' && /^G-[A-Z0-9]+$/.test(staging) && staging !== productionId) return staging;
}
function safePath(url) {
  if (url.pathname === '/' || url.pathname === '/index.html') return '/';
  return publicPath.test(url.pathname) ? url.pathname : '';
}
function eligible() {
  // Fragments on the scheduler can contain private management credentials.
  const allowedQuery = [...new URLSearchParams(location.search).keys()].every(key =>
    ['utm_source','utm_medium','utm_campaign','utm_content','utm_term','type'].includes(key));
  return safePath(location) && allowedQuery && (!location.hash || /^#[a-z][a-z-]{0,50}$/.test(location.hash));
}
const successfulOperations = new Set();
let frame, send, pending = [], viewed = false;
let choice = preference();
const denied = {ad_storage:'denied', ad_personalization:'denied', ad_user_data:'denied'};
function clearCookies() {
  for (const cookie of document.cookie.split(';')) {
    const name = cookie.trim().split('=')[0];
    if (!/^_ga(?:_|$)/.test(name)) continue;
    for (const domain of ['', '; Domain='+location.hostname,'; Domain=ctrl-up.ro']) document.cookie=name+'=; Max-Age=0; Path=/'+domain;
  }
}
function stop() {
  if (frame?.contentWindow) frame.contentWindow['ga-disable-'+measurementId()] = true;
  frame?.remove(); frame=null; send=null; pending=[];
}
export function syncAnalytics() {
  try {
    const id=measurementId();
    if (choice !== 'accept' || !id || !eligible()) { stop(); return; }
    if (frame) return;
    const element=document.createElement('iframe');
    element.hidden=true; element.tabIndex=-1; element.title='Optional analytics';
    element.referrerPolicy='no-referrer'; element.src='/metrics-frame.html';
    element.onload=()=>{
      if (frame!==element || choice!=='accept' || !eligible()) return;
      const w=element.contentWindow;
      w.dataLayer=[];
      w.gtag=function(){w.dataLayer.push(arguments);};
      const tag=w.gtag;
      tag('consent','default',{...denied,analytics_storage:'denied'});
      tag('consent','update',{...denied,analytics_storage:'granted'});
      tag('js',new Date());
      let referrer='';
      if(document.referrer){
        const ref=new URL(document.referrer);
        if(ref.origin===location.origin && !ref.search && !ref.hash && safePath(ref)) referrer=ref.origin+safePath(ref);
      }
      tag('config',id,{send_page_view:false,page_location:location.origin+safePath(location),page_referrer:referrer,page_title:document.title,allow_google_signals:false,allow_ad_personalization_signals:false,cookie_domain:location.hostname});
      send=name=>tag('event',name,{send_to:id});
      if(!viewed){send('page_view');viewed=true;}
      pending.forEach(send);pending=[];
      const script=w.document.createElement('script');
      script.async=true;script.referrerPolicy='no-referrer';
      script.src='https://www.googletagmanager.com/gtag/js?id='+id;
      w.document.head.append(script);
    };
    frame=element;document.body.append(element);
  } catch {stop();}
}
function apply(value) {
  choice=value;
  syncAnalytics();
  if(value!=='accept') clearCookies();
}
export function savePreference(value) {
  try {localStorage.setItem(key,value);} catch { /* Apply the choice for this page. */ }
  apply(value);
}
window.addEventListener('storage',e=>{if(e.key===key || e.key===null) apply(preference());});
window.addEventListener('hashchange',syncAnalytics);
export function track(name, localReceipt) {
  try {
    if(!events.has(name)||choice!=='accept'||!measurementId()||!eligible()) return;
    if(localReceipt) {
      const identity = name + ':' + localReceipt;
      if(successfulOperations.has(identity)) return;
      successfulOperations.add(identity);
    }
    syncAnalytics();
    if(send)send(name);else if(frame)pending.push(name);
  } catch { /* Measurement is optional. */ }
}

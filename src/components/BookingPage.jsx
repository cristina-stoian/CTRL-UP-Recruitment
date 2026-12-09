import React, {useEffect, useRef, useState} from 'react';
import {config} from '../config';
import {PolicyLink} from './PrivacyNotices';

const endpoint = '/api/booking.php';
const label = value => new Intl.DateTimeFormat('en-GB', {dateStyle:'full', timeStyle:'short', timeZone:'Europe/Bucharest'}).format(new Date(value));
function requestKey() { return Array.from(crypto.getRandomValues(new Uint8Array(32)), x => x.toString(16).padStart(2,'0')).join(''); }
function managementLink(result) { return '#manage=' + result.id + '.' + result.token; }
async function read(url, options) {
  const response = await fetch(url, {cache:'no-store', ...options});
  const data = await response.json();
  if (!response.ok) {const error=new Error(data.error || 'Scheduling is temporarily unavailable.');error.status=response.status;throw error;}
  return data;
}
function post(body) {return read(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});}
export function BookingPage() {
  const [settings,setSettings]=useState(null), [unavailable,setUnavailable]=useState(false);
  const [day,setDay]=useState(''), [slots,setSlots]=useState([]), [start,setStart]=useState('');
  const [loading,setLoading]=useState(false), [busy,setBusy]=useState(false), [message,setMessage]=useState('');
  const [result,setResult]=useState(null), [manage,setManage]=useState(null), [moving,setMoving]=useState(false);
  const [retrying,setRetrying]=useState(false), [revision,setRevision]=useState(0);
  const pending=useRef(null), inFlight=useRef(false), pendingMove=useRef(null);
  useEffect(()=>{
    const controller=new AbortController();
    read(endpoint,{signal:controller.signal}).then(d=>{setSettings(d);setDay(d.days[0]||'');}).catch(()=>{if(!controller.signal.aborted)setUnavailable(true);});
    const match=location.hash.match(/^#manage=([a-f0-9]{64})\.([a-f0-9]{64})$/);
    if(match){const m={id:match[1],token:match[2]};setManage(m);post({action:'status',...m}).then(setResult).catch(e=>setMessage(e.message));}
    return ()=>controller.abort();
  },[]);
  useEffect(()=>{
    if(!day)return;
    const controller=new AbortController();setLoading(true);setSlots([]);setStart('');
    read(endpoint+'?day='+encodeURIComponent(day),{signal:controller.signal}).then(d=>setSlots(d.slots)).catch(()=>{if(!controller.signal.aborted)setMessage('Availability could not be loaded. Please retry.');}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});
    return ()=>controller.abort();
  },[day,revision]);
  async function run(body){
    if(inFlight.current)return;inFlight.current=true;setBusy(true);setMessage('');
    try {
      const r=await post(body);setResult(r);setMoving(false);setRetrying(false);pending.current=null;pendingMove.current=null;
      if(r.token){setManage({id:r.id,token:r.token});history.replaceState(null,'',managementLink(r));}
    } catch(e){
      setMessage(e instanceof SyntaxError?'Scheduling is temporarily unavailable. Retry with the same details.':e.message);
      if([400,403,404,409,413,422].includes(e.status)){setRetrying(false);pending.current=null;pendingMove.current=null;if(e.status===409)setRevision(n=>n+1);}
      else if(['create','reschedule'].includes(body.action))setRetrying(true);
    }
    finally{inFlight.current=false;setBusy(false);}
  }
  function submit(e){e.preventDefault();if(!start&&!pending.current&&!pendingMove.current)return;
    if(manage){pendingMove.current??={action:'reschedule',...manage,start};run(pendingMove.current);return;}
    if(!pending.current)pending.current={action:'create',...Object.fromEntries(new FormData(e.currentTarget)),start,requestKey:requestKey()};
    run(pending.current);
  }
  const choose=(!result&&!manage)||moving;
  return <section className="section-shell recruitment-page booking-page">
    <p className="eyebrow">Get in touch</p><h1>Book an introductory call.</h1>
    <p className="privacy-note">Choose a 30-minute meeting in Bucharest time. CTRL-UP uses your details to arrange the meeting. Google Calendar and Google Meet provide scheduling and conferencing. See our <PolicyLink section="#booking"/>.</p>
    <p className="fine-print">Staging test only. Use approved test details, not real client data.</p>
    {unavailable?<p role="status">Online scheduling is currently unavailable. Email <a href={'mailto:'+config.email}>{config.email}</a> to arrange a call.</p>:!settings?<p role="status">Loading calendar…</p>:<div className="glass-card booking-panel">
      {result&&<div className="booking-status"><h2>{result.state==='cancelled'?'Booking cancelled':result.state==='confirmed'?'Your appointment':'Booking change pending'}</h2><p>{label(result.start)} (Europe/Bucharest)</p>
        {result.state==='confirmed'&&(result.meet?<p><a href={result.meet} target="_blank" rel="noopener noreferrer">Join Google Meet</a></p>:<p>The calendar event is confirmed. The Google Meet link is being prepared.</p>)}
        {result.state!=='cancelled'&&manage&&!moving&&<div className="actions"><button className="btn btn-ghost" disabled={busy} onClick={()=>run({action:'status',...manage})}>Refresh status</button>{result.state==='moving'&&result.target&&<button className="btn btn-primary" disabled={busy} onClick={()=>run({action:'reschedule',...manage,start:result.target})}>Retry pending reschedule</button>}{result.state==='confirmed'&&<button className="btn btn-secondary" disabled={busy} onClick={()=>{setMoving(true);setMessage('');}}>Reschedule</button>}{['confirmed','cancelling'].includes(result.state)&&<button className="btn btn-ghost" disabled={busy} onClick={()=>{if(window.confirm('Cancel this appointment?'))run({action:'cancel',...manage});}}>Cancel booking</button>}</div>}
        {result.state!=='cancelled'&&<p className="fine-print">Save this private page link to manage your meeting. Do not share it.</p>}
      </div>}
      {manage&&!result&&<button className="btn btn-ghost" disabled={busy} onClick={()=>run({action:'status',...manage})}>Retry loading booking</button>}
      {choose&&<form onSubmit={submit}>
        <label className="field booking-date">Date <select value={day} disabled={busy||retrying} onChange={e=>{setDay(e.target.value);setMessage('');}}>{settings.days.map(d=><option key={d} value={d}>{d}</option>)}</select></label>
        {loading?<p role="status">Checking Google Calendar…</p>:slots.length?<div className="booking-slots" aria-label="Available times">{slots.map(s=><button type="button" key={s.start} aria-pressed={start===s.start} disabled={busy||retrying} onClick={()=>setStart(s.start)}>{s.label}</button>)}</div>:<p>No times are available for this date.</p>}
        {!retrying&&<button type="button" className="btn btn-ghost" disabled={busy||loading} onClick={()=>setRevision(n=>n+1)}>Refresh availability</button>}
        {!manage&&<><div className="recruit-fields"><label className="field">Name *<input name="name" required maxLength={120} readOnly={retrying} autoComplete="name"/></label><label className="field">Email *<input name="email" type="email" required maxLength={254} readOnly={retrying} autoComplete="email"/></label><label className="field">Company *<input name="company" required maxLength={160} readOnly={retrying} autoComplete="organization"/></label><label className="field recruit-textarea">Discussion topic (optional)<textarea name="topic" maxLength={500} readOnly={retrying} rows="3"/></label></div><input className="enquiry-trap" name="fax" tabIndex="-1" aria-hidden="true" autoComplete="off"/></>}
        <div className="actions"><button className="btn btn-primary" disabled={busy||loading||(!start&&!retrying)}>{busy?'Please wait…':retrying?'Retry same request':manage?'Confirm new time':'Book a call'}</button>{moving&&!retrying&&<button type="button" className="btn btn-ghost" disabled={busy} onClick={()=>setMoving(false)}>Back</button>}</div>
      </form>}
      <p role="status" className="booking-status">{message}</p>{retrying&&<p className="fine-print">Keep this tab open and retry the same request to avoid duplicate bookings. Contact CTRL-UP if the request remains pending.</p>}
    </div>}
  </section>;
}

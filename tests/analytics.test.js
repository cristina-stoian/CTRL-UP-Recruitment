import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import test from 'node:test';

const source = readFileSync(new URL('../src/analytics.js',import.meta.url),'utf8')
  .replaceAll('export function','function').replace('import.meta.env.VITE_STAGING_GA4_ID','stagingId');

function browser(url, stagingId) {
  const scripts=[], frames=[], choices=new Map();
  const context={location:new URL(url), URL, URLSearchParams, stagingId,
    localStorage:{getItem:key=>choices.get(key),setItem:(key,value)=>choices.set(key,value)},
    window:{addEventListener(){}},
    document:{title:'Contact | CTRL-UP',cookie:'',referrer:'https://ctrl-up.ro/?private=hidden',
      createElement:()=>({remove(){},contentWindow:{document:{createElement:()=>({}),head:{append:script=>scripts.push(script.src)}}}}),
      body:{append:frame=>{frames.push(frame);frame.onload();}}}};
  vm.runInNewContext(source,context);
  return {context,scripts,frames};
}
test('consent, sanitisation, one page view, deduplicated confirmations, withdrawal',()=>{
  const {context:c,scripts,frames}=browser('https://ctrl-up.ro/contact.html?utm_source=privateInput');
  c.syncAnalytics();c.track('contact_submitted');c.savePreference('reject');assert.equal(scripts.length,0);
  c.savePreference('accept');c.syncAnalytics();assert.equal(scripts.length,1);
  c.track('contact_submitted','secretReceipt');c.track('contact_submitted','secretReceipt');c.track('unknown');
  const log=Array.from(frames[0].contentWindow.dataLayer,args=>Array.from(args));
  assert.deepEqual(log.filter(x=>x[0]==='event').map(x=>x[1]),['page_view','contact_submitted']);
  assert.doesNotMatch(JSON.stringify(log),/privateInput|secretReceipt|private=hidden/);
  const count=log.length;c.savePreference('reject');c.track('linkedin_clicked');
  assert.equal(frames[0].contentWindow.dataLayer.length,count);assert.equal(scripts.length,1);
});
test('host isolation and private routes',()=>{
  for(const [url,id] of [['http://localhost:5173/'],['https://staging.ctrl-up.ro/'],['https://staging.ctrl-up.ro/','G-WD3LHP7SF7'],['https://ctrl-up.ro/book-a-call.html#manage=secret'],['https://ctrl-up.ro/?token=x'],['https://ctrl-up.ro/private']]){
    const b=browser(url,id);b.context.savePreference('accept');assert.equal(b.scripts.length,0);
  }
  const b=browser('https://staging.ctrl-up.ro/','G-TEST123');b.context.savePreference('accept');assert.match(b.scripts[0],/G-TEST123$/);
});

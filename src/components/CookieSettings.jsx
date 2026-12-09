import React,{useEffect,useRef,useState} from 'react';
import {preference,savePreference,syncAnalytics} from '../analytics';
import './cookie-settings.css';

export function CookieSettings(){
  const [open,setOpen]=useState(()=>!['accept','reject'].includes(preference()));
  const [manage,setManage]=useState(false);
  const [checked,setChecked]=useState(()=>preference()==='accept');
  const dialog=useRef(null);
  useEffect(()=>{syncAnalytics();},[]);
  useEffect(()=>{if(open)dialog.current.showModal();else dialog.current.close();},[open]);
  function save(value){savePreference(value);setOpen(false);}
  return <><button className="cookie-link" onClick={()=>{setChecked(preference()==='accept');setManage(true);setOpen(true);}}>Cookie Settings</button>
    <dialog ref={dialog} className="cookie-dialog" aria-labelledby="cookie-title" onCancel={()=>setOpen(false)}>
      <h2 id="cookie-title">{manage?'Cookie settings':'Your cookie choices'}</h2>
      <p>Essential storage remembers your choice. With your permission, Google Analytics helps us understand which pages and tools people use.</p>
      {manage&&<label><input type="checkbox" checked={checked} onChange={e=>setChecked(e.target.checked)}/> Allow optional analytics</label>}
      <div><button onClick={()=>save('accept')}>Accept all</button><button onClick={()=>save('reject')}>Reject optional</button>
      {manage?<button onClick={()=>save(checked?'accept':'reject')}>Save preferences</button>:<button onClick={()=>setManage(true)}>Manage preferences</button>}</div>
    </dialog></>;
}

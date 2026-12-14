import React, { useEffect, useRef, useState } from 'react';
import { Companion, Ic, Paper } from './art';
import { useApp } from './data';
import { IconBtn, Phone } from './ui';
import type { ImageCandidate, MedicineCandidate, LookupResult } from './lookupTypes';

const SAMPLE = 'Tab Dolo 650 mg\nTab Amlong 5 mg';
const button = 'rounded-2xl min-h-[48px] px-4 py-3 font-semibold active:scale-95 transition disabled:opacity-50';
function CandidateImage({ image }: { image: ImageCandidate }) {
  const [failed, setFailed] = useState(false);
  return <div className="rounded-2xl border border-[#194C3D]/15 overflow-hidden bg-white">
    <div className="h-28 bg-[#F7F5EE] grid place-items-center overflow-hidden">
      {failed ? <span className="text-xs text-center p-2">Image unavailable</span> : <img className="w-full h-full object-contain" src={image.image_url} alt={image.title} loading="lazy" referrerPolicy="no-referrer" onError={()=>setFailed(true)}/>}
    </div>
    <div className="p-2 text-xs"><p className="line-clamp-2">{image.title}</p><a className="underline font-semibold" href={image.source_url} target="_blank" rel="noreferrer">Image source</a></div>
  </div>;
}
function ReviewCard({ m }: { m: MedicineCandidate }) {
  return <article className="bg-white rounded-[28px] p-4 shadow-sm anim-up space-y-3">
    <div className="flex items-center gap-2"><span className="w-10 h-10 rounded-full bg-[#F5CF79] grid place-items-center shrink-0"><Ic n="cabinet" s={23}/></span><div className="min-w-0"><h2 className="font-semibold break-words">{m.medicine_name || 'Unreadable medicine'}</h2><p className="text-sm text-[#194C3D]/70">{[m.strength,m.form].filter(Boolean).join(' · ') || 'Strength/form not confirmed'}</p></div></div>
    <p className="text-xs rounded-xl bg-[#F9E5B4] p-2 font-semibold">Unverified candidate — pharmacist must match the actual dispensed packet.</p>
    {m.images.length ? <div className="grid grid-cols-2 gap-2">{m.images.map((image,i)=><CandidateImage key={`${image.image_url}-${i}`} image={image}/>)}</div> : <div className="rounded-2xl bg-[#F7F5EE] h-24 grid place-items-center text-center px-2 text-sm"><Ic n="image" s={30}/>No packet photo available</div>}
    {m.search_url && <a className="block text-sm underline font-semibold" href={m.search_url} target="_blank" rel="noreferrer">Find packet images manually ↗</a>}
    {m.sources.length>0 && <details className="text-xs"><summary className="font-semibold cursor-pointer">Online medicine references ({m.sources.length})</summary><p className="mt-2 whitespace-pre-wrap break-words">{m.online_summary}</p><ul className="mt-2 space-y-2">{m.sources.map((s,i)=><li key={i}><a className="underline break-words" href={s.url} target="_blank" rel="noreferrer">{s.title}</a></li>)}</ul></details>}
    {m.search_suggestions && <iframe title="Google search suggestions" sandbox="allow-popups allow-popups-to-escape-sandbox" referrerPolicy="no-referrer" className="w-full h-28 rounded-xl border-0" srcDoc={m.search_suggestions}/>}
    {m.warnings?.map((w,i)=><p key={i} className="text-xs text-[#194C3D]/70 break-words">{w}</p>)}
    {!m.search_url && <p className="text-xs">{m.online_summary}</p>}
    <details className="text-xs"><summary className="cursor-pointer font-semibold">Extracted prescription fields (unverified)</summary><dl className="mt-2 space-y-1">{Object.entries({Dosage:m.dosage,Frequency:m.frequency,Food:m.food_instruction,Duration:m.duration}).map(([k,v])=><div key={k} className="flex justify-between gap-2"><dt>{k}</dt><dd className="text-right">{v||'Not stated'}</dd></div>)}</dl></details>
  </article>;
}
export function MedicineLookup(){
  const {go,lookupResult,setLookupResult}=useApp();
  const [text,setText]=useState('');
  const [busy,setBusy]=useState(false);
  const [reading,setReading]=useState(false);
  const [error,setError]=useState('');
  const [stage,setStage]=useState(0);
  const [photo,setPhoto]=useState<File|null>(null);
  const [preview,setPreview]=useState('');
  const [fictional,setFictional]=useState(false);
  const [draft,setDraft]=useState<{id:string;model:string;seconds:number|null}|null>(null);
  const [reviewed,setReviewed]=useState(false);
  const controller=useRef<AbortController|null>(null);
  const photoInput=useRef<HTMLInputElement|null>(null);

  useEffect(()=>()=>controller.current?.abort(),[]);
  useEffect(()=>{if(!busy)return;const t=setInterval(()=>setStage(x=>(x+1)%3),2400);return()=>clearInterval(t);},[busy]);
  useEffect(()=>{
    if(!photo){setPreview('');return;}
    const url=URL.createObjectURL(photo);
    setPreview(url);
    return ()=>URL.revokeObjectURL(url);
  },[photo]);

  function choosePhoto(file:File|null){
    setPhoto(file);setFictional(false);setDraft(null);setReviewed(false);
    setText('');setError('');setLookupResult(null);
  }

  async function readPhoto(){
    if(busy||!photo||!fictional)return;
    if(!['image/jpeg','image/png'].includes(photo.type)||photo.size>8*1024*1024){
      setError('Choose a JPG or PNG image under 8 MB.');return;
    }
    setBusy(true);setReading(true);setStage(0);setError('');
    setText('');setDraft(null);setReviewed(false);setLookupResult(null);
    const c=new AbortController();controller.current=c;
    try{
      const body=new FormData();
      body.append('file',photo);
      body.append('fictional_demo','true');
      const r=await fetch('/gemini-ocr',{method:'POST',body,signal:c.signal});
      const j=await r.json().catch(()=>null);
      if(!r.ok)throw new Error(typeof j?.detail==='string'?j.detail:`OCR failed (${r.status}). Check Gemini Vision on port 8001.`);
      if(typeof j?.raw_text!=='string'||!j.raw_text.trim()||j.raw_text.length>6000||
        typeof j.prescription_id!=='string'||typeof j.ocr_model!=='string'||
        j.raw_text.split('\n').filter((x:string)=>x.trim()).length>100){
        throw new Error('No usable OCR draft, or the draft exceeds the lookup size limit.');
      }
      if(c.signal.aborted)return;
      setText(j.raw_text);
      setDraft({id:j.prescription_id,model:j.ocr_model,seconds:typeof j.processing_seconds==='number'?j.processing_seconds:null});
    }catch(e){
      if(!c.signal.aborted)setError(e instanceof Error?e.message:'Unable to contact Gemini Vision. Start the OCR API.');
    }finally{
      if(!c.signal.aborted){setBusy(false);setReading(false);}
    }
  }

  async function submit(e:React.FormEvent){
    e.preventDefault();
    if(busy||!text.trim()||(photo&&(!draft||!reviewed||!fictional)))return;
    const blocks=text.split('\n').filter(x=>x.trim()).map((raw_text,i)=>({block_id:`B${String(i+1).padStart(3,'0')}`,raw_text,confidence:null}));
    if(text.length>6000||blocks.length>100){setError('Keep the transcript within 6000 characters and 100 lines.');return;}
    setBusy(true);setStage(0);setError('');setLookupResult(null);
    const c=new AbortController();controller.current=c;
    try{
      const payload={prescription_id:draft?.id||crypto.randomUUID(),ocr_model:draft?.model||'manual_demo_input',
        status:'completed',extracted_text:blocks};
      const r=await fetch('/api/medicines/lookup',{method:'POST',headers:{'Content-Type':'application/json'},signal:c.signal,body:JSON.stringify(payload)});
      const j=await r.json().catch(()=>null);
      if(!r.ok)throw new Error(j?.error||`Lookup failed (${r.status}). Check port 8787.`);
      if(!Array.isArray(j?.medicines)||j.status!=='pending_human_review')throw new Error('Invalid lookup response.');
      if(!c.signal.aborted)setLookupResult(j as LookupResult);
    }catch(e){if(!c.signal.aborted)setError(e instanceof Error?e.message:'Unable to contact the medicine API.');}
    finally{if(!c.signal.aborted)setBusy(false);}
  }

  function clearPhoto(){
    if(photoInput.current)photoInput.current.value='';
    choosePhoto(null);
  }
  return <Phone><div className="h-full overflow-y-auto px-4 pt-5 pb-8 space-y-4">
    <div className="flex items-center gap-3"><IconBtn n="left" tone="secondary" label="Back to cabinet" size={48} onClick={()=>go('cabinet')}/><div className="flex-1"><h1 className="font-semibold text-xl">Medicine lookup</h1><p className="text-xs">Caregiver / pharmacist prototype</p></div><Companion s={48} wave={false}/></div>
    <form onSubmit={submit} className="rounded-[28px] bg-white p-4 shadow-sm space-y-3">
      <p className="text-sm">Upload a fictional demo prescription or use de-identified sample text. All results require professional review.</p>
      <label htmlFor="rx-photo" className="block font-semibold text-sm">Prescription image (JPG or PNG)</label>
      <input ref={photoInput} id="rx-photo" type="file" accept="image/jpeg,image/png" disabled={busy} className="w-full text-sm"
        onChange={e=>choosePhoto(e.target.files?.[0]||null)}/>
      {photo&&<div className="space-y-2">
        {preview&&<img src={preview} alt="Selected prescription for transcription review" className="w-full max-h-64 object-contain rounded-xl bg-[#F7F5EE]"/>}
        <button type="button" disabled={busy} className="text-sm underline" onClick={clearPhoto}>Remove photo</button>
        <label className="flex items-start gap-2 text-xs">
          <input type="checkbox" className="mt-1" checked={fictional} disabled={busy} onChange={e=>{setFictional(e.target.checked);setReviewed(false);setLookupResult(null);}}/>
          <span>This is a fictional demo image with no real patient identifiers. I agree to send the full image to Google Gemini.</span>
        </label>
        <button type="button" className={`${button} bg-[#194C3D] text-white w-full text-sm`} disabled={busy||!fictional} onClick={readPhoto}>
          {reading?'Reading prescription…':'Read prescription with Gemini'}
        </button>
      </div>}
      {draft&&<p className="text-xs rounded-xl bg-[#F9E5B4] p-2">OCR draft ready{draft.seconds!==null?` (${draft.seconds.toFixed(2)} seconds)`:''}. Compare every line with the original. Do not guess unclear text.</p>}
      <label htmlFor="ocr-text" className="block font-semibold text-sm">Prescription / OCR text</label>
      <textarea id="ocr-text" className="w-full border-2 border-[#194C3D]/15 rounded-2xl p-3 text-sm min-h-[110px] focus:border-[#3FA568] outline-none" value={text}
        onChange={e=>{setText(e.target.value);setReviewed(false);setLookupResult(null);}}
        placeholder="Enter medicine names and strengths…" maxLength={6000} disabled={busy||Boolean(photo&&!draft)}/>
      {draft&&<label className="flex items-start gap-2 text-xs">
        <input type="checkbox" className="mt-1" checked={reviewed} disabled={busy||!fictional} onChange={e=>setReviewed(e.target.checked)}/>
        <span>I compared this transcription with the original and corrected readable errors. This is not pharmacist approval.</span>
      </label>}
      <div className="flex gap-2">
        <button type="button" className={`${button} bg-[#F7F5EE] text-sm flex-1`} disabled={busy} onClick={()=>{clearPhoto();setText(SAMPLE);}}>Use sample</button>
        <button type="submit" className={`${button} bg-[#194C3D] text-white text-sm flex-1`} disabled={busy||!text.trim()||Boolean(photo&&(!draft||!reviewed||!fictional))}>
          {busy&&!reading?'Searching…':'Find medicines'}
        </button>
      </div>
    </form>
    {busy && <div role="status" className="bg-[#B9DCC8] rounded-[28px] p-4 text-center anim-up"><div className="flex justify-center anim-float"><Paper s={100}/></div><p className="font-semibold mt-2">{reading?'Reading prescription with Gemini…':'Looking up medicine references…'}</p><div className="flex justify-center gap-2 mt-2">{[0,1,2].map(i=><span key={i} className={`w-3 h-3 rounded-full ${i===stage?'bg-[#194C3D] anim-pulse':'bg-white'}`}/>)}</div></div>}
    {error && <p role="alert" className="rounded-2xl bg-[#FBE9E9] text-[#8B2626] p-3 text-sm break-words">{error}</p>}
    {lookupResult && <section className="space-y-3" aria-live="polite"><div className="flex justify-between items-center"><h2 className="font-semibold">Medicine candidates ({lookupResult.medicines.length})</h2><button className="text-xs underline" onClick={()=>setLookupResult(null)}>Clear</button></div><p className="text-xs">Review only. These results never change the demo dose schedule.</p>{lookupResult.medicines.length?lookupResult.medicines.map(m=><ReviewCard key={m.medicine_id} m={m}/>):<p className="text-sm">No medicine recognised. Check the source text.</p>}</section>}
    <p className="text-xs text-[#194C3D]/70">Do not identify or take medicine from a web image alone.</p>
  </div></Phone>;
}

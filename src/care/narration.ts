import { type DB, type Drug, type Profile, read, scheduled, status } from './model';
import { periods, date } from './model';
import { describe, windowLabel } from './common';
import { translate } from './languages';
import { amount } from './prefill';
import { playNarration, playSchedule } from './audio';

// Compare all clinically relevant fields, ignoring packet image metadata.
const signature = (m: Drug) => JSON.stringify([m.id,m.pid,m.name,m.dose,m.quantity,m.form,m.food,m.slots,m.frequency,m.interval,m.startTime,m.instructions,m.days,m.start,m.active]);
function approved(db: DB, m: Drug) {
  return db.rx.some(rx => rx.status === 'Approved' && rx.pid === m.pid && rx.items.some(item => signature(item) === signature(m)));
}
function payload(m: Drug, slot: number, voice: number) {
  const language = ['en','hi','ta'][voice];
  const quantity = amount(m.quantity);
  // Free-form special instructions/interval regimens are not yet supported by the
  // constrained narration templates. Keep the original path rather than omit them.
  if (!language || m.instructions?.trim() || m.interval?.trim() || !Number.isFinite(quantity) || quantity <= 0) return;
  return {name:m.name,dose:m.dose,quantity,form:m.form,food:m.food,slot,language};
}
export function speakMedicine(db: DB, p: Profile, m: Drug, slot: number, fallback: () => void) {
  if (!db.prefs.enabled) return;
  const now = new Date();
  const state = status(db,p,m,slot,now);
  if (!approved(db,m)) { console.info('[CareCanvas] Browser voice: medicine not matched to approved prescription'); fallback(); return; }
  const language = ['en','hi','ta'][db.prefs.voice];
  const data = state === 'Due now' ? payload(m,slot,db.prefs.voice) : language ? {kind:'status', name:m.name, state:state.startsWith('Taken') ? 'Taken' : state, language} : undefined;
  if (!data) { console.info('[CareCanvas] Browser voice: complex or unsupported medication instructions'); fallback(); return; }
  const valid = () => {
    const latest = read(), patient = latest.patients.find(x => x.id === p.id), at = new Date();
    if (!latest.prefs.enabled || latest.prefs.voice !== db.prefs.voice || latest.prefs.speed !== db.prefs.speed || !patient) return false;
    const med = scheduled(latest,patient,at,slot).find(x => signature(x) === signature(m));
    return !!med && approved(latest,med) && status(latest,patient,med,slot,at) === state;
  };
  try { if (!valid()) { console.info('[CareCanvas] Narration skipped: medication state changed'); return; } } catch { return; }
  void playNarration(data,db.prefs.speed,valid,fallback);
}
// Generate only when requested. Approval must not spend the voice quota.
export async function prepareNarration(_items: Drug[], _voice: number) {}

export function localLine(m:Drug,state:string,voice:number,details:boolean) {
  const v=(s:string)=>translate(voice,s);
  const due=state==='Due now';
  const label=details && due ? [describe(m,v,true),m.interval].filter(Boolean).join('. ') : m.name;
  if (voice!==0) return label+'. '+v(state);
  if (state.startsWith('Taken')) return m.name+' is already recorded as taken.';
  if (state==='Upcoming') return 'Let’s check your schedule. It isn’t time for '+m.name+' yet.';
  if (state==='Missed') return 'Your schedule shows a missed dose of '+m.name+'.';
  if (state==='Grace period') return 'The scheduled time for '+m.name+' has passed.';
  return details ? 'Let’s check the details for this scheduled dose. '+label+'. '+v(state) : m.name+' is due now.';
}

export function speakSchedule(db: DB, p: Profile, selected?: number) {
  const {enabled,voice,speed} = db.prefs;
  const language = ['en','hi','ta'][voice];
  if (!enabled || !language) return;
  const overview = selected === undefined;
  const slots = selected === undefined ? [0,1,2,3] : [selected];
  const now = new Date();
  const v = (s: string) => translate(voice,s);
  function snapshot(store: DB, person: Profile, at: Date) {
    return JSON.stringify([date(at),person.times,slots.map(slot =>
      scheduled(store,person,at,slot).map(m =>
        [signature(m),approved(store,m),status(store,person,m,slot,at)]))]);
  }
  const initial = snapshot(db,p,now);
  const valid = () => {
    try {
      const latest = read(), person = latest.patients.find(x => x.id === p.id);
      return !!person && latest.prefs.enabled && latest.prefs.voice === voice &&
        latest.prefs.speed === speed && snapshot(latest,person,new Date()) === initial;
    } catch { return false; }
  };
  const parts: {payload?: object; local: string}[] = [];
  for (const slot of slots) {
    const meds = scheduled(db,p,now,slot);
    const header = v(periods[slot]) + '. ' + windowLabel(p,slot) + '. ';
    let entries: object[] = [], lines: string[] = [];
    function flush() {
      if (!entries.length && meds.length) return;
      parts.push({payload:{kind:'schedule',language,slot,times:p.times[slot],overview,entries},
        local:header + lines.join('. ')});
      entries = []; lines = [];
    }
    for (const m of meds) {
      const state = status(db,p,m,slot,now);
      const due = state === 'Due now';
      const line = localLine(m,state,voice,!overview);
      const entry = !approved(db,m) ? undefined : !due
        ? {kind:'status',name:m.name,state:state.startsWith('Taken')?'Taken':state}
        : overview ? {kind:'due',name:m.name} : payload(m,slot,voice);
      if (!entry) {
        flush();
        parts.push({local:header + line});
      } else {
        entries.push(entry); lines.push(line);
        if (entries.length === 3) flush();
      }
    }
    flush();
  }
  playSchedule(parts,language,speed,valid);
}

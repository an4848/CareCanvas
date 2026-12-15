import { prompts } from './voice-prompts.mjs';
const sources = new WeakMap();
let billingBlocked = false;
function reason(e) {
  if (/^(Adaption|ElevenLabs) HTTP [0-9]{3}$/.test(e?.message)) return e.message;
  if (['Narration disabled','Voice not configured','Invalid speech response','Narration busy','Invalid audio size','Unvalidated Adaption output'].includes(e?.message)) return e.message;
  return e?.name === 'TimeoutError' ? 'timeout' : 'connection failed';
}
import { adapt } from './adaption.mjs';
import { synthesize } from './elevenlabs.mjs';

const cache = new Map(), pending = new Map();
const languages = ['en', 'hi', 'ta'];
// Only a small, explicit schema is accepted. No patient identifiers or OCR images.
export function candidatesFor(input) {
  const { name, dose, quantity, form, food, slot, language, kind, state } = input || {};
  if (kind === 'prompt') {
    if (!languages.includes(language) || !prompts[language].includes(input.text)) throw Error('Unknown prompt');
    return {facts:{kind,language,text:input.text},candidates:[input.text,input.text]};
  }
  if (kind === 'schedule') {
    const {times, entries, overview} = input;
    if (!languages.includes(language) || !Number.isInteger(slot) || slot < 0 || slot > 3 ||
        !Array.isArray(times) || times.length !== 2 ||
        !times.every(t => typeof t === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t)) ||
        typeof overview !== 'boolean' || !Array.isArray(entries) || entries.length > 4)
      throw new Error('Unsupported schedule');
    const label = {en:['Breakfast','Lunch','Snack','Dinner'],hi:['नाश्ता','दोपहर का खाना','हल्का नाश्ता','रात का खाना'],ta:['காலை உணவு','மதிய உணவு','சிற்றுண்டி','இரவு உணவு']}[language][slot];
    const [start,end] = times;
    const header = {en:label+' is from '+start+' to '+end+'.',hi:label+' का समय '+start+' से '+end+' तक है।',ta:label+' நேரம் '+start+' முதல் '+end+' வரை.'}[language];
    const parts = entries.map(entry => {
      if (entry.kind === 'status') return candidatesFor({kind:'status',name:entry.name,state:entry.state,language});
      if (overview && entry.kind === 'due') {
        const {name} = candidatesFor({kind:'status',name:entry.name,state:'Upcoming',language}).facts;
        const line = {en:name+' is due now.',hi:name+' का समय हो गया है।',ta:name+' மருந்துக்கான நேரம் வந்துவிட்டது.'}[language];
        return {facts:{kind:'due',name},candidates:[line,line]};
      }
      if (overview || entry.kind !== undefined) throw new Error('Invalid entry');
      return candidatesFor({...entry,slot,language});
    });
    const candidates = [0,1].map(i => [header,...parts.map(part=>part.candidates[i])].join(' '));
    return {facts:{kind,language,slot,times,overview,entries:parts.map(part=>part.facts)},candidates};
  }
  if (kind === 'example') {
    if (!languages.includes(language)) throw Error('Invalid language');
    const name={en:'Demo Medicine',hi:'नमूना दवा',ta:'மாதிரி மருந்து'}[language];
    const example=candidatesFor({kind:'status',name,state:'Upcoming',language});
    const intro={en:'This is a practice reminder. ',hi:'यह एक उदाहरण है। ',ta:'இது ஒரு பயிற்சி நினைவூட்டல். '}[language];
    return {facts:{...example.facts,kind},candidates:example.candidates.map(t=>intro+t)};
  }
  if (kind === 'preview') {
    if (!languages.includes(language)) throw new Error('Unsupported narration data');
    const welcome = {
      en: ['Hello! This is your CareCanvas voice check. Let’s go through your day together.', 'Welcome to CareCanvas. Your voice check is playing. Let’s take things one step at a time.'],
      hi: ['केयर कैनवस में आपका स्वागत है।', 'नमस्ते, केयर कैनवस में आपका स्वागत है।'],
      ta: ['கேர் கேன்வாஸுக்கு வரவேற்கிறோம்.', 'வணக்கம், கேர் கேன்வாஸுக்கு வரவேற்கிறோம்.'],
    };
    return {facts:{kind,language}, candidates:welcome[language]};
  }
  if (kind === 'status') {
    if (!languages.includes(language) || typeof name !== 'string' || !name.trim() || name.length > 120 || /[\r\n<>]/.test(name) || !['Upcoming','Taken','Grace period','Missed'].includes(state)) throw new Error('Unsupported narration data');
    // Status-only narration: never give a dose or an instruction to take medicine.
    const messages = {
      en: {'Upcoming':'The scheduled time has not arrived yet.', 'Taken':'This dose has been recorded as taken.', 'Grace period':'The scheduled time has passed.', 'Missed':'The scheduled dose is marked as missed.'},
      hi: {'Upcoming':'दवा का निर्धारित समय अभी नहीं आया है।', 'Taken':'यह खुराक ली गई है, ऐसा दर्ज है।', 'Grace period':'दवा का निर्धारित समय बीत चुका है।', 'Missed':'यह खुराक छूटी हुई दर्ज है।'},
      ta: {'Upcoming':'மருந்துக்கான நேரம் இன்னும் வரவில்லை.', 'Taken':'இந்த வேளை மருந்து எடுத்ததாகப் பதிவு செய்யப்பட்டுள்ளது.', 'Grace period':'மருந்துக்கான நேரம் கடந்துவிட்டது.', 'Missed':'இந்த வேளை மருந்து தவறியதாகப் பதிவு செய்யப்பட்டுள்ளது.'},
    };
    if (language === 'en') {
      const n = name.trim();
      const options = {
        Taken: [n+' is already recorded as taken in your care record.', 'Let’s check your schedule. '+n+' is recorded as taken.'],
        Upcoming: ['Your next time for '+n+' is still coming up.', 'Let’s check your schedule. It isn’t time for '+n+' yet.'],
        Missed: ['Your schedule shows a missed dose of '+n+'.', 'Let’s check your record. The dose of '+n+' is marked as missed.'],
        'Grace period': ['The scheduled time for '+n+' has just passed.', 'Let’s check your schedule. The time set for '+n+' has passed.']
      };
      return {facts:{kind,name,language,state},candidates:options[state]};
    }
    const prefix = {en:'Medicine: ',hi:'दवा: ',ta:'மருந்து: '}[language];
    const label = prefix + name.trim() + '.';
    const message = messages[language][state];
    return {facts:{kind,name,language,state}, candidates:[label+' '+message,message+' '+label]};
  }
  if (typeof name !== 'string' || !name.trim() || name.length > 120 || /[\r\n<>]/.test(name) ||
      typeof dose !== 'string' || dose.length > 80 || /[\r\n<>]/.test(dose) ||
      typeof quantity !== 'number' || !Number.isFinite(quantity) || quantity <= 0 || quantity > 1000 ||
      !['tablet','capsule','liquid'].includes(form) || !['before','after','none'].includes(food) ||
      !Number.isInteger(slot) || slot < 0 || slot > 3 || !languages.includes(language)) throw new Error('Unsupported narration data');
  // Restrict to clear quantities; a liquid quantity is mL in the existing app.
  if ((form === 'capsule' && !Number.isInteger(quantity)) || (form === 'tablet' && !Number.isInteger(quantity * 4)) || (form === 'liquid' && Math.abs(quantity * 1000 - Math.round(quantity * 1000)) > 1e-7)) throw new Error('Unsupported quantity');
  const med = [name.trim(), dose.trim()].filter(Boolean).join(', ');
  const q = String(quantity);
  const meals = { en:['breakfast','lunch','your snack','dinner'], hi:['नाश्ते','दोपहर के खाने','हल्के नाश्ते','रात के खाने'], ta:['காலை உணவு','மதிய உணவு','சிற்றுண்டி','இரவு உணவு'] };
  const meal = meals[language][slot];
  let identify, take, timing, alternate;
  if (language === 'en') {
    const count = quantity === 0.5 && form === 'tablet' ? 'half a tablet' : `${q} ${form === 'liquid' ? 'millilitres' : form + (quantity === 1 ? '' : 's')}`;
    identify = `Let’s go one step at a time. First, check the packet. Look for ${med}.`;
    take = `Take ${count} of this medicine.`;
    timing = food === 'none' ? '' : `Take it ${food} ${meal}.`;
    alternate = `Let’s check the name on your packet together. It should say ${med}. ${timing ? timing + ' ' : ''}Your dose is ${count}.`;
  } else if (language === 'hi') {
    const count = quantity === 0.5 && form === 'tablet' ? 'आधी गोली' : `${q} ${ {tablet:quantity===1?'गोली':'गोलियाँ',capsule:'कैप्सूल',liquid:'मिलीलीटर'}[form]}`;
    identify = `यह दवा ${med} है।`;
    take = `इस दवा की ${count} लीजिए।`;
    timing = food === 'none' ? '' : `${meal} के ${food === 'before' ? 'पहले' : 'बाद'} यह दवा लीजिए।`;
    alternate = `दवा का नाम ${med} है। ${timing ? timing + " " : ""}${count} लीजिए।`;
  } else {
    const count = quantity === 0.5 && form === 'tablet' ? 'அரை மாத்திரை' : `${q} ${ {tablet:'மாத்திரை',capsule:'காப்ஸ்யூல்',liquid:'மில்லிலிட்டர்'}[form]}`;
    identify = `இந்த மருந்து ${med}.`;
    take = `இந்த மருந்தில் ${count} எடுத்துக்கொள்ளுங்கள்.`;
    timing = food === 'none' ? '' : `${meal} ${food === 'before' ? 'சாப்பிடுவதற்கு முன்' : 'சாப்பிட்ட பிறகு'} இந்த மருந்தை எடுத்துக்கொள்ளுங்கள்.`;
    alternate = `மருந்தின் பெயர் ${med}. ${timing ? timing + " " : ""}${count} எடுத்துக்கொள்ளுங்கள்.`;
  }
  const facts = { name, dose, quantity, form, food, slot, language };
  return { facts, candidates: [[identify,timing,take].filter(Boolean).join(' '), alternate.trim()] };
}
export async function narration(input, deps = { adapt, synthesize }) {
  const enabled = process.env.ELEVENLABS_ENABLED === 'true' && !!process.env.ELEVENLABS_API_KEY?.trim();
  const {facts,candidates} = candidatesFor(input);
  const voice = process.env[`ELEVENLABS_VOICE_${facts.language.toUpperCase()}`]?.trim();

  const key = JSON.stringify([facts,enabled,voice,process.env.ADAPTION_MODEL,process.env.ELEVENLABS_MODEL_ID]);
  if (cache.has(key)) { console.info('[Narration] Cached audio'); return cache.get(key); }
  if (pending.has(key)) return pending.get(key);
  if (pending.size >= 3) throw new Error('Narration busy');
  const job = (async () => {
    let text = candidates[0], source = 'fixed script';
    if (facts.kind !== 'prompt') {
      if (process.env.ADAPTION_ENABLED === 'true' && process.env.ADAPTION_API_KEY?.trim()) {
        try {
          text = await deps.adapt(facts,candidates);
          source = 'Adaption choice ' + (candidates.indexOf(text)+1);
        } catch (e) {
          source = 'template (' + reason(e) + ')';
        }
      } else source = 'template (Adaption off)';
    }
    if (!candidates.includes(text)) throw new Error('Unvalidated narration');
    let audio;
    try {
      if (!enabled) throw Error('Narration disabled');
      if (billingBlocked) throw Error('ElevenLabs HTTP 402');
      if (!voice) throw Error('Voice not configured');
      audio = await deps.synthesize(text,facts.language);
    } catch (e) {
      // Keep the validated script available even when the voice service fails.
      if (e?.message === 'ElevenLabs HTTP 402') billingBlocked=true;
      const err = new Error(e?.message || 'Speech failed');
      err.script = {text,language:facts.language,source};
      err.providerCode = e?.providerCode;
      throw err;
    }
    sources.set(audio,source);
    console.info('[Voice V4] ' + source + ' + ElevenLabs (' + (facts.kind || 'medicine') + ')');
    if (cache.size >= 24) cache.delete(cache.keys().next().value);
    if (!source.startsWith('template')) cache.set(key,audio);
    return audio;
  })();
  pending.set(key,job);
  try { return await job; } finally { pending.delete(key); }
}
export function narrationStatus() {
  return { version: 'voice-v4', enabled: process.env.ADAPTION_ENABLED === 'true' && process.env.ELEVENLABS_ENABLED === 'true', adaption_configured: !!process.env.ADAPTION_API_KEY?.trim(), elevenlabs_configured: !!process.env.ELEVENLABS_API_KEY?.trim(), voices: Object.fromEntries(languages.map(lang => [lang, !!process.env[`ELEVENLABS_VOICE_${lang.toUpperCase()}`]?.trim()])) };
}
export async function handleNarration(req,res,send) {
  if (req.method !== 'POST') return send(res,405,{error:'Method not allowed'});
  if (!req.headers['content-type']?.startsWith('application/json')) return send(res,415,{error:'Expected application/json'});
  try {
    let body = '';
    for await (const chunk of req) { body += chunk; if (body.length > 5000) return send(res,413,{error:'Request too large'}); }
    let input;
    try { input=JSON.parse(body); candidatesFor(input); } catch { return send(res,400,{error:'Unsupported narration input'}); }
    const audio = await narration(input);
    res.writeHead(200,{'X-CareCanvas-Voice':sources.get(audio) || 'unknown','Content-Type':'audio/mpeg','Content-Length':audio.length,'Cache-Control':'no-store'});
    res.end(audio);
  } catch (e) {
    // Do not log patient data, generated text or provider response bodies.
    const message = e instanceof Error ? e.message : '';
    const safe = /^(Adaption|ElevenLabs) HTTP \d{3}$/.test(message) || ['Unvalidated Adaption output','Unvalidated narration','Narration disabled','Voice not configured','Narration busy','Invalid speech response','Invalid audio size','fetch failed'].includes(message);
    console.warn('[Narration] '+(safe ? message : (e?.name === 'TimeoutError' || e?.name === 'AbortError' ? 'Provider timeout' : 'Provider or network failure')));
    if (!res.headersSent) {
      const error = reason(e) + (e?.providerCode ? ' · '+e.providerCode : '');
      res.setHeader('Cache-Control','no-store');
      if (e?.script) {
        console.warn('[Voice V4] '+error+' · device speech · '+e.script.source);
        return send(res,200,{mode:'device',error,...e.script});
      }
      send(res,503,{error});
    }
  }
}

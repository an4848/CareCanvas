// One playback owner. Cancel delayed requests and revoke object URLs on navigation.
function report(message: string) {
  console.info('[Voice V4]', message);
  window.dispatchEvent?.(new CustomEvent('voice-result',{detail:message}));
}
let context: AudioContext | undefined;
let source: AudioBufferSourceNode | undefined;
let generation = 0;
let controller: AbortController | undefined;
let current: HTMLAudioElement | undefined;
let objectUrl: string | undefined;
let timer: ReturnType<typeof setInterval> | undefined;
export function stopNarration() {
  generation++;
  if (source) { source.onended=null; source.stop(); source.disconnect(); source=undefined; }
  window.speechSynthesis?.cancel();
  controller?.abort(); controller = undefined;
  if (timer !== undefined) clearInterval(timer); timer = undefined;
  if (current) { current.pause(); current.removeAttribute('src'); current.load(); current = undefined; }
  if (objectUrl) { URL.revokeObjectURL(objectUrl); objectUrl = undefined; }
}
export async function playNarration(payload: object, speed: number, valid: () => boolean, fallback: () => void, next?: () => void) {
  stopNarration();
  window.speechSynthesis?.cancel();
  if (window.AudioContext) {
    try {
      context ??= new AudioContext();
      if (context.state === 'suspended') void context.resume().catch(()=>{});
    } catch { /* HTML audio remains available */ }
  }
  report('Requesting voice…');
  const token = generation;
  const abort = new AbortController(); controller = abort;
  const timeout = setTimeout(() => abort.abort(), 30000);
  const stillValid = () => { try { return token === generation && valid(); } catch { return false; } };
  timer = setInterval(() => { if (!stillValid()) stopNarration(); }, 500);
  try {
    const response = await fetch('/api/narration/speech', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload), signal:abort.signal });
    if (!response.ok) {
      const details = await response.json().catch(()=>({}));
      throw new Error(details.error || 'Voice server HTTP '+response.status);
    }
    if (response.headers.get('content-type')?.startsWith('application/json')) {
      const data = await response.json();
      if (!stillValid()) return;
      if (data.mode !== 'device' || typeof data.text !== 'string' || !data.text ||
          !('language' in payload) || data.language !== payload.language || !window.speechSynthesis)
        throw Error(data.error || 'Voice unavailable');
      const utterance = new SpeechSynthesisUtterance(data.text);
      utterance.lang = data.language+'-IN';
      utterance.rate = speed;
      utterance.onend = () => {
        if (token !== generation) return;
        const proceed = stillValid();
        stopNarration();
        if (proceed) next?.();
      };
      utterance.onerror = () => {
        if (!stillValid()) return;
        report('Device speech failed · '+data.error);
        stopNarration();
        window.dispatchEvent(new Event('patient-speech-error'));
      };
      report(data.error+' · Device voice · '+data.source);
      window.speechSynthesis.speak(utterance);
      return;
    }
    if (!response.headers.get('content-type')?.startsWith('audio/')) throw new Error('API proxy returned a page instead of audio');
    const via = response.headers.get('X-CareCanvas-Voice') || 'older server, restart backend';
    const blob = await response.blob();
    if (!stillValid()) { if (token === generation) stopNarration(); return; }
    objectUrl = URL.createObjectURL(blob);
    const audio = new Audio(objectUrl); current = audio;
    audio.playbackRate = Math.min(1.5,Math.max(0.5,speed));
    audio.onended = () => { if (token === generation) { const proceed = stillValid(); stopNarration(); if (proceed) next?.(); } };
    audio.onerror = () => { if (stillValid()) { report('Browser fallback · MP3 decode failed'); console.warn('[CareCanvas] Audio element failed; using browser voice'); stopNarration(); fallback(); } };
    try { await audio.play(); }
    catch (err) {
      if (!stillValid() || !context || context.state !== 'running') throw err;
      const buffer = await context.decodeAudioData(await blob.arrayBuffer());
      if (!stillValid()) return;
      audio.onerror=null;
      source=context.createBufferSource();
      source.buffer=buffer;
      source.playbackRate.value=audio.playbackRate;
      source.connect(context.destination);
      source.onended=()=>audio.onended?.(new Event("ended"));
      source.start();
    }
    if (stillValid()) report('Playing ElevenLabs · '+via);
    if (stillValid()) console.info('[CareCanvas] ElevenLabs audio playing', ('kind' in payload ? payload.kind : 'medicine'));
  } catch (error) {
    if (stillValid()) report('Browser fallback · '+(error instanceof Error ? error.message : 'Playback failed'));
    if (stillValid()) console.warn('[CareCanvas] Narration playback failed; using browser voice', error instanceof Error ? error.name + ': ' + error.message : 'Unknown error');
    if (stillValid()) { stopNarration(); fallback(); }
    else if (token === generation) stopNarration();
  } finally { clearTimeout(timeout); }
}

// Keep local-only entries out of provider requests. Advance only after playback ends.
export function playSchedule(parts: {payload?: object; local: string}[], language: string,
  speed: number, valid: () => boolean) {
  stopNarration();
  let index = 0;
  function advance() {
    const part = parts[index++];
    if (!part || !valid()) return;
    function local() {
      if (!valid()) return;
      if (!window.speechSynthesis) {
        window.dispatchEvent(new Event('patient-speech-error'));
        return;
      }
      const token = generation;
      const u = new SpeechSynthesisUtterance(part.local);
      u.lang = language + '-IN';
      u.rate = speed;
      u.onend = () => { if (token === generation) { stopNarration(); advance(); } };
      u.onerror = () => { if (token === generation) window.dispatchEvent(new Event('patient-speech-error')); };
      timer = setInterval(() => { if (token === generation && !valid()) stopNarration(); }, 500);
      window.speechSynthesis.speak(u);
    }
    if (part.payload) void playNarration(part.payload, speed, valid, local, advance);
    else {
      console.info('[CareCanvas] Browser voice: local-only schedule entry');
      stopNarration();
      local();
    }
  }
  advance();
}

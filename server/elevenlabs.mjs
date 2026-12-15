export async function synthesize(text, language, fetcher = fetch) {
  const voice = process.env[`ELEVENLABS_VOICE_${language.toUpperCase()}`]?.trim();
  if (!voice || !/^[a-zA-Z0-9_-]{1,100}$/.test(voice)) throw new Error('Voice not configured');
  const response = await fetcher(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
    signal: AbortSignal.timeout(15000),
    body: JSON.stringify({ text, model_id: process.env.ELEVENLABS_MODEL_ID || 'eleven_v3', language_code: language }),
  });
  if (!response.ok) {
    const detail = (await response.json().catch(()=>null))?.detail;
    const code = typeof detail?.status === 'string' && /^[a-z_0-9-]{1,55}$/i.test(detail.status) ? detail.status : '';
    const error = new Error('ElevenLabs HTTP '+response.status);
    error.providerCode = code;
    throw error;
  }
  if (!response.headers.get('content-type')?.startsWith('audio/')) throw new Error('Invalid speech response');
  const audio = Buffer.from(await response.arrayBuffer());
  if (!audio.length || audio.length > 2_000_000) throw new Error('Invalid audio size');
  return audio;
}

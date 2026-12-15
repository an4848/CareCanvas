import test from 'node:test';
import assert from 'node:assert/strict';
import { candidatesFor, narration, narrationStatus } from './narration.mjs';
import { adapt } from './adaption.mjs';
import { synthesize } from './elevenlabs.mjs';
const facts = {name:'Demo Medicine A',dose:'50 mg',quantity:0.5,form:'tablet',food:'after',slot:0,language:'en'};
const original = {...facts};
function configured() {
  Object.assign(process.env,{ADAPTION_ENABLED:'true',ELEVENLABS_ENABLED:'true',ADAPTION_API_KEY:'test-adaption',ELEVENLABS_API_KEY:'test-eleven',ELEVENLABS_VOICE_EN:'test_voice',ELEVENLABS_VOICE_HI:'test_voice_hi',ELEVENLABS_VOICE_TA:'test_voice_ta'});
}
test('preserves half tablet, medicine identity and meal in all three languages', () => {
  for (const [language,half,meal] of [['en','half a tablet','after breakfast'],['hi','आधी गोली','नाश्ते के बाद'],['ta','அரை மாத்திரை','காலை உணவு சாப்பிட்ட பிறகு']]) {
    const input={...facts,language};
    const {candidates} = candidatesFor(input);
    assert.equal(candidates.length,2);
    for (const text of candidates) { assert.ok(text.includes('Demo Medicine A')); assert.ok(text.includes('50 mg')); assert.ok(text.includes(half)); assert.ok(text.includes(meal)); }
  }
  assert.deepEqual(facts,original);
});
test('rejects unsupported quantities, invalid forms, meal slots and languages', () => {
  for (const patch of [{quantity:0},{quantity:NaN},{quantity:-1},{quantity:1/3},{form:'capsule'},{form:'unknown'},{food:'sometimes'},{slot:4},{language:'invalid'}]) assert.throws(()=>candidatesFor({...facts,...patch}));
});
test('before-food, liquid and capsule units retain values', () => {
  assert.ok(candidatesFor({...facts,food:'before',slot:3}).candidates.every(s=>s.includes('before dinner')));
  assert.ok(candidatesFor({...facts,form:'liquid',quantity:2.5}).candidates.every(s=>s.includes('2.5 millilitres')));
  assert.ok(candidatesFor({...facts,form:'capsule',quantity:2,food:'none'}).candidates.every(s=>s.includes('2 capsules')&&!s.includes('breakfast')));
});
test('Adaption and ElevenLabs are optional',async()=>{
  process.env.ELEVENLABS_ENABLED='false';
  assert.equal(narrationStatus().enabled,false);
  await assert.rejects(narration(facts),/disabled/);
});
test('Adaption API request uses only approved facts and exact output matching',async()=>{
  configured(); const {candidates}=candidatesFor(facts);
  const result=await adapt(facts,candidates,async(url,opts)=>{
    assert.equal(url,'https://api.prod.adaptionlabs.ai/api/v1/chat/completions');
    assert.equal(opts.headers.Authorization,'Bearer test-adaption');
    const body=JSON.parse(opts.body);
    assert.equal(body.store,false);
    assert.deepEqual(JSON.parse(body.messages[1].content).approvedMedication,facts);
    return Response.json({choices:[{message:{content:candidates[0]}}]});
  });
  assert.equal(result,candidates[0]);
  await assert.rejects(adapt(facts,candidates,async()=>Response.json({choices:[{message:{content:'Take two tablets.'}}]})),/Unvalidated/);
  await assert.rejects(adapt(facts,candidates,async()=>new Response('',{status:429})),/429/);
});
test('ElevenLabs uses language-specific voice and returns audio only',async()=>{
  configured(); const text=candidatesFor(facts).candidates[0];
  const bytes=await synthesize(text,'hi',async(url,opts)=>{
    assert.ok(url.includes('/test_voice_hi?'));
    assert.equal(opts.headers['xi-api-key'],'test-eleven');
    assert.equal(JSON.parse(opts.body).language_code,'hi');
    assert.equal(JSON.parse(opts.body).text,text);
    return new Response(new Uint8Array([1,2,3]),{headers:{'content-type':'audio/mpeg'}});
  });
  assert.deepEqual(bytes,Buffer.from([1,2,3]));
  await assert.rejects(synthesize(text,'en',async()=>new Response('{}',{headers:{'content-type':'application/json'}})),/Invalid speech/);
});
test('caches and coalesces identical requests but never reuses changed dose',async()=>{
  configured(); let calls=0, tts=0;
  const deps={adapt:async(f,c)=>{calls++;return c[0]},synthesize:async()=>{tts++;return Buffer.from('mock audio')}};
  const [a,b]=await Promise.all([narration(facts,deps),narration(facts,deps)]);
  assert.deepEqual(a,b); assert.equal(calls,1); assert.equal(tts,1);
  await narration(facts,deps); assert.equal(calls,1);
  await narration({...facts,quantity:1},deps); assert.equal(calls,2);
  await narration({...facts,language:'ta'},deps); assert.equal(calls,3);
});
test('invalid Adaption output or provider failure never reaches speech cache',async()=>{
  configured(); let tts=0;
  const input={...facts,name:'Demo Medicine B'};
  await assert.rejects(narration(input,{adapt:async()=> 'Take two tablets',synthesize:async()=>{tts++;}}),/Unvalidated/);
  assert.equal(tts,0);
  const ok={adapt:async(f,c)=>c[0],synthesize:async()=>{throw Error('429')}};
  await assert.rejects(narration(input,ok),/429/);
  assert.deepEqual(await narration(input,{adapt:ok.adapt,synthesize:async()=>Buffer.from('ok')}),Buffer.from('ok'));
});

test('settings preview works without prescription data', async()=>{
  configured(); let calls=0;
  const deps={adapt:async(f,c)=>{assert.equal(f.kind,'preview'); assert.deepEqual(Object.keys(f),['kind','language']); return c[0]},synthesize:async(text,language)=>{calls++;assert.equal(language,'en');assert.match(text,/voice check/);return Buffer.from('preview audio')}};
  assert.deepEqual(await narration({kind:'preview',language:'en'},deps),Buffer.from('preview audio'));
  assert.equal(calls,1);
  assert.throws(()=>candidatesFor({kind:'preview',language:'invalid'}));
});
test('approved medicine status messages never instruct another dose',()=>{
  for (const language of ['en','hi','ta']) for(const state of ['Taken','Upcoming','Grace period','Missed']) {
    const result=candidatesFor({kind:'status',language,state,name:'Demo Medicine',quantity:99});
    assert.equal(result.facts.quantity,undefined);
    assert.ok(result.candidates.every(t=>t.includes('Demo Medicine')&&!t.includes('99')));
  }
  assert.throws(()=>candidatesFor({kind:'status',language:'en',state:'Due now',name:'Demo Medicine'}));
});

test('schedule uses only validated entries and keeps overview status-only', async()=>{
  const schedule={kind:'schedule',language:'en',slot:0,times:['07:00','09:00'],overview:true,
    entries:[{kind:'due',name:'Demo',dose:'secret'},{kind:'status',name:'Other',state:'Taken'}]};
  const result=candidatesFor(schedule);
  assert.ok(result.candidates.every(t=>t.includes('Breakfast') && t.includes('due now') && t.includes('recorded as taken') && !t.includes('Take ')));
  assert.ok(!JSON.stringify(result).includes('secret'));
  for(const entries of [[facts],[schedule],[{kind:'status',state:'Due now',name:'Demo'}]]) {
    assert.throws(()=>candidatesFor({...schedule,entries}));
  }
  assert.throws(()=>candidatesFor({...schedule,times:['08:70','09:00']}));
  for(const language of ['en','hi','ta']) {
    const meal=candidatesFor({...schedule,language,overview:false,entries:[facts]});
    const mock=async()=>Response.json({choices:[{message:{content:'2'}}]});
    assert.equal(await adapt(meal.facts,meal.candidates,mock),meal.candidates[1]);
    assert.ok(meal.candidates.every(t=>t.includes('Demo Medicine A') && t.includes('50 mg')));
  }
});
test('Adaption errors still send only a validated template to ElevenLabs', async()=>{
  configured();
  const input={...facts,name:'Test fallback'};
  const result=await narration(input,{adapt:async()=>{throw Error('Adaption HTTP 503')},synthesize:async text=>{
    assert.equal(text,candidatesFor(input).candidates[0]);
    return Buffer.from('voice');
  }});
  assert.equal(result.toString(),'voice');
  assert.throws(()=>candidatesFor({kind:'prompt',language:'en',text:'Arbitrary user data'}));
});

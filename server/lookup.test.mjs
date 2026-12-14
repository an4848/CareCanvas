import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lookup, parseExtraction, validateOCR } from './lookup.mjs';
process.env.GEMINI_MODEL='gemini-3.5-flash-lite';
process.env.GEMINI_ENABLED='true';
process.env.SERPER_ENABLED='true';
const data={prescription_id:'RX-demo',ocr_model:'gemini-3.5-flash-lite',status:'completed',extracted_text:[{block_id:'B001',raw_text:'Tab Dolo 650 mg',confidence:null}]};
const json=(obj)=>new Response(JSON.stringify(obj),{status:200,headers:{'Content-Type':'application/json'}});
test('validates OCR input and discards unsupported guesses',()=>{
  assert.equal(validateOCR(data),'Tab Dolo 650 mg');
  assert.throws(()=>validateOCR({prescription_id:'a',extracted_text:[]}));
  const [m]=parseExtraction(JSON.stringify({medicines:[{medicine_name:'Dolo',strength:'650 mg',form:'Tab',dosage:'2 tablets',frequency:'twice daily'}]}),validateOCR(data));
  assert.equal(m.dosage,null);assert.equal(m.frequency,null);assert.equal(m.requires_verification,true);
});
test('mocked Gemini and image lookup: preserve sources, filter incorrect strength, never approve',async()=>{
  const original=globalThis.fetch;const oldG=process.env.GEMINI_API_KEY;const oldB=process.env.SERPER_API_KEY;process.env.GEMINI_API_KEY='test';process.env.SERPER_API_KEY='test';
  try{
    globalThis.fetch=async(url,opts)=>{
      if(String(url).includes('serper.dev'))return json({images:[{title:'Dolo 650 mg tablet',thumbnailUrl:'https://example.com/image.png',link:'https://www.1mg.com/drugs/dolo-650-tablet'},{title:'Dolo 500 mg tablet',thumbnailUrl:'https://example.com/wrong.png',link:'https://www.1mg.com/drugs/dolo-500-tablet'}]});
      const body=JSON.parse(opts.body);return body.tools?json({candidates:[{content:{parts:[{text:'Candidate listing only'}]},groundingMetadata:{groundingChunks:[{web:{uri:'https://example.com/catalog',title:'Catalog'}}]}}]}):json({candidates:[{content:{parts:[{text:JSON.stringify({medicines:[{medicine_name:'Dolo',strength:'650 mg',form:'Tab'}]})}]}}]});
    };
    const result=await lookup(data);assert.equal(result.status,'pending_human_review');assert.equal(result.extraction_mode,'gemini');assert.equal(result.medicines[0].images.length,1);assert.equal(result.medicines[0].images[0].status,'unverified_candidate');assert.equal(result.medicines[0].sources.length,1);assert.equal(result.medicines[0].dosage,null);
  }finally{globalThis.fetch=original;oldG===undefined?delete process.env.GEMINI_API_KEY:process.env.GEMINI_API_KEY=oldG;oldB===undefined?delete process.env.SERPER_API_KEY:process.env.SERPER_API_KEY=oldB;}
});
test('missing strength does not trigger web/image lookup',async()=>{
  const original=globalThis.fetch;const old=process.env.GEMINI_API_KEY;process.env.GEMINI_API_KEY='test';let calls=0;
  try{globalThis.fetch=async()=>{calls++;return json({candidates:[{content:{parts:[{text:'{"medicines":[{"medicine_name":"Dolo","strength":null}]}' }]}}]});};const result=await lookup({prescription_id:'demo',extracted_text:[{raw_text:'Dolo'}]});assert.equal(calls,1);assert.equal(result.medicines[0].lookup_status,'needs_clarification');}finally{globalThis.fetch=original;old===undefined?delete process.env.GEMINI_API_KEY:process.env.GEMINI_API_KEY=old;}
});

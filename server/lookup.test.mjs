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

test('new flow defers search, uses the corrected identity and caches only matched images', async t => {
  const {approvedImages}=await import('./lookup.mjs');
  const env={...process.env};
  const original=globalThis.fetch;
  t.after(()=>{globalThis.fetch=original;process.env=env});
  Object.assign(process.env,{GEMINI_ENABLED:'false',SERPER_API_KEY:'test',SERPER_ENABLED:'true'});
  let requests=0;
  globalThis.fetch=async (url,opts)=>{
    requests++;
    assert.match(JSON.parse(opts.body).q,/^Corrected 10 mg tablet /);
    return json({images:['Corrected 20 mg tablet','Other Corrected 10 mg tablet',
      'Corrected 10 mg capsule','Corrected 10 mg tablet'].map((title,i)=>({
        title,thumbnailUrl:'https://example.org/'+i+'.png',link:'https://www.1mg.com/drugs/test'
      }))});
  };
  const draft=await lookup({...data,defer_images:true});
  assert.deepEqual(draft.medicines[0].images,[]);
  const item={status:'Waiting',rxId:'sample',medicineId:'m1',name:'Corrected',strength:'10 mg',form:'tablet'};
  assert.deepEqual((await approvedImages(item)).images,[]);
  assert.equal(requests,0);
  const confirmed={...item,status:'Approved'};
  const result=await approvedImages(confirmed);
  assert.deepEqual(result.images.map(x=>x.image_url),['https://example.org/3.png']);
  const cached=await approvedImages({...confirmed,medicineId:'m2'});
  assert.equal(cached.medicineId,'m2');
  assert.equal(requests,1);
});

test('DDGS and Serper titles distinguish store branding from strengths, names and forms', async()=>{
 const {filterImages}=await import('./lookup.mjs');
 const item={title:'Buy Thyronorm 50mcg Tablet Online | Tata 1mg',url:'https://www.1mg.com/drugs/thyronorm-50mcg-tablet-668046',image:'https://example.org/box.png',thumbnail:'https://example.org/thumb.png'};
 const product={medicine_name:'Thyronorm',strength:'50 mcg',form:'tablet'};
 assert.equal(filterImages([item],product).length,2);
 assert.equal(filterImages([item],{...product,form:'capsule'}).length,0);
 assert.equal(filterImages([item],{...product,strength:'100 mcg'}).length,0);
 assert.equal(filterImages([{...item,title:'Thyronorm 50mcg Tablet + 1mg'}],product).length,0);
 const serper={title:'Buy Cabgolin 0.25 Tablet Online | 1mg',link:'https://www.1mg.com/drugs/cabgolin-0.25-tablet-48718',imageUrl:'https://example.org/box.png'};
 assert.equal(filterImages([serper],{medicine_name:'Cabgolin',strength:'0.25mg',form:'tablet'}).length,1);
 assert.equal(filterImages([serper],{medicine_name:'Cabugolin',strength:'0.25mg',form:'tablet'}).length,0);
 assert.equal(filterImages([{...serper,title:'Cabgolin 0.25mg Strip of 4 Tablets'}],{medicine_name:'Cabgolin',strength:'0.25 mg',form:'tablet'}).length,1);
});

test('name-only packet choices are review-only even for missing units and conflicting forms',async t=>{
  const {approvedImages}=await import('./lookup.mjs');
  const original=globalThis.fetch, env={...process.env};
  t.after(()=>{globalThis.fetch=original;process.env=env});
  Object.assign(process.env,{SERPER_API_KEY:'test',SERPER_ENABLED:'true'});
  const cases=[
    ['Augmentin','625mg','tablet','Augmentin 625 Duo Tablet'],
    ['Enzoflam','34','tablet','Enzoflam Tablet'],
    ['Pan D','40mg','tablet','Pan-D Capsule PR'],
    ['Hexigel gum paint','23','capsule','Hexigel Mouth Gel']
  ];
  for(const [name,strength,form,title] of cases){
    let calls=0;
    globalThis.fetch=async(url,init)=>{
      calls++;
      assert.ok(JSON.parse(init.body).q.startsWith(name+' '));
      return json({images:[{title,link:'https://www.1mg.com/drugs/example',thumbnailUrl:'https://example.org/thumb.png'}]});
    };
    const item={medicineId:'sample',rxId:'r',name,strength,form,reviewChoices:true};
    assert.deepEqual((await approvedImages({...item,status:'Waiting'})).images,[]);
    assert.equal(calls,0);
    const result=await approvedImages({...item,status:'Approved'});
    assert.deepEqual(result.images,[]);
    assert.equal(result.choices[0].title,title);
    assert.equal(calls,1);
  }
});

test('repeat matches beat first result, while duplicate listings do not add votes',async()=>{
 const {filterImages}=await import('./lookup.mjs');
 const row=(host,photo,strength='10')=>({title:'Example '+strength+' mg Tablet',link:'https://'+host+'/product/example',imageUrl:'https://example.org/'+photo+'.png',thumbnailUrl:'https://example.org/thumb-'+photo+'.png'});
 const first=row('1mg.com','first');
 const matches=filterImages([first,first,first,row('1mg.com','common'),row('pharmeasy.in','common'),row('netmeds.com','wrong','20')],{medicine_name:'Example',strength:'10 mg',form:'tablet'});
 assert.equal(matches[0].image_url,'https://example.org/common.png');
 assert.ok(!matches.some(x=>x.image_url.includes('wrong')));
});

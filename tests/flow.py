import os, threading
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
server = ThreadingHTTPServer(('127.0.0.1',8990),partial(SimpleHTTPRequestHandler,directory='dist'))
threading.Thread(target=server.serve_forever,daemon=True).start()
from playwright.sync_api import sync_playwright
from datetime import datetime
w=sync_playwright().start()
b=w.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
p=b.new_page(has_touch=True,is_mobile=True,viewport={'width':390,'height':844},timezone_id='Asia/Kolkata')
p.set_default_timeout(5500)
errors=[]
p.on('pageerror',lambda e:errors.append(str(e)))
p.on('console',lambda m:print(m.text[:140]) if m.type=='error' else None)
p.on('dialog',lambda x:x.accept())
p.clock.set_fixed_time(datetime.fromisoformat('2026-12-14T08:00:00+05:30'))
p.goto('http://127.0.0.1:8990/')
p.wait_for_timeout(3500)
def shot(n):
 p.wait_for_timeout(450);fit()
def clk(s):
 p.get_by_text(s,exact=True).first.click()
def btn(s):p.get_by_role('button',name=s,exact=True).first.click()
def home():p.locator('.brand').click()
def db():return p.evaluate('JSON.parse(localStorage.getItem("carecanvas-local-1"))')
def fit():
 assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
 if p.locator('.visual').count():
    assert p.evaluate("""()=>{const copy=document.querySelector('.visual').cloneNode(true);copy.querySelectorAll('.personName,.medicineName').forEach(x=>x.remove());return !copy.textContent.trim()}""")
    assert not p.locator('[title],svg text').count()
    assert p.evaluate('Array.from(document.querySelectorAll("button,a,.pick")).every(x=>!x.offsetWidth || (x.offsetWidth>=44 && x.offsetHeight>=44 && x.getBoundingClientRect().right<=innerWidth+1))')
p.emulate_media(reduced_motion="reduce")
images=[]
def packets(route):
    payload=route.request.post_data_json
    images.append(payload)
    route.fulfill(json={'medicineId':payload['medicineId'],'images':[] if payload['name']!='Corrected' else [
        {'status':'unverified_candidate','image_url':'https://example.org/test.png'}]})
p.route('**/api/medicines/images',packets)
p.route('https://example.org/test.png',lambda route:route.fulfill(path='public/favicon.png'))
shot('roles')
for width,height in [(320,568),(360,800),(390,844),(412,915),(844,390),(1280,900)]:
 p.set_viewport_size(dict(width=width,height=height))
 btn('Prescriptions');clk('Patient');fit()
 assert p.locator('.faces .faceCard').count()==len(db()['patients'])
 assert not p.get_by_role('button',name="Add patient").count()
 btn('Meera Rao');fit();assert p.locator('.rxFaces button').count()==3;btn('Leela Iyer');fit();btn('Upload Prescription');fit();home()
 clk('Patient');fit();btn('Meera Rao');fit();btn('Settings');fit();btn('Back');btn('Alerts');fit();btn('Back')
 for period in ['Lunch','Snack','Dinner','Breakfast']:
    btn(period);fit();btn('Back')
 btn('Breakfast');btn('Vitamin B12');shot('story');home()
p.set_viewport_size(dict(width=390,height=844))
clk('Caregiver');clk('Maya Rao');btn('Edit Maya Rao')
p.locator('input[type=file]').first.set_input_files('public/favicon.png')
btn('Save');p.locator('.carePortrait img').wait_for();home()
clk('Patient');btn('Edit Meera Rao');fit()
p.locator('input[type=file]').first.set_input_files('public/favicon.png')
btn('Save');p.locator('.faceCard img').wait_for();fit()
btn('Edit Arun Das');btn('Take a photo');btn('Capture');btn('Save')
p.wait_for_function("document.querySelectorAll('.faceCard img').length===2")
p.reload();clk('Patient');p.wait_for_function("document.querySelectorAll('.faceCard img').length===2")
btn('Meera Rao');shot('home');fit()
assert p.locator('.current').count()==1
p.locator('.helpFaces img').wait_for()
assert p.locator('.helpFaces a').first.get_attribute('href')=='tel:'+db()['carers'][0]['phone']
assert p.locator('.helpFaces a').count()==2
for x in ['Lunch','Snack','Dinner','Breakfast']:
 btn(x);fit();btn('Back')
btn('Breakfast');btn('Vitamin B12');shot('story');btn('Mark as taken Vitamin B12');shot('win')
p.wait_for_timeout(2550);btn('Undo Vitamin B12');fit();btn('Confirm');home()
clk('Caregiver');clk('Maya Rao');clk('Meera Rao');fit();shot('care')
clk('Schedule')
p.locator('input[type=time]').first.fill('07:15')
clk('Save')
assert db()['patients'][0]['times'][0][0]=='07:15'
clk('＋ Add medicine')
p.get_by_label('Medicine name').fill('Example')
p.get_by_label('Dose / strength').fill('10 mg')
clk('Dinner');clk('Save');assert db()['meds'][-1]['name']=='Example'
p.locator('.rail section').last.get_by_text('Edit').click()
p.get_by_label('Dose / strength').fill('15 mg');clk('Save')
assert db()['meds'][-1]['dose']=='15 mg'
p.locator('.rail section').last.get_by_text('Remove').click()
assert not db()['meds'][-1]['active']
home();clk('Pharmacist / Doctor');clk('Waiting for human approval');fit();shot('rx')
p.get_by_label('Reviewer name').fill('Sample')
p.get_by_label('Medicine name').fill('Modified')
clk('Approve');assert db()['meds'][-1]['name']=='Modified'
print('PASS')
p.emulate_media(reduced_motion='reduce')
home();clk('Caregiver');clk('Maya Rao');clk('＋ Add patient')
def profile(name):
 p.get_by_label('Full name').fill(name)
 p.get_by_label('Age',exact=True).fill('40')
 p.get_by_label('Phone',exact=True).fill('0000000000')
profile('Example User');clk('Kiran Das');clk('Save')
assert len(db()['patients'][-1]['links'])==2
clk('Example User');clk('Edit');profile('New User');clk('Save')
clk('Edit');clk('Delete');assert len(db()['patients'])==3
home();clk('Caregiver');clk('＋ Add caregiver');profile('Extra Helper');clk('Meera Rao');clk('Arun Das');clk('Save')
btn('Edit Extra Helper');profile('Changed Helper');clk('Save');btn('Edit Changed Helper');clk('Delete')
assert len(db()['carers'])==2
p.clock.set_fixed_time(datetime.fromisoformat('2026-12-14T09:29:00+05:30'))
clk('Maya Rao');clk('Meera Rao');clk('Schedule');clk('Save');assert not db()['notices']
p.clock.set_fixed_time(datetime.fromisoformat('2026-12-14T09:30:00+05:30'))
clk('Schedule');clk('Save');assert len(db()['notices'])>0
print('profiles, alerts passed')
home();clk('Patient');btn('Meera Rao');btn('Prescriptions');btn('Upload Prescription')
p.locator('input[type=file]').last.set_input_files('ocr/demo.png')
btn('Save');p.locator('.visualRow').first.wait_for();fit()
assert db()['rx'][-1]['status']=='Uploaded' and not db()['rx'][-1]['items']
home();clk('Caregiver');clk('Maya Rao');clk('Prescriptions');clk('Uploaded')
p.locator('input[type=checkbox]').check()
p.route('**/gemini-ocr',lambda r:r.fulfill(status=503,json={'detail':'Unavailable'}),times=1)
clk('Upload');p.get_by_role('alert').wait_for()
p.route('**/gemini-ocr',lambda r:r.fulfill(json={'prescription_id':'example','ocr_model':'sample','raw_text':'Tab Sample 10 mg'}))
p.route('**/api/medicines/lookup',lambda r:r.fulfill(json={'status':'pending_human_review','medicines':[{'medicine_name':'Sample','strength':'10 mg','dosage':'1 tablet','form':'tablet','frequency':'daily','food_instruction':'after food','duration':'5 days'}]}))
clk('Retry');clk('I checked the transcript');clk('Submit for review')
p.get_by_text('Approve',exact=True).wait_for()
assert db()['rx'][-1]['status']=='Waiting for human approval'
home();clk('Caregiver');clk('Maya Rao');clk('Prescriptions');clk('Waiting for human approval')
clk('Dinner');clk('Save changes');clk('Changes made');clk('Reject')
p.locator('textarea').fill('Wrong name');clk('Confirm rejection')
assert db()['rx'][-1]['status']=='Rejected'
assert not any(m['name']=='Sample' for m in db()['meds'])
print('upload/reject passed')
assert not any(row['name']=='Sample' for row in images)
home();clk('Patient');btn('Meera Rao');btn('Prescriptions');btn('Upload Prescription')
p.locator('input[type=file]').last.set_input_files('ocr/demo.png')
btn('Save');p.locator('.visualRow').first.wait_for();fit()
assert db()['rx'][-1]['status']=='Uploaded' and not db()['rx'][-1]['items']
home();clk('Caregiver');clk('Maya Rao');clk('Prescriptions');clk('Uploaded')
p.locator('input[type=checkbox]').check()
p.route('**/gemini-ocr',lambda r:r.fulfill(json={'prescription_id':'half','ocr_model':'test','raw_text':'Tab Sample 10 mg; ½ tablet; twice daily; breakfast and dinner; every 12 hours; start 2026-12-14 07:30; after food; for 5 days'}))
p.route('**/api/medicines/lookup',lambda r:r.fulfill(json={'status':'pending_human_review','medicines':[{'medicine_name':'Sample','strength':'10 mg','form':'Tab','dosage':'½ tablet','frequency':'twice daily','timing':'breakfast and dinner','food_instruction':'after food','duration':'5 days'}]}))
clk('Upload');clk('I checked the transcript');clk('Submit for review')
p.get_by_text('Approve',exact=True).wait_for()
home();clk('Pharmacist / Doctor');clk('Waiting for human approval')
for k,v in [('Quantity','0.5'),('Start time','07:30'),('Interval','every 12 hours')]:
    assert p.get_by_label(k,exact=True).input_value()==v,k
assert p.get_by_label('Frequency',exact=True).count()==0
assert p.get_by_label('Breakfast').is_checked() and p.get_by_label('Dinner').is_checked()
p.get_by_label('Medicine name').fill('Corrected')
p.get_by_label('Quantity').fill('1/2')
p.get_by_label('Reviewer name').fill('Test')
assert not any(row['name'] in ('Sample','Corrected') for row in images)
clk('Approve');p.get_by_text('Reference only').wait_for()
home();clk('Patient');btn('Meera Rao');btn('Breakfast');btn('Corrected')
p.wait_for_function("document.querySelector('.packetStage img')?.naturalWidth>0")
fit()
assert p.locator('.quantity[aria-label="½ tablet"]').count()
assert len([row for row in images if row['name']=='Corrected'])==1
print('fractional dose and approved image passed')
home();btn('Settings');clk('Dark');p.locator('select').last.select_option('1');p.locator('select').first.select_option('2');fit();p.reload();p.wait_for_timeout(3400)
assert db()['prefs']['lang']==2 and db()['prefs']['voice']==1
fit();p.set_viewport_size({'width':320,'height':640});fit();p.locator('.role').first.click();fit();btn('Meera Rao');fit();shot('tamil')
p.set_viewport_size({'width':1300,'height':900});fit()
home();fit()
print('settings passed')

assert not errors, errors
b.close()
w.stop()
server.shutdown()

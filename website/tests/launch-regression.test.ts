import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {check,plotSchema,digits,checkedDate,type Plot} from '../lib/model';
import {identifyDocument,MAX_FILE} from '../lib/browser-ocr';
import {newOcrDocument,addOcrLines,finishOcrDocument,type OcrWord} from '../lib/ocr-fields';
import {filterBlocks,scopedNames} from '../lib/location-scope';
const read=(path:string)=>readFileSync(new URL('../'+path,import.meta.url));
const sample=(dag='11',share=.4,area=40):Plot=>({dag,plotArea:100,shares:[{share,recordedArea:area}]});
test('consistent arithmetic without stored comparison is not proof of ownership',()=>{
 assert.equal(check([sample()],null).status,'confirm');assert(check([sample()],null).reasons.some(r=>r.code==='noStored'));
 assert.equal(check([sample()], [sample()]).status,'consistent');
});
test('share overflow, recorded area mismatch and duplicate dag are flagged',()=>{
 assert.equal(check([{...sample(),shares:[{share:.6,recordedArea:60},{share:.5,recordedArea:50}]}]).status,'mismatch');
 assert(check([sample('11',.4,41)]).reasons.some(r=>r.code==='area'));
 assert(check([sample(),sample()]).reasons.some(r=>r.code==='duplicate'));
 assert(check([sample()], [sample('12')]).reasons.some(r=>r.code==='stored'));
});
test('5000 deterministic synthetic arithmetic cases',()=>{
 for(let i=1;i<=5000;i++){const plotArea=i*.37,share=((i%97)+1)/100;const p={dag:String(i),plotArea,shares:[{share,recordedArea:share*plotArea}]};assert.equal(check([p],null).status,'confirm');assert.equal(check([{...p,shares:[{share,recordedArea:share*plotArea+.025}]}]).status,'mismatch')}
});
test('validate Bengali numbers, malformed shares and bounded record input',()=>{
 assert.equal(digits('১২৩/৪৫'),'123/45');
 assert.equal(plotSchema.safeParse({dag:'১১',plotArea:100,shares:[{share:.25,recordedArea:25}]}).success,true);
 assert.equal(plotSchema.safeParse({dag:'11',plotArea:-1,shares:[]}).success,false);
 assert.equal(plotSchema.safeParse({dag:'<script>',plotArea:1,shares:[{share:1,recordedArea:1}]}).success,false);
 assert.equal(plotSchema.safeParse({dag:'11',plotArea:1,shares:Array.from({length:101},()=>({share:1,recordedArea:1}))}).success,false);
});
test('verify actual fixture file type, reject spoofed file type or oversized input',()=>{
 const png=read('public/examples/fictional-khatian-101.png'),pdf=read('public/examples/fictional-khatian-101.pdf'),bn=read('public/examples/fictional-khatian-bengali.png');
 assert.equal(identifyDocument(png,'image/png'),'image/png');assert.equal(identifyDocument(bn),'image/png');assert.equal(identifyDocument(pdf,'application/pdf'),'application/pdf');
 assert.throws(()=>identifyDocument(png,'application/pdf'),/type/);
 assert.throws(()=>identifyDocument(new Uint8Array(MAX_FILE+1)),/size/);
 assert.throws(()=>identifyDocument(new TextEncoder().encode('<script>alert(1)</script>')),/type/);
 const bomb=Uint8Array.from(png.slice(0,24));const dv=new DataView(bomb.buffer);dv.setUint32(16,20000);dv.setUint32(20,20000);assert.throws(()=>identifyDocument(bomb),/imageSize/);
});
function words(str:string,confidence=95):OcrWord[]{return str.split(' ').map((text,i)=>({text,x:10+i*55,y:20,w:45,h:15,confidence}))}
test('extract Bengali and English labels conservatively',()=>{
 const doc=newOcrDocument();addOcrLines(doc,['Khatian: 101','Dag: 11','Plot area: 100','Owner share: 0.6','Recorded area: 60','Owner share: 0.4','Recorded area: 40'].map(x=>words(x)));
 const p=finishOcrDocument(doc);assert.equal(p.khatian.value,'101');assert.equal(p.plots[0].shares.length,2);assert.equal(p.plots[0].shares[1].recordedArea.value,'40');
 const b=newOcrDocument();addOcrLines(b,['খতিয়ান: ১০১','দাগ: ১১','মোট জমি: ১০০','মালিকের অংশ: ১/২','রেকর্ডকৃত জমি: ৫০'].map(x=>words(x,70)));
 assert.equal(b.khatian.value,'101');assert.equal(b.plots[0].shares[0].share.value,'1/2');assert.equal(b.plots[0].shares[0].recordedArea.confidence,70);
 const u=newOcrDocument();addOcrLines(u,[words('101 11 100 50')]);assert.equal(finishOcrDocument(u).khatian.value,'');
});
test('district/block scope cannot leak across neighboring districts',()=>{
 const idx={districts:[{name:'Darjeeling',blocks:[{name:'Matigara',file:'m.json',count:1}]},{name:'Jalpaiguri',blocks:[{name:'Rajganj',file:'r.json',count:1}]}]};
 assert.deepEqual(filterBlocks(idx,[],'Darjeeling'),['Matigara']);
 assert.deepEqual(scopedNames({district:'Jalpaiguri',block:'Rajganj',entries:[{id:1,name:'Dabgram',code:'306882'}]},'Darjeeling','Matigara'),[]);
});

test('checked date follows West Bengal local calendar',()=>assert.equal(checkedDate(new Date('2026-12-28T20:30:00Z')),'2026-12-29'));

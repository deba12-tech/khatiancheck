/** Conservative label/value extraction from OCR word coordinates; never invent missing values. */
export type OcrField={value:string;confidence:number;crop?:string};
export type OcrPlot={dag:OcrField;plotArea:OcrField;shares:{share:OcrField;recordedArea:OcrField}[]};
export type OcrDocument={khatian:OcrField;plots:OcrPlot[]};
export type OcrWord={text:string;x:number;y:number;w:number;h:number;confidence:number};
export const emptyOcrField=():OcrField=>({value:'',confidence:0});
export const emptyOcrPlot=():OcrPlot=>({dag:emptyOcrField(),plotArea:emptyOcrField(),shares:[{share:emptyOcrField(),recordedArea:emptyOcrField()}]});
export const newOcrDocument=():OcrDocument=>({khatian:emptyOcrField(),plots:[]});
export const bnDigits=(s:string)=>s.replace(/[০-৯]/g,c=>String(c.charCodeAt(0)-0x09e6));
type Key='khatian'|'dag'|'plotArea'|'recordedArea'|'share';
const labels:Record<Key,string>={
 khatian:String.raw`(?:khatian(?:\s*(?:no\.?|number))?|খতিয়ান(?:\s*(?:নম্বর|নং))?|খতিয়ান(?:\s*(?:নম্বর|নং))?)`,
 dag:String.raw`(?:dag(?:\s*(?:no\.?|number))?|plot\s*(?:no\.?|number)|দাগ(?:\s*(?:নম্বর|নং))?)`,
 plotArea:String.raw`(?:total\s*(?:plot\s*)?area|plot\s*area|মোট\s*জমি|দাগের\s*(?:মোট\s*)?পরিমাণ)`,
 recordedArea:String.raw`(?:recorded\s*area|owner\s*area|রেকর্ডকৃত\s*জমি|অংশের\s*পরিমাণ)`,
 share:String.raw`(?:owner\s*share|share|মালিকের\s*অংশ|অংশ)`
};
const patterns=(Object.keys(labels) as Key[]).map(key=>[key,new RegExp(String.raw`(?:^|[^\p{L}\p{N}_])`+labels[key]+String.raw`\s*[:=\-]?\s*([0-9০-৯]+(?:[./][0-9০-৯]+)?%?)(?![0-9০-৯./%])`,'giu')] as const);
export function tsvLines(tsv:string):OcrWord[][]{
 const lines=new Map<string,OcrWord[]>();
 for(const row of tsv.split(/\r?\n/).slice(1)){
  const parts=row.split('\t');if(parts.length<12||parts[0]!=='5')continue;
  const text=parts.slice(11).join('\t').trim().normalize('NFC');if(!text)continue;
  const [x,y,w,h,confidence]=parts.slice(6,11).map(Number);
  if(![x,y,w,h,confidence].every(Number.isFinite)||w<=0||h<=0||confidence<0)continue;
  const slot=parts.slice(1,5).join(':');const words=lines.get(slot)||[];
  words.push({text,x,y,w,h,confidence});lines.set(slot,words);
 }
 return [...lines.values()];
}
export function addOcrLines(doc:OcrDocument,lines:OcrWord[][],crop:(words:OcrWord[])=>string|undefined=()=>undefined){
 let current=doc.plots.at(-1);
 let foundCount=0;
 for(const words of lines){
  const joined=words.map(w=>w.text).join(' ');
  let cursor=0;const offsets=words.map(w=>{const start=cursor;cursor+=w.text.length+1;return {w,start,end:start+w.text.length}});
  const matches=patterns.flatMap(([key,re])=>Array.from(joined.matchAll(re)).map(m=>({key,m,start:m.index??0}))).sort((a,b)=>a.start-b.start);
  for(const {key,m,start} of matches){
   const selected=offsets.filter(r=>r.start<start+m[0].length&&r.end>start).map(r=>r.w);
   if(!selected.length)continue;
   const value=bnDigits(m[1]);const confidence=Math.round(Math.max(0,Math.min(100,...selected.map(w=>w.confidence)))*10)/10;
   const field:OcrField={value,confidence};const image=crop(selected);if(image)field.crop=image;
   if(key==='khatian'){if(!doc.khatian.value){doc.khatian=field;foundCount++}continue;}
   if(key==='dag'||!current){if(doc.plots.length>=50){current=undefined;continue;}current=emptyOcrPlot();doc.plots.push(current);}
   if(key==='dag'||key==='plotArea'){current[key]=field;foundCount++;continue;}
   let share=current.shares.at(-1)!;
   if(share[key].value){if(current.shares.length>=100)continue;share={share:emptyOcrField(),recordedArea:emptyOcrField()};current.shares.push(share);}
   share[key]=field;foundCount++;
  }
 }
 return foundCount;
}
export function finishOcrDocument(doc:OcrDocument){if(!doc.plots.length)doc.plots.push(emptyOcrPlot());return doc;}

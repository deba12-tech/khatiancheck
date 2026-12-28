import {z} from 'zod';
import type {MapLayer} from './pilot';
export const westBengalDate=(date=new Date())=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date).filter(p=>['year','month','day'].includes(p.type)).reduce((acc,p)=>({...acc,[p.type]:p.value}),{} as Record<string,string>);
export const checkedDate=(date=new Date())=>{const p=westBengalDate(date);return p.year+'-'+p.month+'-'+p.day};
export const digits=(s:string)=>s.replace(/[০-৯]/g,c=>String(c.charCodeAt(0)-0x09e6)).trim();
const id=z.string().transform(digits).pipe(z.string().regex(/^\d{1,12}(?:\/\d{1,12})?$/));
export const lookupSchema=z.object({locationId:z.coerce.number().int().positive(),khatian:id});
export const shareSchema=z.object({share:z.number().finite().min(0).max(100),recordedArea:z.number().finite().min(0).max(1e9)});
export const plotSchema=z.object({dag:id,plotArea:z.number().finite().positive().max(1e9),shares:z.array(shareSchema).min(1).max(100)});
export const compareSchema=lookupSchema.extend({plots:z.array(plotSchema).min(1).max(50)});
export type Plot=z.infer<typeof plotSchema>;
export type Location={id:number;district:string;district_bn:string;block:string;block_bn:string;mouza:string;mouza_bn:string};
export type LandRecord={khatian:string;location:Location;recordedOn:string;source:'fictional_seed'|'consented_record'|'user_upload';sourceKind?:string;collectedOn?:string;comparisonSource?:'fictional_seed'|'consented_record';comparisonDate?:string;locationSelection?:'stored'|'reference'|'manual';villageCode?:string;jlNumber?:string;maps?:MapLayer[];plots:Plot[]};
export type Reason={code:'shares'|'area'|'duplicate'|'stored'|'noStored'|'ok';dag?:string;actual?:number;expected?:number};
export type CheckResult={status:'consistent'|'confirm'|'mismatch';reasons:Reason[]};
const near=(a:number,b:number,tol:number)=>Math.abs(a-b)<=tol+1e-9;
export function check(plots:Plot[],stored?:Plot[]|null):CheckResult{
 const reasons:Reason[]=[]; let mismatch=false; let confirm=false;
 const dags=new Set<string>();
 for(const plot of plots){
  if(dags.has(plot.dag)){reasons.push({code:'duplicate',dag:plot.dag});confirm=true;} dags.add(plot.dag);
  const sum=plot.shares.reduce((s,r)=>s+r.share,0);
  if(sum>1+1e-7){reasons.push({code:'shares',dag:plot.dag,actual:sum});mismatch=true;}
  for(const row of plot.shares){
   const expected=row.share*plot.plotArea;
   if(!near(expected,row.recordedArea,0.01)){reasons.push({code:'area',dag:plot.dag,actual:row.recordedArea,expected});mismatch=true;}
  }
 }
 if(stored===null){if(!reasons.length)reasons.push({code:'ok'});reasons.push({code:'noStored'});confirm=true;}
 if(stored){
  const signature=(p:Plot)=>p.shares.map(s=>[s.share,s.recordedArea] as const).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const matches=(a:Plot,b:Plot)=>a.dag===b.dag&&near(a.plotArea,b.plotArea,0.01)&&a.shares.length===b.shares.length&&signature(a).every((s,i)=>near(s[0],signature(b)[i][0],1e-7)&&near(s[1],signature(b)[i][1],0.01));
  const remaining=[...stored];for(const plot of plots){const i=remaining.findIndex(p=>matches(plot,p));if(i<0){mismatch=true;reasons.push({code:'stored',dag:plot.dag});}else remaining.splice(i,1);}
  for(const plot of remaining){mismatch=true;reasons.push({code:'stored',dag:plot.dag});}
 }
 if(!reasons.length) reasons.push({code:'ok'});
 return {status:mismatch?'mismatch':confirm?'confirm':'consistent',reasons};
}

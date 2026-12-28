import {lookup,locations} from '@/lib/db';
import {compareSchema,check,type LandRecord,type Location} from '@/lib/model';
import {locationSchema} from '@/lib/pilot';
import {json,rate,readJson} from '@/lib/security';
const manualSchema=compareSchema.omit({locationId:true}).extend({manualLocation:locationSchema});
export async function POST(req:Request){
 try{
  if(!await rate(req,'compare',12))return json({error:'rate'},429);
  let p;try{p=compareSchema.or(manualSchema).safeParse(await readJson(req))}catch{return json({error:'invalid'},400)}
  if(!p.success)return json({error:'invalid'},400);
  const {khatian,plots}=p.data;
  const known=await locations();
  let location:Location|undefined;
  if('locationId' in p.data){const id=p.data.locationId;location=known.find(l=>l.id===id)}
  else{const m=p.data.manualLocation;location={id:0,...m}}
  if(!location)return json({error:'invalid'},400);
  const stored=location.id?await lookup(location.id,khatian):null;
  const record:LandRecord={khatian,location,plots,recordedOn:new Date().toISOString().slice(0,10),source:'user_upload',comparisonSource:stored?.source==='fictional_seed'||stored?.source==='consented_record'?stored.source:undefined,comparisonDate:stored?.recordedOn,maps:stored?.maps};
  return json({record,result:check(plots,stored?.plots??null)})
 }catch{return json({error:'unavailable'},503)}
}

import {lookup} from '@/lib/db';
import {lookupSchema,check} from '@/lib/model';
import {json,rate,readJson} from '@/lib/security';
export async function POST(req:Request){try{if(!await rate(req,'search',20))return json({error:'rate'},429);let p;try{p=lookupSchema.safeParse(await readJson(req));}catch{return json({error:'invalid'},400)}if(!p.success)return json({error:'invalid'},400);const record=await lookup(p.data.locationId,p.data.khatian);return record?json({record,result:check(record.plots)}):json({error:'notFound'},404);}catch{return json({error:'unavailable'},503)}}

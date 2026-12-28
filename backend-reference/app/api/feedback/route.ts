import {db} from '@/lib/db';
import {json,rate,readJson} from '@/lib/security';
export async function POST(req:Request){try{if(!await rate(req,'feedback',3))return json({error:'rate'},429);const data=await readJson(req);const m=typeof data?.message==='string'?data.message.trim():'';if(m.length<5||m.length>1000)return json({error:'invalid'},400);await db().query('INSERT INTO feedback(message) VALUES($1)',[m]);return json({ok:true});}catch{return json({error:'unavailable'},503)}}

import {locations} from '@/lib/db';
import {json,rate} from '@/lib/security';
export async function GET(req:Request){try{if(!await rate(req,'locations',60))return json({error:'rate'},429);return json({locations:await locations()});}catch{return json({error:'unavailable'},503)}}

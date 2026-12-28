import {json,rate,bounded} from '@/lib/security';
const MAX=8*1024*1024;
export async function POST(req:Request){
 try{
  if(!await rate(req,'upload',4))return json({error:'rate'},429);
  let body;try{body=await bounded(req,MAX)}catch{return json({error:'size'},413)}
  const mime=req.headers.get('content-type')?.split(';')[0];
  const pdf=body[0]===37&&body[1]===80&&body[2]===68&&body[3]===70&&body[4]===45;
  const png=body[0]===137&&body[1]===80&&body[2]===78&&body[3]===71;
  const jpg=body[0]===255&&body[1]===216&&body[2]===255;
  if(!((mime==='application/pdf'&&pdf)||(mime==='image/png'&&png)||(mime==='image/jpeg'&&jpg)))return json({error:'type'},415);
  const response=await fetch((process.env.OCR_URL||'http://localhost:8000')+'/ocr',{method:'POST',headers:{'Content-Type':mime!},body,cache:'no-store',signal:AbortSignal.timeout(65000)});
  if(!response.ok)return json({error:response.status===422?'ocrRead':'unavailable'},response.status===422?422:503);
  return json(await response.json());
 }catch{return json({error:'unavailable'},503)}
}

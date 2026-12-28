import {authorized,rate,json,bounded} from '@/lib/security';
import {db} from '@/lib/db';
import {recordImportSchema,mapImportSchema,revokeSchema,removeSchema,revokeMapSchema} from '@/lib/pilot';
import {importRecord,importMap} from '@/lib/pilot-repository';
import {z} from 'zod';
const publishSchema=z.object({action:z.literal('publish_record'),recordId:z.number().int().positive(),consentPublic:z.literal(true),allowPlotMap:z.boolean().default(false)}).strict();
const denied=()=>new Response('Authentication required',{status:401,headers:{'WWW-Authenticate':'Basic realm="KhatianCheck admin", charset="UTF-8"','Cache-Control':'no-store'}});
const html=String.raw`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>KhatianCheck pilot admin</title>
<style>body{font:16px/1.5 Arial,sans-serif;background:#fff;color:#20382d;max-width:760px;margin:auto;padding:20px}h1,h2{color:#14553b}textarea,input,button{font:inherit}textarea{width:100%;min-height:230px;border:1px solid #afc1b7;border-radius:8px}button{min-height:48px;background:#14553b;color:white;border:0;padding:12px;border-radius:8px;font-weight:bold}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#edf4ef;padding:14px;border-radius:8px}section{border:1px solid #d9e4dd;padding:16px;margin:16px 0;border-radius:12px}label{display:block;margin:8px 0}a{color:#14553b}</style>
<h1>KhatianCheck · Pilot administration</h1><p>Never import names, addresses, personal IDs or raw documents. Real records are private drafts unless permission covers masked public lookup. Traced plot maps require separate permission and reuse rights. No government portal scraping.</p><a href="/">Citizen checker</a>
<section><h2>Import or manage data</h2><p>Choose a prepared JSON file from your computer, or paste the JSON from the included templates. Review it before submitting. The default is private; use public flags only when explicit consent covers publication.</p>
<label>JSON file <input type="file" id="file" accept=".json,application/json"></label><label for="payload">JSON payload</label><textarea id="payload" spellcheck="false"></textarea><button id="submit">Validate and apply</button><pre id="response" role="status">Ready.</pre></section>
<section><h2>Record and map inventory</h2><button id="refresh">Refresh inventory</button><pre id="inventory">Loading…</pre></section>
<section><h2>Manage publication / withdrawal</h2><p>Copy the appropriate command into the payload. Replace the numeric ID with the real inventory ID. Deleting a record permanently removes its numbers and share rows.</p>
<pre>{"action":"publish_record","recordId":1,"consentPublic":true,"allowPlotMap":false}
{"action":"revoke","recordId":1}
{"action":"delete_record","recordId":1,"confirm":true}
{"action":"revoke_map","mapId":1}</pre></section>
<p>Independent tool. Not a government website. Results are not legal proof of ownership.</p>
<script>
const el=id=>document.getElementById(id);
async function refresh(){try{const r=await fetch('/admin?format=json',{cache:'no-store'});el('inventory').textContent=JSON.stringify(await r.json(),null,2)}catch{el('inventory').textContent='Unable to load inventory.'}}
el('file').onchange=async()=>{const f=el('file').files[0];if(f&&f.size<=2000000)el('payload').value=await f.text();else el('response').textContent='Choose a JSON file under 2 MB.'};
el('submit').onclick=async()=>{try{const payload=JSON.parse(el('payload').value);if(!confirm('Apply this reviewed administrative change?'))return;el('submit').disabled=true;const r=await fetch('/admin',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),cache:'no-store'});el('response').textContent=JSON.stringify(await r.json(),null,2);if(r.ok){el('payload').value='';el('file').value='';await refresh()}}catch{el('response').textContent='Invalid JSON or network error.'}finally{el('submit').disabled=false}};
el('refresh').onclick=refresh;refresh();
</script></html>`;
export async function GET(req:Request){
 try{
 if(!await rate(req,'admin',30))return json({error:'rate'},429);
 if(!authorized(req.headers.get('authorization')))return denied();
 if(new URL(req.url).searchParams.get('format')!=='json')return new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"}});
 const records=(await db().query('SELECT r.id,r.khatian,r.source,r.public_search,r.allow_plot_map,r.recorded_on::text,l.district,l.block,l.mouza FROM records r JOIN locations l ON l.id=r.location_id ORDER BY r.id DESC LIMIT 200')).rows;
 const maps=(await db().query('SELECT m.id,m.kind,m.dag,m.public_map,m.source_label,l.district,l.block,l.mouza FROM map_layers m JOIN locations l ON l.id=m.location_id ORDER BY m.id DESC LIMIT 200')).rows;
 const reports=(await db().query('SELECT id,message,created_at FROM feedback ORDER BY id DESC LIMIT 100')).rows;
 return json({records,maps,reports})
 }catch{return json({error:'unavailable'},503)}
}
export async function POST(req:Request){
 try{
 if(!await rate(req,'admin-write',10))return json({error:'rate'},429);
 if(!authorized(req.headers.get('authorization')))return denied();
 const origin=req.headers.get('origin');
 if(req.headers.get('sec-fetch-site')==='cross-site'||(origin&&new URL(origin).host!==req.headers.get('host'))||req.headers.get('content-type')?.split(';')[0]!=='application/json')return json({error:'Invalid origin or content type'},403);
 let payload;try{payload=JSON.parse(new TextDecoder().decode(await bounded(req,2_000_000)))}catch{return json({error:'Invalid JSON or file exceeds 2 MB'},400)}
 const action=payload?.action;
 if(action==='record'||action==='map'){
 const p=action==='record'?recordImportSchema.safeParse(payload):mapImportSchema.safeParse(payload);
 if(!p.success)return json({error:'Invalid import',issues:p.error.issues.map(i=>({path:i.path.join('.'),message:i.message}))},400);
 const client=await db().connect();
 try{await client.query('BEGIN');const result=p.data.action==='record'?await importRecord(client,p.data):await importMap(client,p.data);await client.query('COMMIT');return json({ok:true,...result},201)}
 catch(e){await client.query('ROLLBACK');return json({error:(e as {code?:string}).code==='23505'?'Record already exists; use withdrawal or deletion before a reviewed re-import.':'Import rejected; check location, data and schema.'},409)}finally{client.release()}
 }
 if(action==='publish_record'){const p=publishSchema.safeParse(payload);if(!p.success)return json({error:'Explicit masked public-search consent is required'},400);const result=await db().query("UPDATE records SET public_search=true,allow_plot_map=$2 WHERE id=$1 AND source='consented_record' AND consent_confirmed RETURNING id",[p.data.recordId,p.data.allowPlotMap]);return result.rowCount?json({ok:true}):json({error:'Record not found'},404)}
 if(action==='revoke'){const p=revokeSchema.safeParse(payload);if(!p.success)return json({error:'Invalid record ID'},400);const r=await db().query("UPDATE records SET public_search=false,allow_plot_map=false WHERE id=$1 AND source='consented_record' RETURNING id",[p.data.recordId]);return r.rowCount?json({ok:true}):json({error:'Record not found'},404)}
 if(action==='delete_record'){const p=removeSchema.safeParse(payload);if(!p.success)return json({error:'Explicit deletion confirmation required'},400);const r=await db().query("DELETE FROM records WHERE id=$1 AND source='consented_record' RETURNING id",[p.data.recordId]);return r.rowCount?json({ok:true}):json({error:'Record not found'},404)}
 if(action==='revoke_map'){const p=revokeMapSchema.safeParse(payload);if(!p.success)return json({error:'Invalid map ID'},400);const r=await db().query('UPDATE map_layers SET public_map=false WHERE id=$1 RETURNING id',[p.data.mapId]);return r.rowCount?json({ok:true}):json({error:'Map not found'},404)}
 return json({error:'Unknown action'},400)
 }catch{return json({error:'unavailable'},503)}
}

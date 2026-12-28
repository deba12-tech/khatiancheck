import 'server-only';
import {createHmac,timingSafeEqual} from 'node:crypto';
import {db} from './db';
export const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
export async function rate(req:Request,scope:string,limit:number){
 const secret=process.env.RATE_LIMIT_SECRET;
 if(!secret||secret.length<24)throw new Error('Rate limit secret missing');
 // Only enable TRUST_PROXY behind the provided Caddy proxy, which overwrites X-Real-IP.
 const ip=process.env.TRUST_PROXY==='true'?(req.headers.get('x-real-ip')||'unknown'):'local';
 const key=createHmac('sha256',secret).update(scope+':'+ip).digest('hex');
 const window=Math.floor(Date.now()/60000);
 const {rows}=await db().query('INSERT INTO request_limits(key,window_start,count) VALUES($1,$2,1) ON CONFLICT(key,window_start) DO UPDATE SET count=request_limits.count+1 RETURNING count',[key,window]);
 if(Math.random()<0.02)await db().query('DELETE FROM request_limits WHERE window_start<$1',[window-120]);
 return Number(rows[0].count)<=limit;
}
export async function bounded(req:Request,max:number):Promise<Uint8Array<ArrayBuffer>>{
 if(Number(req.headers.get('content-length')||0)>max)throw new Error('Too large');
 const reader=req.body?.getReader();if(!reader)throw new Error('Missing body');
 let total=0;const chunks:Uint8Array[]=[];
 try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>max){await reader.cancel();throw new Error('Too large');}chunks.push(value);}}
 finally{reader.releaseLock();}
 const output=new Uint8Array(total);let offset=0;for(const c of chunks){output.set(c,offset);offset+=c.length;}return output;
}
export async function readJson(req:Request){return JSON.parse(new TextDecoder().decode(await bounded(req,65536)));}
export function authorized(header:string|null){
 const user=process.env.ADMIN_USER,pass=process.env.ADMIN_PASSWORD;
 if(!user||!pass||pass.length<16||!header?.startsWith('Basic '))return false;
 const expected=Buffer.from(user+':'+pass);const supplied=Buffer.from(header.slice(6),'base64');
 return supplied.length===expected.length&&timingSafeEqual(expected,supplied);
}

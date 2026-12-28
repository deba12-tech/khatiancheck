import 'server-only';
import {Pool,type PoolConfig} from 'pg';
import {locationsFrom,lookupFrom} from './repository';
let pool:Pool|undefined;
export function db(){
 if(pool)return pool;
 const url=process.env.DATABASE_URL;
 if(!url)throw new Error('DATABASE_URL not configured');
 const connection=new URL(url);
 const hosted=connection.hostname.endsWith('.supabase.co')||connection.hostname.endsWith('.supabase.com');
 const ca=process.env.DATABASE_SSL_CA_B64;
 if(hosted&&!ca)throw new Error('Supabase requires the configured trusted CA certificate');
 if(ca&&['sslmode','sslcert','sslkey','sslrootcert'].some(p=>connection.searchParams.has(p)))throw new Error('Use DATABASE_SSL_CA_B64 instead of URL SSL flags');
 const config:PoolConfig={connectionString:url,max:hosted?4:8,connectionTimeoutMillis:5000,statement_timeout:5000};
 if(ca){const decoded=Buffer.from(ca,'base64').toString('utf8');if(!decoded.includes('BEGIN CERTIFICATE'))throw new Error('Invalid database CA');config.ssl={ca:decoded,rejectUnauthorized:true};}
 return pool=new Pool(config);
}
export const locations=()=>locationsFrom(db());
export const lookup=(locationId:number,khatian:string)=>lookupFrom(db(),locationId,khatian);

import assert from 'node:assert/strict';
import {test} from 'node:test';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import worker from '../worker/index.js';
const origin='https://support.example.test';
const mock=()=>{
 const sql=new DatabaseSync(':memory:');
 sql.exec(readFileSync(new URL('../drizzle/0000_support.sql',import.meta.url),'utf8'));
 const DB={prepare(query){const s=sql.prepare(query);const make=(params=[])=>({bind(...values){return make(values)},async first(){return s.get(...params)||null},async all(){return {results:s.all(...params)}},async run(){return s.run(...params)}});return make()},async batch(stmts){for(const s of stmts)await s.run()}};
 const env={DB,ADMIN_EMAIL:'test@example.test',RATE_LIMIT_SECRET:'test-only-key',PUBLIC_ORIGIN:origin};
 const req=(path,method='GET',data={},headers={})=>new Request(origin+path,{method,headers:{...(method==='POST'?{'Content-Type':'application/x-www-form-urlencoded',Origin:origin}:{}),...headers},...(method==='POST'?{body:new URLSearchParams(data)}:{})});
 const fetch=(...args)=>worker.fetch(req(...args),env);
 return {sql,fetch};
};
test('visitor can see and submit bilingual support without an account',async()=>{
 const {fetch,sql}=mock();
 const form=await fetch('/?lang=bn');assert.equal(form.status,200);assert.match(await form.text(),/সমস্যা জানান/);
 const res=await fetch('/report?lang=en','POST',{category:'maps',message:'Fictional test: village outline was not visible.',email:''},{'cf-connecting-ip':'192.0.2.1'});
 assert.equal(res.status,201);assert.match(await res.text(),/Received/);
 const row=sql.prepare('SELECT * FROM reports').get();assert.equal(row.category,'maps');assert.equal(row.email,null);assert.equal(row.status,'open');
});
test('reject forged origin, invalid category, invalid length, email, and uploads',async()=>{
 const {fetch,sql}=mock();
 const base={category:'maps',message:'This is a valid fictional report.'};
 assert.equal((await fetch('/report','POST',base,{Origin:'https://evil.example.test'})).status,403);
 assert.equal((await fetch('/report','POST',{...base,category:'other<script>'})).status,400);
 assert.equal((await fetch('/report','POST',{...base,message:'short'})).status,400);
 assert.equal((await fetch('/report','POST',{...base,email:'not-email'})).status,400);
 assert.equal((await fetch('/report','POST',{...base,message:'x'.repeat(15000)})).status,400);
 assert.equal(sql.prepare('SELECT COUNT(*) c FROM reports').get().c,0);
});
test('rate-limit 5 reports per IP per day and store only hashed buckets',async()=>{
 const {fetch,sql}=mock();
 for(let i=0;i<5;i++)assert.equal((await fetch('/report','POST',{category:'ocr',message:'Synthetic report '+i},{'cf-connecting-ip':'192.0.2.55'})).status,201);
 assert.equal((await fetch('/report','POST',{category:'ocr',message:'Synthetic sixth report.'},{'cf-connecting-ip':'192.0.2.55'})).status,429);
 assert.equal(sql.prepare('SELECT COUNT(*) c FROM reports').get().c,5);
 assert.equal(sql.prepare("SELECT COUNT(*) c FROM rate_limits WHERE bucket LIKE '%192.0.2.55%'").get().c,0)
});
test('admin inbox requires authenticated owner; output escapes untrusted text',async()=>{
 const {fetch,sql}=mock();
 await fetch('/report','POST',{category:'other',message:'<script>alert("test")</script>',email:'reply@example.test'},{'cf-connecting-ip':'192.0.2.3'});
 const guest=await fetch('/admin');assert.equal(guest.status,401);assert.doesNotMatch(await guest.text(),/reply@example.test/);
 const outsider=await fetch('/admin','GET',{}, {'oai-authenticated-user-email':'different@example.test'});assert.equal(outsider.status,403);
 const hdr={'oai-authenticated-user-email':'test@example.test'};
 const response=await fetch('/admin','GET',{},hdr);assert.equal(response.status,200);
 const html=await response.text();assert.match(html,/reply@example.test/);assert.match(html,/&lt;script&gt;/);assert.doesNotMatch(html,/<script>/);
 const {id}=sql.prepare('SELECT id FROM reports').get();
 assert.equal((await fetch('/admin/action','POST',{action:'delete',id})).status,401);
 assert.equal((await fetch('/admin/action','POST',{action:'resolve',id},hdr)).status,303);
 assert.equal(sql.prepare('SELECT status FROM reports').get().status,'resolved');
 assert.equal((await fetch('/admin/action','POST',{action:'delete',id},hdr)).status,303);
 assert.equal(sql.prepare('SELECT COUNT(*) c FROM reports').get().c,0);
});
test('cleans old reports during support activity',async()=>{
 const {fetch,sql}=mock();sql.prepare('INSERT INTO reports(id,created_at,category,message,lang) VALUES(?,?,?,?,?)').run('old',Date.now()-91*86400000,'maps','Old synthetic sample','en');
 await fetch('/admin','GET',{}, {'oai-authenticated-user-email':'test@example.test'});assert.equal(sql.prepare('SELECT COUNT(*) c FROM reports').get().c,0)
});

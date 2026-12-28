import type {Queryable} from './repository';
import type {RecordImport,MapImport} from './pilot';
import {check} from './model';
async function locationId(db:Queryable,l:RecordImport['location']){
 if([l.district,l.block,l.mouza].some(v=>/demo|sample/i.test(v)))throw new Error('Real-data import cannot target fictional locations');
 const {rows}=await db.query('INSERT INTO locations(district,district_bn,block,block_bn,mouza,mouza_bn) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(district,block,mouza) DO UPDATE SET district_bn=excluded.district_bn,block_bn=excluded.block_bn,mouza_bn=excluded.mouza_bn RETURNING id',[l.district,l.district_bn,l.block,l.block_bn,l.mouza,l.mouza_bn]);
 return Number(rows[0].id);
}
export async function importRecord(db:Queryable,r:RecordImport){
 const loc=await locationId(db,r.location);
 const {rows}=await db.query(`INSERT INTO records(location_id,khatian,recorded_on,source,consent_confirmed,public_search,collected_on,source_kind,allow_plot_map)
 VALUES($1,$2,$3,'consented_record',true,$4,$5,$6,$7) RETURNING id`,[loc,r.khatian,r.recordedOn,r.publicSearch,r.collectedOn,r.sourceKind,r.allowPlotMap]);
 const recordId=Number(rows[0].id);
 for(const p of r.plots){
  const plot=await db.query('INSERT INTO plots(record_id,dag,plot_area) VALUES($1,$2,$3) RETURNING id',[recordId,p.dag,p.plotArea]);
  for(const s of p.shares)await db.query('INSERT INTO shares(plot_id,share,recorded_area) VALUES($1,$2,$3)',[plot.rows[0].id,s.share,s.recordedArea]);
 }
 return {recordId,publicSearch:r.publicSearch,result:check(r.plots)};
}
export async function importMap(db:Queryable,r:MapImport){
 const loc=await locationId(db,r.location);
 let count=0;
 for(const f of r.geojson.features){
 const dag=r.kind==='traced_plot'?f.properties!.dag!:'';
 await db.query(`INSERT INTO map_layers(location_id,kind,dag,geometry,source_label,attribution,mapped_on,public_map)
 VALUES($1,$2,$3,$4::jsonb,$5,$6,$7,$8)
 ON CONFLICT(location_id,kind,dag) DO UPDATE SET geometry=excluded.geometry,source_label=excluded.source_label,attribution=excluded.attribution,mapped_on=excluded.mapped_on,public_map=excluded.public_map`,
 [loc,r.kind,dag,JSON.stringify(f.geometry),r.sourceLabel,r.attribution,r.mappedOn,r.publicMap]);count++;
 }
 return {mapCount:count,publicMap:r.publicMap};
}

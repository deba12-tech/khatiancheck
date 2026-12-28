import type {Location,LandRecord,Plot} from './model';
export type Queryable={query(sql:string,params?:any[]):Promise<{rows:any[]}>};
export async function locationsFrom(database:Queryable):Promise<Location[]>{return (await database.query('SELECT id,district,district_bn,block,block_bn,mouza,mouza_bn FROM locations l WHERE EXISTS(SELECT 1 FROM records r WHERE r.location_id=l.id AND r.public_search) ORDER BY district,block,mouza')).rows;}
export async function lookupFrom(database:Queryable,locationId:number,khatian:string):Promise<LandRecord|null>{
 const {rows}=await database.query(`SELECT r.id,r.khatian,r.recorded_on::text,r.source,r.source_kind,r.collected_on::text,r.allow_plot_map,l.id AS location_id,l.district,l.district_bn,l.block,l.block_bn,l.mouza,l.mouza_bn FROM records r JOIN locations l ON l.id=r.location_id WHERE l.id=$1 AND r.khatian=$2 AND r.public_search`,[locationId,khatian]);
 const r=rows[0];if(!r)return null;
 const plots=await database.query(`SELECT p.id,p.dag,p.plot_area,s.share,s.recorded_area FROM plots p JOIN shares s ON s.plot_id=p.id WHERE p.record_id=$1 ORDER BY p.id,s.id`,[r.id]);
 const grouped=new Map<number,Plot>();
 for(const p of plots.rows){if(!grouped.has(p.id))grouped.set(p.id,{dag:p.dag,plotArea:Number(p.plot_area),shares:[]});grouped.get(p.id)!.shares.push({share:Number(p.share),recordedArea:Number(p.recorded_area)});}
 const mapRows=r.source==='consented_record'&&r.allow_plot_map?(await database.query(`SELECT kind,dag,geometry,source_label,attribution,mapped_on::text FROM map_layers WHERE location_id=$1 AND public_map AND (kind='village_boundary' OR dag=ANY($2::text[])) ORDER BY kind,dag`,[locationId,[...grouped.values()].map(p=>p.dag)])).rows:[];
 return {sourceKind:r.source_kind??undefined,collectedOn:r.collected_on??undefined,maps:mapRows.map(m=>({kind:m.kind,dag:m.dag,geometry:m.geometry,sourceLabel:m.source_label,attribution:m.attribution,mappedOn:m.mapped_on})),khatian:r.khatian,recordedOn:r.recorded_on,source:r.source,location:{id:r.location_id,district:r.district,district_bn:r.district_bn,block:r.block,block_bn:r.block_bn,mouza:r.mouza,mouza_bn:r.mouza_bn},plots:[...grouped.values()]};
}

import type {Location} from './model';
export type Entry={id:number|string;name:string;code:string;local?:string;alias?:string};
export type Block={name:string;count:number;file:string;actualName?:string;kind?:'revenue'|'development'|'both';code?:string};
export type District={name:string;blocks:Block[];code?:string};
export type Directory={districts:District[]};
export type ScopedEntries={district:string;block:string;entries:Entry[];districtCode?:string;areaCode?:string;areaKind?:string};
export const unnamed='Not specified in source';
const unique=(values:string[])=>[...new Set(values.filter(v=>v&&v!==unnamed))].sort((a,b)=>a.localeCompare(b));
export function filterDistricts(index:Directory|null,known:Location[]){
 return unique([...(index?.districts.map(d=>d.name)??[]),...known.map(l=>l.district)]);
}
export function findDistrict(index:Directory|null,district:string){return index?.districts.find(d=>d.name===district)}
export function filterBlocks(index:Directory|null,known:Location[],district:string){
 if(!district)return [];
 return unique([...(findDistrict(index,district)?.blocks.map(b=>b.name)??[]),...known.filter(l=>l.district===district).map(l=>l.block)]);
}
export function findBlock(index:Directory|null,district:string,block:string){return findDistrict(index,district)?.blocks.find(b=>b.name===block&&b.name!==unnamed)}
export function scopedNames(data:ScopedEntries|null,district:string,block:string):Entry[]{
 return data&&data.district===district&&data.block===block?data.entries:[];
}
export function storedInScope(known:Location[],district:string,block:string){return known.filter(l=>l.district===district&&l.block===block)}
export function matchesName(value:string,query:string){const normalize=(s:string)=>s.normalize('NFKC').toLocaleLowerCase().replace(/[\s.,()\-–—]/g,'');return normalize(value).includes(normalize(query))}

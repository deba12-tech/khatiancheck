'use client';
import type {MapLayer,Geometry} from '@/lib/pilot';
const polygons=(g:Geometry)=>g.type==='Polygon'?[g.coordinates]:g.coordinates;
type Props={layers:MapLayer[];lang:'en'|'bn';compact?:boolean};
export function MapPreview({layers,lang,compact=false}:Props){
 const t=(a:string,b:string)=>lang==='en'?a:b;
 function group(items:MapLayer[],kind:'traced_plot'|'village_boundary'){
 if(!items.length)return null;
 const all=items.flatMap(m=>polygons(m.geometry).flatMap(poly=>poly.flatMap(r=>r)));
 let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
 for(const [x,y] of all){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)}
 const scale=Math.min(300/Math.max(maxX-minX,1e-10),200/Math.max(maxY-minY,1e-10));
 const xy=([x,y]:number[])=>[15+(x-minX)*scale,15+(maxY-y)*scale];
 const w=(maxX-minX)*scale+30,h=(maxY-minY)*scale+30;
 return <div className="map-layer"><h3 className="mb-2">{kind==='traced_plot'?t('Manually traced plot outlines','হাতে আঁকা দাগের আউটলাইন'):t('Administrative village boundary','প্রশাসনিক গ্রামের সীমানা')}</h3><svg viewBox={'0 0 '+w+' '+h} role="img" aria-label={kind==='traced_plot'?t('Approximate plot map','আনুমানিক দাগের মানচিত্র'):t('Administrative village outline','প্রশাসনিক গ্রামের আউটলাইন')} className="map-shape">
 {items.map((m,i)=><g key={i}>{polygons(m.geometry).map((poly,j)=><path key={j} d={poly.map(r=>r.map((p,k)=>{const [x,y]=xy(p);return (k?'L':'M')+x+' '+y}).join(' ')+' Z').join(' ')} fill={kind==='traced_plot'?'#a8cdb8':'#dbe8dd'} stroke="#164b3d" strokeWidth="1.2" fillRule="evenodd"/>)}<title>{m.dag||t('Village boundary','গ্রামের সীমানা')}</title></g>)}</svg>
 <ul className="map-caption space-y-1">{items.map((m,i)=><li key={i}>{m.dag?t('Dag ','দাগ ')+m.dag+' · ':''}{m.sourceLabel} · {m.mappedOn} · {m.attribution}</li>)}</ul></div>
 }
 return <div className={compact?"":"ledger-section"}>{!compact&&<h2>{t('Map reference','মানচিত্রের তথ্য')}</h2>}<p className="field-help mb-3">{t('Approximate reference only. Village boundaries are not plot boundaries; traced shapes are not surveyed or legal evidence. No area or ownership check uses these shapes.','শুধু আনুমানিক তথ্য। গ্রামের সীমানা জমির দাগ নয়; আঁকা আকার জরিপ বা আইনি প্রমাণ নয়। এই আকার দিয়ে জমির পরিমাণ বা মালিকানা যাচাই হয় না।')}</p>{group(layers.filter(l=>l.kind==='traced_plot'),'traced_plot')}{group(layers.filter(l=>l.kind==='village_boundary'),'village_boundary')}</div>
}

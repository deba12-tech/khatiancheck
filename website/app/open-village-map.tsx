'use client';
import {useEffect,useRef,useState} from 'react';
import type * as Leaflet from 'leaflet';
import type {Geometry} from '@/lib/pilot';
import type {Feature as GeoFeature,FeatureCollection,Polygon,MultiPolygon} from 'geojson';

export type VillageFeature={type:'Feature';properties:{district:string;block:string;village:string;vlcode:string;featureId:number};geometry:Geometry};
type Props={lang:'en'|'bn';features:VillageFeature[];selectedId:string;onSelect:(id:string)=>void};
type TileState='off'|'loading'|'ready'|'partial'|'unavailable';
const sourceAttribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>';
const initialBounds:Leaflet.LatLngBoundsExpression=[[21.48,85.73],[27.28,90.03]];
const normalStyle:Leaflet.PathOptions={color:'#286343',weight:1.5,opacity:.8,fillColor:'#6eaa75',fillOpacity:.09};
const activeStyle:Leaflet.PathOptions={color:'#075d31',weight:3,opacity:1,fillColor:'#29a65c',fillOpacity:.21};

export function OpenVillageMap({lang,features,selectedId,onSelect}:Props){
 const t=(en:string,bn:string)=>lang==='en'?en:bn;
 const root=useRef<HTMLDivElement>(null),map=useRef<Leaflet.Map|null>(null),api=useRef<typeof Leaflet|null>(null);
 const shapes=useRef<Leaflet.GeoJSON|null>(null),selectedLayer=useRef<Leaflet.Path|null>(null);
 const featureLayers=useRef(new Map<string,Leaflet.Path>());
 const select=useRef(onSelect);select.current=onSelect;
 const [ready,setReady]=useState(false),[mapError,setMapError]=useState(false),[street,setStreet]=useState(true),[boundaries,setBoundaries]=useState(true);
 const [tileState,setTileState]=useState<TileState>('loading'),[retry,setRetry]=useState(0);
 const [center,setCenter]=useState<{lat:number;lng:number;zoom:number}|null>(null);

 useEffect(()=>{
  let active=true;let instance:Leaflet.Map|null=null;
  (async()=>{try{
   const L=await import('leaflet');if(!active||!root.current)return;
   api.current=L;
   instance=L.map(root.current,{zoomControl:false,attributionControl:true,preferCanvas:true,zoomSnap:1,minZoom:5,maxZoom:19,scrollWheelZoom:false,worldCopyJump:false,maxBounds:[[-85,-180],[85,180]],maxBoundsViscosity:1});
   L.control.zoom({position:'topright'}).addTo(instance);
   L.control.scale({position:'bottomleft',imperial:false,metric:true,maxWidth:100}).addTo(instance);
   instance.attributionControl.setPrefix(false);
   instance.fitBounds(initialBounds,{padding:[18,18],animate:false});
   map.current=instance;
   const update=()=>{if(!instance||!active)return;const c=instance.getCenter();setCenter({lat:c.lat,lng:c.lng,zoom:instance.getZoom()})};
   instance.on('moveend zoomend',update);update();
   // Recalculate the map size after responsive layout and language changes.
   const ro=new ResizeObserver(()=>instance?.invalidateSize({pan:false,debounceMoveend:true}));ro.observe(root.current);
   instance.once('unload',()=>ro.disconnect());
   setReady(true)
  }catch{if(active)setMapError(true)}})();
  return()=>{active=false;instance?.remove();map.current=null;api.current=null;shapes.current=null;featureLayers.current.clear()};
 },[]);

 // Normal interactive, viewport-only requests. No prefetch, scraping or tile storage.
 useEffect(()=>{
  if(!ready||!map.current||!api.current)return;
  if(!street){setTileState('off');return}
  const L=api.current, m=map.current;
  let count=0,errors=0,live=true;
  const layer=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
   attribution:sourceAttribution,maxZoom:19,maxNativeZoom:19,minZoom:5,noWrap:true,keepBuffer:1,updateWhenIdle:true,
   referrerPolicy:'strict-origin-when-cross-origin'
  });
  setTileState('loading');
  layer.on('loading',()=>{count=errors=0;if(live)setTileState('loading')});
  layer.on('tileload',()=>{count++});
  layer.on('tileerror',()=>{errors++;if(live&&count===0)setTileState('unavailable')});
  layer.on('load',()=>{if(live)setTileState(count===0&&errors?'unavailable':errors?'partial':'ready')});
  layer.addTo(m);
  return()=>{live=false;m.removeLayer(layer);layer.off()};
 },[ready,street,retry]);

 // Highest useful level of detail is the already verified NWDP geometry. Do not substitute OSM
 // administrative relations or invent parcels. Leaflet projects WGS84 into Web Mercator itself.
 useEffect(()=>{
  if(!ready||!map.current||!api.current)return;
  const L=api.current,m=map.current;
  if(shapes.current){shapes.current.remove();shapes.current=null}
  featureLayers.current.clear();selectedLayer.current=null;
  if(!features.length){m.fitBounds(initialBounds,{padding:[18,18],animate:false});return}
  const collection:FeatureCollection<Polygon|MultiPolygon,VillageFeature['properties']>={type:'FeatureCollection',features:features as GeoFeature<Polygon|MultiPolygon,VillageFeature['properties']>[]};
  const layer=L.geoJSON(collection,{
   style:normalStyle,
   onEachFeature:(feature,l)=>{
    if(!(l instanceof L.Path))return;
    const id=String(feature.properties.featureId);
    featureLayers.current.set(id,l);
    const label=document.createElement('span');label.textContent=feature.properties.village||'Unnamed village';
    l.bindTooltip(label,{direction:'auto',sticky:true,opacity:.96,className:'village-map-tooltip'});
    l.on('click',()=>select.current(id));
   }
  });
  shapes.current=layer;layer.addTo(m);
  if(layer.getBounds().isValid())m.fitBounds(layer.getBounds(),{padding:[25,25],maxZoom:15,animate:false});
  return()=>{layer.remove();featureLayers.current.clear();if(shapes.current===layer)shapes.current=null};
 },[ready,features]);

 useEffect(()=>{
  const m=map.current;if(!ready||!m||!shapes.current)return;
  if(boundaries){if(!m.hasLayer(shapes.current))shapes.current.addTo(m)}
  else if(m.hasLayer(shapes.current))m.removeLayer(shapes.current)
 },[ready,boundaries,features]);

 useEffect(()=>{
  const m=map.current;if(!ready||!m||!shapes.current)return;
  selectedLayer.current?.setStyle(normalStyle);selectedLayer.current=null;
  const path=featureLayers.current.get(selectedId);
  if(path){selectedLayer.current=path;path.setStyle(activeStyle);path.bringToFront();const bounds=(path as Leaflet.Polygon).getBounds();if(bounds.isValid())m.fitBounds(bounds,{padding:[32,32],maxZoom:17,animate:false})}
  else if(shapes.current.getBounds().isValid())m.fitBounds(shapes.current.getBounds(),{padding:[25,25],maxZoom:15,animate:false});
 },[ready,selectedId,features]);

 function fit(village:boolean){
  const m=map.current,all=shapes.current;
  if(!m)return;
  const bounds=village&&selectedLayer.current?(selectedLayer.current as Leaflet.Polygon).getBounds():all?.getBounds();
  m.fitBounds(bounds?.isValid()?bounds:initialBounds,{padding:[30,30],maxZoom:village?17:15,animate:false})
 }
 const osmUrl=center?'https://www.openstreetmap.org/#map='+center.zoom+'/'+center.lat.toFixed(5)+'/'+center.lng.toFixed(5):'https://www.openstreetmap.org/';
 return <div className="open-village-map">
  <div className="map-toolbar" aria-label={t('Map layers and navigation','মানচিত্রের স্তর ও নেভিগেশন')}>
   <label className="map-toggle"><input type="checkbox" checked={street} onChange={e=>setStreet(e.target.checked)}/>{t('Street map','রাস্তার মানচিত্র')}</label>
   <label className="map-toggle"><input type="checkbox" checked={boundaries} onChange={e=>setBoundaries(e.target.checked)}/>{t('Village outlines','গ্রামের সীমানা')}</label>
   <button type="button" className="map-tool" disabled={!ready} onClick={()=>fit(false)}>{features.length?t('Fit block','ব্লক দেখুন'):t('West Bengal','পশ্চিমবঙ্গ')}</button>
   <button type="button" className="map-tool" disabled={!ready||!selectedId} onClick={()=>fit(true)}>{t('Fit village','গ্রাম দেখুন')}</button>
  </div>
  <div className="leaflet-map-shell">
   <div ref={root} className="village-leaflet" role="region" aria-label={t('Interactive village map; zoom and pan, or select a village using the dropdowns','ইন্টারঅ্যাক্টিভ গ্রামের মানচিত্র; জুম ও প্যান করুন অথবা তালিকা থেকে গ্রাম বেছে নিন')} />
   {!ready&&<div className="leaflet-map-loading" role="status">{mapError?t('Interactive map unavailable. Use the village outline and download below.','ইন্টারঅ্যাক্টিভ মানচিত্র উপলব্ধ নয়। নিচের গ্রামের সীমানা ও ডাউনলোড ব্যবহার করুন।'):t('Loading map…','মানচিত্র লোড হচ্ছে…')}</div>}
  </div>
  <div className="map-legend"><span><i className="map-legend-swatch"/>{t('NWDP village boundary','NWDP গ্রামের সীমানা')}</span>{selectedId&&<span><i className="map-legend-swatch selected"/>{t('Selected village','নির্বাচিত গ্রাম')}</span>}</div>
  {street&&(tileState==='unavailable'||tileState==='partial')&&<p className="map-tile-error" role="status">{t('Street tiles are partly or fully unavailable. Village outlines are still available.','রাস্তার মানচিত্রের কিছু বা সব অংশ উপলব্ধ নয়। গ্রামের সীমানা এখনও উপলব্ধ।')} <button type="button" className="text-action" onClick={()=>setRetry(n=>n+1)}>{t('Retry map','আবার চেষ্টা করুন')}</button></p>}
  <p className="field-help">{features.length?t('Click a village outline or use the village dropdown. Zoom and pan for roads, settlements and other landmarks.','গ্রামের সীমানায় ক্লিক করুন বা গ্রামের তালিকা ব্যবহার করুন। রাস্তা, বসতি ও অন্যান্য স্থান দেখতে জুম ও প্যান করুন।'):t('Choose a district and block to overlay village outlines on the street map.','রাস্তার মানচিত্রে গ্রামের সীমানা দেখতে জেলা ও ব্লক বেছে নিন।')}</p>
  <a href={osmUrl} className="text-action map-osm-link" target="_blank" rel="noreferrer">{t('Open current view in OpenStreetMap','বর্তমান দৃশ্য OpenStreetMap-এ খুলুন')}</a>
  <p className="map-caption">{t('Street map: © OpenStreetMap contributors. Village outlines: NWDP/GSI (May 2025). Map reference only, not legal land boundaries.','রাস্তার মানচিত্র: © OpenStreetMap contributors। গ্রামের সীমানা: NWDP/GSI (মে ২০২৫)। শুধু মানচিত্রের তথ্য, আইনি জমির সীমানা নয়।')}</p>
 </div>
}

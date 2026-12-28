'use client';
import {useEffect,useState} from 'react';
import {MapPreview} from './map-preview';
import {OpenVillageMap,type VillageFeature} from './open-village-map';
type Feature=VillageFeature;
const emptyFeatures:Feature[]=[];
type Block={name:string;count:number;file:string};
type District={name:string;count:number;blocks:Block[]};
type Index={mappedFeatures:number;sourceFeatures:number;districts:District[];missingLocationLabels:number};
const source='https://nwdp.nwic.gov.in/dataset/village-boundary/resource/1a8e4af1-42ad-4403-b116-3e8e6f357a88';
export function VillageExplorer({lang}:{lang:'en'|'bn'}){
 const [index,setIndex]=useState<Index|null>(null),[district,setDistrict]=useState(''),[block,setBlock]=useState(''),[loaded,setLoaded]=useState<{district:string;block:string;features:Feature[];raw:string}|null>(null),[selection,setSelection]=useState(''),[error,setError]=useState(false),[busy,setBusy]=useState(false),[indexAttempt,setIndexAttempt]=useState(0),[blockAttempt,setBlockAttempt]=useState(0);
 const t=(en:string,bn:string)=>lang==='en'?en:bn;
 useEffect(()=>{setError(false);const controller=new AbortController();fetch('/data/west-bengal/index.json',{signal:controller.signal}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(setIndex).catch(e=>{if(e.name!=='AbortError')setError(true)});return()=>controller.abort()},[indexAttempt]);
 const selectedBlock=index?.districts.find(d=>d.name===district)?.blocks.find(b=>b.name===block&&b.name!=='Not specified in source');
 const features=loaded?.district===district&&loaded.block===block?loaded.features:emptyFeatures;
 useEffect(()=>{
  if(!selectedBlock){setLoaded(null);setBusy(false);return}
  const controller=new AbortController();let active=true;setBusy(true);setError(false);setLoaded(null);
  fetch('/data/west-bengal/'+selectedBlock.file,{signal:controller.signal}).then(r=>{if(!r.ok)throw Error();return r.text()}).then(raw=>{if(!active)return;const d=JSON.parse(raw);const matching=(d.features as Feature[]).filter(f=>f.properties.district===district&&f.properties.block===block);setLoaded({district,block,raw,features:matching.sort((a,b)=>a.properties.village.localeCompare(b.properties.village))});setBusy(false)}).catch(e=>{if(active&&e.name!=='AbortError'){setError(true);setBusy(false)}})
  return ()=>{active=false;controller.abort()}
 },[district,block,selectedBlock?.file,blockAttempt]);
 const downloadBlock=()=>{if(!selectedBlock||!loaded||loaded.district!==district||loaded.block!==block)return;const url=URL.createObjectURL(new Blob([loaded.raw],{type:'application/geo+json'}));const link=document.createElement('a');link.href=url;link.download=selectedBlock.file;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)};
 const selected=features.find(f=>String(f.properties.featureId)===selection);
 const districts=index?.districts??[],blocks=districts.find(d=>d.name===district)?.blocks.filter(b=>b.name!=='Not specified in source')??[];
 return <>
 <div className="page-heading"><h1 tabIndex={-1}>{t('Village boundary explorer','গ্রামের সীমানা দেখুন')}</h1><p>{t('Choose a district and block, then select a village on the map or in the dropdown. Explore the official administrative outlines alongside roads and landmarks. These are not individual dags or khatian records.','জেলা ও ব্লক বেছে মানচিত্রে বা তালিকায় গ্রাম নির্বাচন করুন। রাস্তা ও পরিচিত স্থানের পাশে প্রশাসনিক সীমানা দেখুন। এগুলি দাগ বা খতিয়ানের রেকর্ড নয়।')}</p></div>
 <div className="map-layout"><section className="map-controls"><h2 className="section-label">{t('Find a village','গ্রাম খুঁজুন')}</h2>
 {error&&<div className="failure !mb-0" role="alert">{t('Map data could not be loaded.','মানচিত্রের তথ্য লোড করা যায়নি।')} <button className="text-action" onClick={()=>index?setBlockAttempt(n=>n+1):setIndexAttempt(n=>n+1)}>{t('Retry','আবার চেষ্টা করুন')}</button></div>}
 {!index&&!error&&<p role="status" className="field-help">{t('Loading location list…','অবস্থান লোড হচ্ছে…')}</p>}
 <label>{t('District (source spelling)','জেলা (উৎস অনুযায়ী)')}<select className="field" disabled={!index} value={district} onChange={e=>{setDistrict(e.target.value);setBlock('');setSelection('');setLoaded(null);setError(false)}}><option value="">{t('Select district','জেলা বেছে নিন')}</option>{districts.map(d=><option key={d.name} value={d.name}>{d.name} ({d.count})</option>)}</select></label>
 <label>{t('Block','ব্লক')}<select className="field" disabled={!district} value={block} onChange={e=>{setBlock(e.target.value);setSelection('');setLoaded(null)}}><option value="">{t('Select block','ব্লক বেছে নিন')}</option>{blocks.map(b=><option key={b.name} value={b.name}>{b.name} ({b.count})</option>)}</select></label>
 <label>{t('Village','গ্রাম')}<select className="field" disabled={!features.length||busy} aria-busy={busy} value={selection} onChange={e=>setSelection(e.target.value)}><option value="">{busy?t('Loading villages…','গ্রাম লোড হচ্ছে…'):t('Select village','গ্রাম বেছে নিন')}</option>{features.map(f=><option key={f.properties.featureId} value={f.properties.featureId}>{f.properties.village||t('Unnamed village','নাম নেই')} ({f.properties.vlcode||f.properties.featureId})</option>)}</select></label>
 {selectedBlock&&<p className="field-help" role="status">{busy?t('Loading village outlines…','গ্রামের সীমানা লোড হচ্ছে…'):loaded?features.length?t('Villages mapped in selected block: ','নির্বাচিত ব্লকে মানচিত্রভুক্ত গ্রাম: ')+features.length:t('No mapped village found in this block.','এই ব্লকে মানচিত্রভুক্ত গ্রাম পাওয়া যায়নি।'):null}</p>}
 {selected&&<dl className="ledger-details"><dt>{t('Source village code','উৎসের গ্রাম কোড')}</dt><dd>{selected.properties.vlcode||t('Not specified','উল্লেখ নেই')}</dd></dl>}
 {selectedBlock&&loaded&&<button className="btn secondary" onClick={downloadBlock}>{t('Download block GeoJSON','ব্লকের GeoJSON ডাউনলোড')}</button>}

 </section><section className="map-stage" aria-label={t('Map view','মানচিত্র')}>
 <h2>{selected?.properties.village||block||t('Explore West Bengal','পশ্চিমবঙ্গের মানচিত্র')}</h2>
 <OpenVillageMap lang={lang} features={features} selectedId={selection} onSelect={setSelection}/>
 {selected&&<details className="outline-fallback"><summary>{t('View boundary without street tiles','রাস্তার মানচিত্র ছাড়া সীমানা দেখুন')}</summary><MapPreview lang={lang} compact layers={[{kind:'village_boundary',dag:'',geometry:selected.geometry,sourceLabel:selected.properties.village,attribution:'National Water Data Portal / GSI (administrative layer)',mappedOn:'2025-05-02'}]}/></details>}
 </section> <div className="source-note map-source">{index&&<p className="mb-2">{index.mappedFeatures.toLocaleString(lang==='en'?'en-IN':'bn-IN')} {t('village outlines · ','গ্রামের সীমানা · ')}{districts.length} {t('district labels in source','উৎসে জেলার নাম')}</p>}<p>{t('Source: National Water Data Portal / Geological Survey of India, metadata updated May 2025. Reprojected to WGS84. District and block labels reflect the source edition, not necessarily today’s administrative structure. Village outlines do not establish legal mouza identities. OpenStreetMap provides independent street-map context, not a legal boundary correction.','উৎস: জাতীয় জল ডেটা পোর্টাল / জিওলজিক্যাল সার্ভে অফ ইন্ডিয়া, মে ২০২৫। WGS84-এ রূপান্তর। জেলার ও ব্লকের নাম উৎসের সংস্করণের। গ্রামের সীমানা আইনি মৌজার পরিচয় নয়। OpenStreetMap শুধু রাস্তার তথ্য দেয়, আইনি সীমানা সংশোধন করে না।')}</p><a className="text-action mt-1" href={source} target="_blank" rel="noreferrer">{t('Official dataset and attribution','সরকারি ডেটাসেট ও উৎস')}</a><p className="mt-2">{t('Street tiles are requested directly from OpenStreetMap when enabled. Their privacy policy applies to those requests.','রাস্তার স্তর চালু থাকলে OpenStreetMap থেকে সরাসরি মানচিত্র আসে। সেই অনুরোধে তাদের গোপনীয়তা নীতি প্রযোজ্য।')} <a className="text-action" href="https://osmfoundation.org/wiki/Privacy_Policy" target="_blank" rel="noreferrer">{t('Privacy information','গোপনীয়তা তথ্য')}</a></p></div></div></>
}

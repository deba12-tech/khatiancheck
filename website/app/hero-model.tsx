'use client';
import {useEffect,useRef,useState,type PointerEvent as ReactPointerEvent} from 'react';

type Viewer = HTMLElement & {cameraOrbit:string;cameraTarget:string;fieldOfView:string;zoom:(steps:number)=>void;jumpCameraToGoal:()=>void;getCameraOrbit:()=>{theta:number;phi:number;radius:number}};
const initialOrbit='37deg 56deg 106%';
const initialFov='30deg';
const initialTarget='auto auto auto';
const frames=12;
const frameSrc=(n:number)=>'/brand/turntable/'+String(n).padStart(2,'0')+'.webp';
const wrap=(n:number)=>(n%frames+frames)%frames;
const clampZoom=(n:number)=>Math.max(1,Math.min(1.8,n));

function ControlIcon({kind}:{kind:'cube'|'plus'|'minus'|'reset'|'left'|'right'}){
 return <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
 {kind==='cube'?<><path d="m12 3 8 4.7v8.6L12 21l-8-4.7V7.7L12 3zm0 9L4 7.7m8 4.3 8-4.3m-8 4.3v9"/></>:kind==='plus'?<path d="M12 5v14M5 12h14"/>:kind==='minus'?<path d="M5 12h14"/>:kind==='left'?<><path d="m9 7-5 5 5 5"/><path d="M4 12h14"/></>:kind==='right'?<><path d="m15 7 5 5-5 5"/><path d="M20 12H6"/></>:<><path d="M4 11a8 8 0 1 1 2.3 5.8M4 5v6h6"/></>}
 </svg>
}

export default function HeroModel({lang}:{lang:'en'|'bn'}){
 const t=(en:string,bn:string)=>lang==='en'?en:bn;
 const alt=t('Illustrative three-dimensional rural land parcels, house and record; not an actual surveyed plot.','গ্রামীণ জমি, বাড়ি ও রেকর্ডের ধারণামূলক ত্রিমাত্রিক মডেল; বাস্তব জরিপের দাগ নয়।');
 const mount=useRef<HTMLDivElement>(null), viewer=useRef<Viewer|null>(null);
 const [activated,setActivated]=useState(false);
 const [status,setStatus]=useState<'idle'|'loading'|'ready'|'turntable'|'error'>('idle');
 const [attempt,setAttempt]=useState(0);
 const [frame,setFrame]=useState(0),[fallbackZoom,setFallbackZoom]=useState(1);
 const [framesReady,setFramesReady]=useState(false);
 const pointers=useRef(new Map<number,{x:number;y:number}>());
 const gesture=useRef({frame:0,x:0,distance:0,zoom:1});
 const fallback=status==='turntable';
 const ready=status==='ready'||fallback;
 useEffect(()=>{
  if(!fallback)return;
  let alive=true;
  const images=Array.from({length:frames},(_,i)=>{const im=new Image();im.src=frameSrc(i);return im});
  images[0].decode().then(()=>{if(alive)setFramesReady(true)}).catch(()=>{if(alive)setStatus('error')});
  return()=>{alive=false};
 },[fallback]);
 // Do not download the 3D runtime and geometry automatically on low-end or touch-only devices.
 useEffect(()=>{
  const net=(navigator as Navigator & {connection?:{saveData?:boolean;effectiveType?:string};deviceMemory?:number});
  if(matchMedia('(pointer: fine)').matches && !net.connection?.saveData && !['slow-2g','2g','3g'].includes(net.connection?.effectiveType||'') && (net.deviceMemory===undefined||net.deviceMemory>=4)){
    const id=window.setTimeout(()=>setActivated(true),450);return ()=>clearTimeout(id)
  }
 },[]);
 useEffect(()=>{
  if(!activated||!mount.current)return;
  let stopped=false, el:Viewer|null=null;setStatus('loading');
  // Avoid initializing a WebGL renderer if the browser has no WebGL2 support.
  try{
   const canvas=document.createElement('canvas');const context=canvas.getContext('webgl2');
   if(!context){setStatus('turntable');return}
   context.getExtension('WEBGL_lose_context')?.loseContext();
  }catch{setStatus('turntable');return}
  const deadline=window.setTimeout(()=>{if(!stopped){el?.remove();viewer.current=null;setStatus('turntable');stopped=true}},20000);
  (async()=>{
    try{
      if(!customElements.get('model-viewer')) await import('@google/model-viewer');
      if(stopped||!mount.current)return;
      const element=document.createElement('model-viewer') as Viewer;el=element;
      const attributes:Record<string,string>={
        src:'/brand/property-model.glb',alt:'Illustrative land parcel model. Not survey data.',
        'camera-controls':'','touch-action':'pan-y','interaction-prompt':'none',
        'camera-orbit':initialOrbit,'camera-target':initialTarget,'field-of-view':initialFov,
        'min-camera-orbit':'auto 18deg 55%','max-camera-orbit':'auto 86deg 180%',
        'min-field-of-view':'18deg','max-field-of-view':'42deg','disable-tap':'',
        'shadow-intensity':'1.05','shadow-softness':'0.8','exposure':'1.05',
        'environment-image':'neutral','loading':'eager','reveal':'auto'
      };
      for(const [key,value] of Object.entries(attributes))element.setAttribute(key,value);
      element.addEventListener('load',()=>{if(!stopped){clearTimeout(deadline);setStatus('ready')}});
      element.addEventListener('error',()=>{if(!stopped){clearTimeout(deadline);element.remove();viewer.current=null;setStatus('turntable')}});
      viewer.current=element;mount.current.replaceChildren(element);
    }catch{if(!stopped){clearTimeout(deadline);setStatus('turntable')}}
  })();
  return ()=>{stopped=true;clearTimeout(deadline);el?.remove();if(viewer.current===el)viewer.current=null};
 },[activated,attempt]);
 useEffect(()=>{viewer.current?.setAttribute('alt',alt)},[alt,status]);
 function reset(){if(fallback){setFrame(0);setFallbackZoom(1);return}const el=viewer.current;if(!el)return;el.cameraOrbit=initialOrbit;el.cameraTarget=initialTarget;el.fieldOfView=initialFov;el.jumpCameraToGoal()}
 function rotate(degrees:number){if(fallback){setFrame(n=>wrap(n+(degrees>0?1:-1)));return}const el=viewer.current;if(!el)return;const {theta,phi,radius}=el.getCameraOrbit();el.cameraOrbit=`${theta+degrees*Math.PI/180}rad ${phi}rad ${radius}m`;el.jumpCameraToGoal()}
 function zoom(amount:number){if(fallback){setFallbackZoom(n=>clampZoom(n+amount*.12));return}viewer.current?.zoom(amount)}
 function pointerDown(e:ReactPointerEvent<HTMLDivElement>){
  e.currentTarget.setPointerCapture(e.pointerId);
  pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
  const pts=[...pointers.current.values()];
  gesture.current={frame,x:e.clientX,distance:pts.length===2?Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y):0,zoom:fallbackZoom};
 }
 function pointerMove(e:ReactPointerEvent<HTMLDivElement>){
  if(!pointers.current.has(e.pointerId))return;
  pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
  const pts=[...pointers.current.values()],g=gesture.current;
  if(pts.length===2&&g.distance>0){setFallbackZoom(clampZoom(g.zoom*Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y)/g.distance));return}
  if(pts.length===1)setFrame(wrap(g.frame+Math.round((g.x-e.clientX)/Math.max(25,e.currentTarget.clientWidth/frames))));
 }
 function pointerUp(e:ReactPointerEvent<HTMLDivElement>){pointers.current.delete(e.pointerId);const p=[...pointers.current.values()][0];if(p)gesture.current={frame,x:p.x,distance:0,zoom:fallbackZoom}}
 function start(){if(activated){setFramesReady(false);setAttempt(x=>x+1)}else setActivated(true)}
 return <figure className="hero-visual hero-property-art interactive-property-art">
  <div className={'property-model-stage '+(status==='ready'?'is-ready':fallback&&framesReady?'is-turntable-ready':'')} data-model-status={status}>
   <img className="property-model-poster" src="/brand/property-model.webp" srcSet="/brand/property-model-mobile.webp 720w, /brand/property-model.webp 1320w" sizes="(max-width: 639px) 92vw, (max-width: 839px) 75vw, 560px" width="1320" height="940" fetchPriority="high" decoding="async" alt={alt} aria-hidden={ready&&(!fallback||framesReady)}/>
   <div className="property-model-mount" ref={mount}/>
   {fallback&&<div className="model-turntable" role="img" aria-label={alt+' '+t('Drag or use the controls to rotate.','ঘোরাতে টানুন বা নিয়ন্ত্রণ ব্যবহার করুন।')} tabIndex={0} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={pointerUp} onKeyDown={e=>{if(e.key==='ArrowLeft'){e.preventDefault();rotate(-45)}else if(e.key==='ArrowRight'){e.preventDefault();rotate(45)}else if(e.key==='+'||e.key==='='){e.preventDefault();zoom(2)}else if(e.key==='-'){e.preventDefault();zoom(-2)}}}>
    {framesReady&&Array.from({length:frames},(_,i)=><img key={i} className="turntable-frame" src={frameSrc(i)} alt="" draggable={false} decoding="async" style={{visibility:i===frame?'visible':'hidden',transform:'scale('+fallbackZoom+')'}}/>)}
   </div>}
   {ready?<div className="model-controls" role="group" aria-label={t('3D model controls','ত্রিমাত্রিক মডেল নিয়ন্ত্রণ')}>
    <button type="button" onClick={()=>rotate(-45)} aria-label={t('Rotate left','বামে ঘোরান')} title={t('Rotate left','বামে ঘোরান')}><ControlIcon kind="left"/></button>
    <button type="button" onClick={()=>rotate(45)} aria-label={t('Rotate right','ডানে ঘোরান')} title={t('Rotate right','ডানে ঘোরান')}><ControlIcon kind="right"/></button>
    <button type="button" onClick={()=>zoom(2)} aria-label={t('Zoom in','বড় করুন')} title={t('Zoom in','বড় করুন')}><ControlIcon kind="plus"/></button>
    <button type="button" onClick={()=>zoom(-2)} aria-label={t('Zoom out','ছোট করুন')} title={t('Zoom out','ছোট করুন')}><ControlIcon kind="minus"/></button>
    <button type="button" onClick={reset} aria-label={t('Reset view','আগের দৃশ্যে ফিরুন')} title={t('Reset view','আগের দৃশ্যে ফিরুন')}><ControlIcon kind="reset"/></button>
   </div>:status==='loading'?<span className="model-activate model-loading" role="status"><ControlIcon kind="cube"/><span className="model-spinner" aria-hidden="true"/><span className="sr-only">{t('Loading interactive model','ত্রিমাত্রিক মডেল লোড হচ্ছে')}</span></span>:<button type="button" className="model-activate" onClick={start} title={status==='error'?t('Retry 3D model','আবার চেষ্টা করুন'):t('Explore interactive 3D model','ত্রিমাত্রিক মডেল দেখুন')} aria-label={status==='error'?t('Retry 3D model','আবার চেষ্টা করুন'):t('Explore interactive 3D model','ত্রিমাত্রিক মডেল দেখুন')}><ControlIcon kind="cube"/><span>3D</span></button>}
   {status==='error'&&<span className="sr-only" role="status">{t('Interactive 3D is unavailable. Showing the static model.','ত্রিমাত্রিক মডেল উপলব্ধ নয়। স্থির ছবি দেখানো হচ্ছে।')}</span>}
  </div>
 </figure>
}

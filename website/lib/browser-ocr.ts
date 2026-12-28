import {addOcrLines,finishOcrDocument,newOcrDocument,tsvLines,type OcrDocument,type OcrWord} from './ocr-fields';
import type {Worker as OcrWorker} from 'tesseract.js';
export type OcrProgress={stage:'preparing'|'loading'|'reading'|'finishing';progress:number;page:number;pages:number};
export type BrowserOcrResult={document:OcrDocument;sourceImages:string[];found:number};
export const MAX_FILE=8*1024*1024;
const MAX_PIXELS=12_000_000, RENDER_PIXELS=4_500_000, MAX_EDGE=2200;
function fail(code:string):never{throw new Error(code)}
export type DocumentMime='image/png'|'image/jpeg'|'application/pdf';
/** Validate actual magic bytes and raster dimensions before decoding. */
export function identifyDocument(bytes:Uint8Array,declared?:string):DocumentMime{
 if(bytes.length>MAX_FILE)fail('size');
 let kind:DocumentMime;
 const png=[137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v);
 const jpg=bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
 const pdf=[37,80,68,70,45].every((v,i)=>bytes[i]===v);
 if(png)kind='image/png';else if(jpg)kind='image/jpeg';else if(pdf)kind='application/pdf';else fail('type');
 if(declared&&declared!==kind&&declared!=='application/octet-stream')fail('type');
 if(kind==='image/png'){
  if(bytes.length<24||String.fromCharCode(...bytes.slice(12,16))!=='IHDR')fail('ocrRead');
  const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);validPixels(d.getUint32(16),d.getUint32(20));
 }
 if(kind==='image/jpeg'){
  let p=2,found=false;
  while(p+4<bytes.length){
   if(bytes[p++]!==255)fail('ocrRead');while(bytes[p]===255)p++;
   const marker=bytes[p++];
   if(marker===0xd8||marker===0x01||(marker>=0xd0&&marker<=0xd7))continue;
   if(marker===0xda||marker===0xd9)break;
   const n=(bytes[p]<<8)|bytes[p+1];if(n<2||p+n>bytes.length)fail('ocrRead');
   if([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(marker)){
    if(n<7)fail('ocrRead');validPixels((bytes[p+5]<<8)|bytes[p+6],(bytes[p+3]<<8)|bytes[p+4]);found=true;break;
   }p+=n;
  }
  if(!found)fail('ocrRead');
 }
 return kind;
}
function validPixels(w:number,h:number){if(!Number.isFinite(w*h)||w<1||h<1||w*h>MAX_PIXELS)fail('imageSize')}
function canvasFor(w:number,h:number){
 const scale=Math.min(1,MAX_EDGE/Math.max(w,h),Math.sqrt(RENDER_PIXELS/(w*h)));
 const c=document.createElement('canvas');c.width=Math.max(1,Math.floor(w*scale));c.height=Math.max(1,Math.floor(h*scale));return c;
}
function ctx(c:HTMLCanvasElement){const context=c.getContext('2d',{alpha:false});if(!context)fail('ocrRead');context.fillStyle='white';context.fillRect(0,0,c.width,c.height);return context}
function preview(canvas:HTMLCanvasElement){
 const scale=Math.min(1,1000/Math.max(canvas.width,canvas.height));const c=document.createElement('canvas');c.width=Math.max(1,Math.round(canvas.width*scale));c.height=Math.max(1,Math.round(canvas.height*scale));ctx(c).drawImage(canvas,0,0,c.width,c.height);const result=c.toDataURL('image/jpeg',.7);c.width=c.height=1;return result;
}
function makeCrop(c:HTMLCanvasElement,words:OcrWord[]){
 const x=Math.max(0,Math.floor(Math.min(...words.map(w=>w.x))-4));const y=Math.max(0,Math.floor(Math.min(...words.map(w=>w.y))-4));
 const w=Math.min(c.width,Math.ceil(Math.max(...words.map(w=>w.x+w.w))+4))-x,h=Math.min(c.height,Math.ceil(Math.max(...words.map(w=>w.y+w.h))+4))-y;
 if(w<1||h<1)return;
 const scale=Math.min(1,430/w,120/h),out=document.createElement('canvas');out.width=Math.max(1,Math.round(w*scale));out.height=Math.max(1,Math.round(h*scale));
 ctx(out).drawImage(c,x,y,w,h,0,0,out.width,out.height);const result=out.toDataURL('image/jpeg',.74);out.width=out.height=1;return result;
}
async function rasterFile(file:File){
 if(typeof createImageBitmap==='function'){
  try{const bitmap=await createImageBitmap(file);try{validPixels(bitmap.width,bitmap.height);const c=canvasFor(bitmap.width,bitmap.height);ctx(c).drawImage(bitmap,0,0,c.width,c.height);return c;}finally{bitmap.close()}}catch(e){if(e instanceof Error&&e.message==='imageSize')throw e;}
 }
 // Compatibility fallback for older mobile browsers, after header validation.
 const url=URL.createObjectURL(file);try{
  const im=new Image();await new Promise<void>((resolve,reject)=>{im.onload=()=>resolve();im.onerror=()=>reject(new Error('ocrRead'));im.src=url});
  validPixels(im.naturalWidth,im.naturalHeight);const c=canvasFor(im.naturalWidth,im.naturalHeight);ctx(c).drawImage(im,0,0,c.width,c.height);return c;
 }finally{URL.revokeObjectURL(url)}
}
type PdfDoc=import('pdfjs-dist').PDFDocumentProxy;
export async function readDocumentLocally(file:File,onProgress:(p:OcrProgress)=>void,signal?:AbortSignal):Promise<BrowserOcrResult>{
 if(typeof window==='undefined'||typeof WebAssembly==='undefined'||typeof Worker==='undefined')fail('ocrUnsupported');
 const own=new AbortController();let timeout=false,worker:OcrWorker|undefined,pdf:PdfDoc|undefined,loading:import('pdfjs-dist').PDFDocumentLoadingTask|undefined;
 const timeoutId=setTimeout(()=>{timeout=true;own.abort()},240000);
 const forward=()=>own.abort();if(signal?.aborted)own.abort();signal?.addEventListener('abort',forward,{once:true});
 let abortReject:(e:Error)=>void=()=>{};
 const aborted=new Promise<never>((_,reject)=>{abortReject=reject});aborted.catch(()=>{});
 const onAbort=()=>{abortReject(new Error(timeout?'ocrTimeout':'cancelled'));if(worker)void worker.terminate().catch(()=>{});if(loading)void loading.destroy().catch(()=>{});};
 own.signal.addEventListener('abort',onAbort,{once:true});
 const guard=<T>(promise:Promise<T>)=>{if(own.signal.aborted)fail(timeout?'ocrTimeout':'cancelled');return Promise.race([promise,aborted]);};
 const origin=window.location.origin,asset=origin+'/ocr-assets';
 let pages=1,currentPage=1,found=0,documentResult=newOcrDocument();const sourceImages:string[]=[];
 const progress=(stage:OcrProgress['stage'],fraction=0)=>onProgress({stage,progress:Math.max(0,Math.min(1,fraction)),page:currentPage,pages});
 try{
  progress('preparing');
  const bytes=new Uint8Array(await guard(file.arrayBuffer()));const mime=identifyDocument(bytes,file.type);
  if(mime==='application/pdf'){
   const lib=await guard(import('pdfjs-dist/legacy/build/pdf.mjs'));
   lib.GlobalWorkerOptions.workerSrc=asset+'/pdf/pdf.worker.min.mjs';
   lib.GlobalWorkerOptions.rendererSrc=asset+'/pdf/pdf.renderer.min.mjs';
   loading=lib.getDocument({data:bytes,cMapUrl:asset+'/pdf/cmaps/',cMapPacked:true,standardFontDataUrl:asset+'/pdf/standard_fonts/',wasmUrl:asset+'/pdf/wasm/',iccUrl:asset+'/pdf/iccs/',enableXfa:false,useSystemFonts:true,stopAtErrors:true,disableWorkerRendering:true,maxImageSize:MAX_PIXELS,canvasMaxAreaInBytes:72000000});
   pdf=await guard(loading.promise);pages=pdf.numPages;if(pages<1||pages>3)fail('pdfPages');
  }
  progress('loading');
  const tesseract=await guard(import('tesseract.js'));
  const creating=tesseract.createWorker(['ben','eng'],tesseract.OEM.LSTM_ONLY,{
   workerPath:asset+'/worker.min.js',corePath:asset+'/core/',langPath:asset+'/lang',workerBlobURL:false,cacheMethod:'none',gzip:true,
   logger:m=>{if(!own.signal.aborted)progress(m.status==='recognizing text'?'reading':'loading',m.progress||0)}
  }).then(w=>{if(own.signal.aborted){void w.terminate().catch(()=>{});fail(timeout?'ocrTimeout':'cancelled')}worker=w;return w});
  worker=await guard(creating);await guard(worker.setParameters({tessedit_pageseg_mode:tesseract.PSM.SINGLE_BLOCK,preserve_interword_spaces:'1',user_defined_dpi:'200'}));
  for(currentPage=1;currentPage<=pages;currentPage++){
   let c:HTMLCanvasElement|undefined;
   try{
    if(pdf){
     const page=await guard(pdf.getPage(currentPage));try{
      const base=page.getViewport({scale:1});if(!Number.isFinite(base.width*base.height)||base.width<=0||base.height<=0||base.width>10000||base.height>10000)fail('ocrRead');
      const scale=Math.min(2.5,MAX_EDGE/Math.max(base.width,base.height),Math.sqrt(RENDER_PIXELS/(base.width*base.height)));
      const viewport=page.getViewport({scale});c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(viewport.width));c.height=Math.max(1,Math.ceil(viewport.height));const context=ctx(c);
      const renderTask=page.render({canvas:c,canvasContext:context,viewport,annotationMode:0});await guard(renderTask.promise);
     }finally{page.cleanup()}
    }else c=await guard(rasterFile(file));
    sourceImages.push(preview(c));progress('reading');
    const result=await guard(worker.recognize(c,{}, {text:true,tsv:true}));
    found+=addOcrLines(documentResult,tsvLines(result.data.tsv||''),words=>makeCrop(c!,words));
   }finally{if(c)c.width=c.height=1;}
  }
  currentPage=pages;progress('finishing',1);
  return {document:finishOcrDocument(documentResult),sourceImages,found};
 }catch(e){
  if(own.signal.aborted)fail(timeout?'ocrTimeout':'cancelled');
  const code=e instanceof Error?e.message:'';
  if(['size','type','imageSize','pdfPages','ocrUnsupported'].includes(code))fail(code);
  return fail('ocrRead');
 }finally{
  clearTimeout(timeoutId);own.signal.removeEventListener('abort',onAbort);signal?.removeEventListener('abort',forward);
  if(worker)await worker.terminate().catch(()=>{});
  if(loading)await loading.destroy().catch(()=>{});
 }
}

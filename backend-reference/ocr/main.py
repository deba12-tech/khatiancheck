"""Bounded, in-memory OCR. Layout heuristics are deliberately conservative."""
import base64
import csv
import io
import re
import subprocess
from threading import BoundedSemaphore
from fastapi import FastAPI, Request, HTTPException
from fastapi.responses import JSONResponse
from PIL import Image, ImageOps, UnidentifiedImageError
import fitz
from starlette.concurrency import run_in_threadpool

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
MAX_BYTES = 8 * 1024 * 1024
MAX_PIXELS = 12_000_000
Image.MAX_IMAGE_PIXELS = MAX_PIXELS
SLOTS = BoundedSemaphore(2)
BN = str.maketrans("০১২৩৪৫৬৭৮৯", "0123456789")
LABELS = {
    "khatian": r"(?:khatian(?:\s*(?:no\.?|number))?|খতিয়ান(?:\s*নম্বর)?|খতিয়ান(?:\s*নম্বর)?)",
    "dag": r"(?:dag(?:\s*(?:no\.?|number))?|plot\s*(?:no\.?|number)|দাগ(?:\s*নম্বর)?)",
    "plotArea": r"(?:total\s*(?:plot\s*)?area|plot\s*area|মোট\s*জমি|দাগের\s*পরিমাণ)",
    "recordedArea": r"(?:recorded\s*area|owner\s*area|রেকর্ডকৃত\s*জমি|অংশের\s*পরিমাণ)",
    "share": r"(?:owner\s*share|share|মালিকের\s*অংশ|অংশ)",
}
PATTERNS = {k: re.compile(r"(?<!\w)" + v + r"\s*[:=\-]?\s*([0-9০-৯]+(?:[./][0-9০-৯]+)?%?)", re.I) for k,v in LABELS.items()}

def missing():
    return {"value": "", "confidence": 0}
def blank_plot():
    return {"dag": missing(), "plotArea": missing(), "shares": [{"share": missing(), "recordedArea": missing()}]}

def pages(body, mime):
    if mime == "application/pdf" and body.startswith(b"%PDF-"):
        with fitz.open(stream=body, filetype="pdf") as doc:
            if not 1 <= len(doc) <= 3 or doc.needs_pass:
                raise ValueError("Unsupported PDF")
            for page in doc:
                size = page.rect
                if not 0 < size.width < 10000 or not 0 < size.height < 10000:
                    raise ValueError("Invalid page")
                scale = min(2.5, (MAX_PIXELS / (size.width * size.height)) ** 0.5, 2200/max(size.width,size.height))
                pix = page.get_pixmap(matrix=fitz.Matrix(scale, scale), alpha=False)
                yield Image.frombytes("RGB", (pix.width, pix.height), pix.samples)
    elif (mime == "image/jpeg" and body.startswith(b"\xff\xd8\xff")) or (mime == "image/png" and body.startswith(b"\x89PNG\r\n\x1a\n")):
        with Image.open(io.BytesIO(body)) as image:
            if image.width*image.height>MAX_PIXELS or image.format != ("JPEG" if mime=="image/jpeg" else "PNG"):
                raise ValueError("Unsupported image")
            im=ImageOps.exif_transpose(image).convert("RGB")
            im.thumbnail((2400,2400))
            yield im
    else:
        raise ValueError("Unsupported type")

def get_lines(im):
    buf=io.BytesIO()
    im.save(buf, format="PNG")
    installed=subprocess.run(["tesseract","--list-langs"],capture_output=True,text=True,timeout=5,check=True).stdout.splitlines()
    lang="ben+eng" if "ben" in installed else "eng"
    result=subprocess.run(["tesseract","stdin","stdout","-l",lang,"--psm","6","tsv"],input=buf.getvalue(),capture_output=True,timeout=16,check=True)
    lines={}
    for row in csv.DictReader(io.StringIO(result.stdout.decode("utf-8",errors="replace")),delimiter="\t"):
        if not row.get("text","").strip():continue
        key=tuple(row.get(k) for k in ("page_num","block_num","par_num","line_num"))
        try:
            x,y,w,h=(int(row[k]) for k in ("left","top","width","height"))
            conf=float(row["conf"])
        except (ValueError,KeyError):continue
        lines.setdefault(key,[]).append((row["text"],x,y,w,h,conf))
    return lines.values()

def field(im, words, match):
    # Crop only the label/value span, not the full source page.
    offsets=[];cursor=0
    for word in words:
        offsets.append((cursor,cursor+len(word[0]),word))
        cursor+=len(word[0])+1
    selected=[w for start,end,w in offsets if start<match.end() and end>match.start()]
    if not selected:selected=words
    x1=max(0,min(w[1] for w in selected)-3)
    y1=max(0,min(w[2] for w in selected)-3)
    x2=min(im.width,max(w[1]+w[3] for w in selected)+3)
    y2=min(im.height,max(w[2]+w[4] for w in selected)+3)
    value=match.group(1).translate(BN)
    c=max(0,min(100,min(w[-1] for w in selected)))
    cropped=im.crop((x1,y1,x2,y2));cropped.thumbnail((430,120))
    buf=io.BytesIO();cropped.save(buf,format="JPEG",quality=72)
    return {"value":value,"confidence":round(c,1),"crop":"data:image/jpeg;base64,"+base64.b64encode(buf.getvalue()).decode("ascii")}

def extract(body,mime):
    result={"khatian":missing(),"plots":[]}
    current=None
    for im in pages(body,mime):
        try:
            for words in get_lines(im):
                line=" ".join(w[0] for w in words)
                found=sorted(((m.start(),key,m) for key,p in PATTERNS.items() for m in p.finditer(line)),key=lambda x:x[0])
                for _,key,m in found:
                    f=field(im,words,m)
                    if key=="khatian":
                        if not result["khatian"]["value"]:result["khatian"]=f
                        continue
                    if key=="dag" or current is None:
                        if len(result["plots"])>=50:continue
                        current=blank_plot()
                        result["plots"].append(current)
                    if key in ("dag","plotArea"):current[key]=f
                    else:
                        share=current["shares"][-1]
                        if share[key]["value"]:
                            if len(current["shares"])>=100:continue
                            share={"share":missing(),"recordedArea":missing()}
                            current["shares"].append(share)
                        share[key]=f
        finally:
            im.close()
    if not result["plots"]:result["plots"]=[blank_plot()]
    return result

@app.get("/health")
def health():
    return {"status":"ok"}

@app.post("/ocr")
async def ocr(request:Request):
    mime=request.headers.get("content-type","").split(";")[0]
    if mime not in ("application/pdf","image/png","image/jpeg"):
        raise HTTPException(status_code=415,detail="Unsupported type")
    if not SLOTS.acquire(blocking=False):
        raise HTTPException(status_code=429,detail="OCR busy")
    try:
        buffer=bytearray()
        async for chunk in request.stream():
            if len(buffer)+len(chunk)>MAX_BYTES:raise HTTPException(status_code=413,detail="Too large")
            buffer.extend(chunk)
        try:
            data=await run_in_threadpool(extract,bytes(buffer),mime)
            return JSONResponse(data,headers={"Cache-Control":"no-store"})
        except (ValueError,UnidentifiedImageError,Image.DecompressionBombError,subprocess.SubprocessError,RuntimeError,fitz.FileDataError):
            raise HTTPException(status_code=422,detail="Unable to read document")
        finally:
            buffer.clear()
    finally:
        SLOTS.release()

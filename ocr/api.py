"""CareCanvas local demonstration API. Run from the original OCR project."""
import os
from pathlib import Path
from io import BytesIO
from threading import Lock
from getpass import getpass
from dotenv import load_dotenv
from fastapi import FastAPI, UploadFile, File, HTTPException, Form, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from starlette.middleware.trustedhost import TrustedHostMiddleware
from PIL import Image

ROOT = Path(__file__).resolve().parent
load_dotenv(ROOT.parent / ".env", interpolate=False)
load_dotenv(ROOT / ".env", interpolate=False)
import hybrid
import ocr_pipeline

if not hasattr(hybrid, 'layout') or not hasattr(hybrid, 'display'):
    raise SystemExit("Use the updated hybrid.py that supports --preview.")

app = FastAPI(title="CareCanvas OCR", version="2.0", description="Local prototype. Fictional images only for Gemini. All results require review.")
origins = [f"http://{host}:{port}" for host in ("localhost","127.0.0.1") for port in (5173,3000,8000)]
origins.extend(x.strip() for x in os.getenv("FRONTEND_ORIGINS","").split(",") if x.strip() and x.strip()!="*")
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_methods=["GET","POST"], allow_headers=["Content-Type"])
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["localhost","127.0.0.1","testserver"])
lock = Lock()
LIMIT = 10 * 1024 * 1024


@app.middleware("http")
async def protect(request: Request, call_next):
    if request.method == "POST":
        if request.headers.get("origin") not in [None,*origins]:
            return JSONResponse({"detail":"Origin not allowed."},403)
        length = request.headers.get("content-length","")
        if not length.isdigit():
            return JSONResponse({"detail":"Content-Length required."},411)
        if int(length) > LIMIT + 65536:
            return JSONResponse({"detail":"Upload a file up to 10 MiB."},413)
    response = await call_next(request)
    response.headers["Cache-Control"] = "no-store"
    return response


@app.get("/", include_in_schema=False)
def home():
    return FileResponse(ROOT/"review.html")


@app.get("/health")
def health():
    return {"status":"ok","gemini_configured":bool(os.getenv("GEMINI_API_KEY","").strip()),
            "model":hybrid.MODEL,"device":"cpu","busy":lock.locked()}


def process(file, use_cloud=False):
    if not lock.acquire(blocking=False):
        raise HTTPException(503,"Another scan is running. Try again shortly.")
    try:
        data = file.file.read(LIMIT+1)
        if len(data)>LIMIT:
            raise HTTPException(413,"File exceeds 10 MiB.")
        try:
            with Image.open(BytesIO(data)) as img:
                if img.format not in ('PNG','JPEG','WEBP','BMP') or getattr(img,'is_animated',False):
                    raise HTTPException(415,"Select a single PNG, JPG, BMP or WebP image.")
                if img.width*img.height > 25_000_000:
                    raise HTTPException(413,"Resize the image to 25 megapixels or less.")
                img.verify()
            photo=hybrid.clean_image(BytesIO(data))
        except HTTPException:
            raise
        except (ValueError,OSError,SyntaxError,Image.DecompressionBombError,OverflowError):
            raise HTTPException(415,"Could not read this image. Try a valid JPG or PNG.") from None
        try:
            doc=ocr_pipeline.transcribe(BytesIO(photo))
        except Exception:
            raise HTTPException(503,"EasyOCR failed. Check the model installation using Run.cmd.") from None
        if not use_cloud:
            return dict(doc,playback_allowed=False,playback_payload=None)
        try:
            result=hybrid.request_draft(photo, hybrid.layout(doc), os.environ['GEMINI_API_KEY'].strip())
            return hybrid.structure(result,doc)
        except RuntimeError as exc:
            msg=str(exc)
            if msg.startswith('Gemini HTTP 429'):
                raise HTTPException(429,"Gemini quota or rate limit reached.") from None
            if msg.startswith(('Gemini HTTP 400','Gemini HTTP 403','Gemini HTTP 404')):
                raise HTTPException(502,"Check the server API key, model and Gemini permissions.") from None
            raise HTTPException(502,"Gemini request failed. Check connectivity or use local OCR.") from None
        except Exception:
            raise HTTPException(502,"No usable Gemini draft. Try local OCR or a smaller demo image.") from None
    finally:
        lock.release()


@app.post("/ocr",summary="Local EasyOCR only")
def local_ocr(file: UploadFile=File(...)):
    return process(file)


@app.post("/extract",summary="EasyOCR + Gemini on a fictional demo page")
def extract(file: UploadFile=File(...), fictional_demo: bool=Form(False,description="Confirm fictional data and upload of full image and box coordinates to Google Gemini.")):
    if not fictional_demo:
        raise HTTPException(400,"Confirm a fictional demo page or use /ocr for local processing.")
    if not os.getenv('GEMINI_API_KEY','').strip():
        raise HTTPException(503,"Set GEMINI_API_KEY on the server and restart, or use /ocr.")
    return process(file,True)


if __name__=="__main__":
    import uvicorn
    if not os.getenv('GEMINI_API_KEY','').strip():
        key=getpass('Gemini API key (hidden, Enter for local OCR only): ').strip()
        if key:
            os.environ['GEMINI_API_KEY']=key
    uvicorn.run(app,host="127.0.0.1",port=8000,access_log=False)

# CareCanvas

Accessibility-first medication companion — hackathon prototype. One repository contains the React/Figma interface, Python OCR service and Node.js medicine lookup API. **Not a clinical system. Use fictional test prescriptions only. All outputs are unverified.**

## Quick start (Windows / PowerShell)

Prerequisites: Git, Node.js **22.12+ or 24 LTS**, npm, and 64-bit Python (3.11 or 3.12 recommended if you also want EasyOCR). Python must be available through `py` on Windows or `python3` elsewhere.

Open this repository folder in VS Code. In its terminal:

```powershell
npm ci
npm run setup:python
Copy-Item .env.example .env
```

Alternatively run `powershell -NoProfile -ExecutionPolicy Bypass -File .\\setup.ps1` for all three steps (does not overwrite an existing `.env`).

Open `.env` locally. Set `GEMINI_API_KEY` and, optionally, `SERPER_API_KEY`. Keep `GEMINI_MODEL=gemini-3.5-flash-lite` if it is available to your key; both Gemini calls use this model setting. If your account cannot access it, use an available image-capable Gemini model. DDGS is the fallback if Serper is missing or no suitable results are found. Keys, model availability and free quotas are provider/account dependent. Do not commit keys.

```powershell
npm run dev:all
```

Open **http://127.0.0.1:8443**. Use **Live medicine lookup** in the prototype navigator. Ctrl+C stops the services. Stop previously launched standalone CareCanvas servers if a port is already occupied.

On macOS/Linux: `npm ci`, `npm run setup:python`, `cp .env.example .env`, edit `.env`, then `npm run dev:all`. If the Python executable is named differently set `PYTHON` to its path before setup.

## What to test

1. Choose `ocr/demo.png` (synthetic printed text, not a real prescription) or your own fictional handwritten JPG/PNG.
2. Confirm that the image is fictional and agree to send it to Gemini.
3. Click **Read prescription with Gemini**. Review each line against the image and correct errors.
4. Confirm transcription review, then click **Find medicines**.
5. Check the candidate cards and sources. Web images may be wrong even when the search title looks correct. Only a pharmacist can verify the actual dispensed packet.
6. Test **Use sample** separately to isolate medicine lookup from OCR.

The provided demo is for software testing, not medication instructions.

## How it connects

| Service | Entry point | Local URL |
|---|---|---|
| React/Vite UI | `src/App.tsx`, `src/lookup.tsx` | `http://127.0.0.1:8443` |
| Gemini Vision | `ocr/gemini_only.py` | `http://127.0.0.1:8001` |
| Node medicine lookup | `server/index.mjs`, `server/lookup.mjs` | `http://127.0.0.1:8787` |

Vite proxies `/gemini-ocr` to Python and `/api` to Node. The frontend sends multipart image data to Python, displays its unverified text draft, and forwards reviewed text blocks as JSON to Node. Node extracts literal medicine fields with Gemini (or conservative literal parsing on failure), searches Serper and falls back to DDGS. Candidate cards remain unverified. `ocr/gemini_only.py` and `server/index.mjs` use the root `.env`; `dev:all` launches both with shared environment variables and uses the root `.venv` for Python and DDGS.

Health checks: `http://127.0.0.1:8001/health`, `http://127.0.0.1:8787/api/health`. These show configuration presence, not validity or live quota. OCR Swagger docs: `http://127.0.0.1:8001/docs`.

## Optional local EasyOCR / hybrid mode

The original teammate source, CLI scripts, review page and tests are preserved under `ocr/`. They are **not** required by `dev:all`, which uses direct Gemini Vision. No model weights or real prescription images are included.

To enable the heavier offline tools, use Python 3.11/3.12 and run from the root:

```powershell
.\\.venv\\Scripts\\python.exe -m pip install torch torchvision --index-url https://download.pytorch.org/whl/cpu
.\\.venv\\Scripts\\python.exe -m pip install -r ocr/requirements.txt
cd ocr
..\\.venv\\Scripts\\python.exe api.py
```

On Unix use `.venv/bin/python` and `../.venv/bin/python` respectively. The legacy review API normally runs on port 8000 and is separate from the main UI. It may download EasyOCR weights on first use. See `ocr/README.md` and `ocr/API-Setup.md` for original standalone instructions; those describe a separate `ocr/.venv` if using the old `.cmd` launchers. Do not send real patient data to external services.

## Development and testing

- `npm run test:lookup` — mocked Gemini and Serper lookup tests; no external APIs.
- `npm run test:ocr` — mocked direct image recognition tests; requires Python setup.
- `npm run build` — frontend production bundle only (not a hosted backend).
- `npm run api` / `npm run dev` — individually start Node / React if debugging.
- `.venv/Scripts/python.exe ocr/gemini_only.py` — start only vision on Windows (`.venv/bin/python` on Unix).

The legacy EasyOCR tests require optional dependencies; run from `ocr/` with `python -m unittest test_hybrid test_pipeline`. `test_crop.py` is an interactive experiment, not an automated test.

## Current scope and next tasks

Working in prior live tests: direct Vision OCR, transcription review in the live lookup page, structured extraction, online packet retrieval and candidate cards. The combined repository is a local development merge; retest the complete flow with your own keys.

Not yet implemented: actual pharmacist approval, verified medication scheduling, persistent database, live patient dashboard integration, real scanner flow, Adaption, ElevenLabs. Other Figma screens still use demo data. Do not use the prototype to make treatment decisions or automatically schedule injections or other clinical treatments. Generic/incomplete names and missing strengths/forms can intentionally return no photo.

## Team workflow

Keep secrets in your own `.env`; `.env.example` is the shared template. Never upload `.env`, environments, `node_modules`, real patient images, OCR outputs or backups. Use feature branches and pull requests rather than force-pushing over teammate work. `src/` is UI, `ocr/` is OCR, `server/` is medicine lookup; coordinate changes to the JSON contract in `src/lookupTypes.ts`.

This repo contains no supplied API credentials, no dependency directories and no Git history. The original sample photograph was replaced with a generated fictional test image.

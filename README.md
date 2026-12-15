# CareCanvas

Accessibility-first medication companion — hackathon prototype. One repository contains the React/Figma interface, Python OCR service and Node.js medicine lookup API. **Not a clinical system. Use fictional test prescriptions only. All outputs are unverified.**

## Open the updated flow

Extract this ZIP and open the CareCanvas folder in VS Code. Use Node 22.12+ or Node 24 LTS. To explore the preloaded profiles, animations and prescription reviews without keys, run the following in that folder.

    npm ci
    npm run dev

Open http://127.0.0.1:8443 in a recent browser. The splash lasts about three seconds. The logo returns to the role chooser. Try Patient → Meera Rao → Lunch. Select the medicine for its story, then explicitly confirm it. Check Caregiver → Maya Rao → Meera Rao for history, schedule and contacts. Edit profiles to assign caregivers and a primary contact. All phone numbers in the demo are dummy values.

The pharmacist dashboard opens directly. Review the pending sample or open the same record through Maya's prescription shortcut. Select the daily time periods to set frequency. Check all fields, including the course start date, duration and food instructions. The prototype supports daily courses with up to four time slots and oral tablets, capsules or liquids. Do not force a different regimen into these fields. The original preview and lookup tools remain at http://127.0.0.1:8443/?studio.

## Run the full upload flow

Stop the frontend-only server with Ctrl+C before starting all three services. Uploads use the bundled OCR and lookup APIs. They will show an error if these services are unavailable. There is no simulated fallback for a submitted image.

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

Open **http://127.0.0.1:8443**. Use the document icon after selecting a patient or caregiver. Ctrl+C stops the services. Stop previously launched standalone CareCanvas servers if a port is already occupied.

On macOS/Linux: `npm ci`, `npm run setup:python`, `cp .env.example .env`, edit `.env`, then `npm run dev:all`. If the Python executable is named differently set `PYTHON` to its path before setup.

## Test an upload

1. Select a patient. Open the document icon and choose Upload Prescription. Select ocr/demo.png or another fictional JPG or PNG up to 8 MB. Camera capture depends on the browser and device.
2. Confirm the data is fictional and consent to processing. Upload, check and correct the transcript, then submit for review.
3. Switch roles with the logo. Choose Pharmacist / Doctor, or select an assigned caregiver. Open the pending record. Compare the image, transcript and extracted details. Missing or ambiguous fields need manual review. Online sources and package illustrations are unverified.
4. Save a draft, reject with a reason, or approve after checking the schedule. Approval adds the reviewed medicines to the patient's schedule. A patient cannot approve from the patient screen.

## Local prototype limits

Profiles, schedules, review history and simulated alerts use localStorage. Original uploads use IndexedDB. Use the same browser profile and origin across roles. There is no account authentication, server-side authorization, encrypted health record storage, device sync or background push. Use fictional data only. The browser provides speech synthesis using available voices. Names, free text, prescriber instructions and OCR text stay as entered. Alerts are evaluated while the page is open and on opening for the current day. Browser site-data removal resets the demo.

New screens and local data services live in src/care. The original preview is src/Studio.tsx. The new medicine story reuses StoryFrame and the artwork from src/patient2.tsx and src/art.tsx.

## How it connects

| Service | Entry point | Local URL |
|---|---|---|
| React/Vite UI | `src/App.tsx`, `src/care/api.ts` | `http://127.0.0.1:8443` |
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

## Browser smoke test

Optional. Run npm run build first, then install Python Playwright and Chromium with python -m pip install playwright and python -m playwright install chromium. From the project root run python tests/flow.py. It serves the production bundle on loopback, uses an isolated browser, intercepts both API calls with fictional responses and closes the server afterwards. Set CHROMIUM_PATH to use a local Chromium executable.

## Team workflow

Keep secrets in your own `.env`; `.env.example` is the shared template. Never upload `.env`, environments, `node_modules`, real patient images, OCR outputs or backups. Use feature branches and pull requests rather than force-pushing over teammate work. `src/` is UI, `ocr/` is OCR, `server/` is medicine lookup; coordinate changes to the JSON contract in `src/lookupTypes.ts`.

This repo contains no supplied API credentials, no dependency directories and no Git history. The original sample photograph was replaced with a generated fictional test image.

# CareCanvas local FastAPI server

Copy this ZIP's contents directly into the existing project beside main.py, ocr_pipeline.py, hybrid.py and .venv. Keep your updated hybrid.py with the --preview option. The add-on has no copy of your key, trained weights or real patient data.

Open the original folder in VS Code. In a PowerShell terminal run

    .\StartAPI.cmd

The launcher uses your existing .venv and installs missing server packages on first run. Enter the Gemini key once per session at the hidden prompt, or press Enter for local-only mode. If you prefer, create a local .env beside api.py with GEMINI_API_KEY=your_key on one line. The original .gitignore excludes .env. Keep it private. The shell environment takes precedence. Restart after changes.

Open http://127.0.0.1:8000/ and try demo.png. Check the fictional-data checkbox only to send the full image and coordinates to Google. Local OCR leaves the page on your computer. Use Download JSON to save a response. No permanent server database is created. Keep this server on loopback. It is an unauthenticated development tool. Stop with Ctrl+C.

## Manual launch from PowerShell

    .\.venv\Scripts\python.exe -m pip install -r requirements-api.txt
    .\.venv\Scripts\python.exe api.py

For Linux or macOS with the OCR environment activated, run python -m pip install -r requirements-api.txt then python api.py. If port 8000 is busy, set up .env and run python -m uvicorn api:app --host 127.0.0.1 --port 8001. Add http://127.0.0.1:8001 to FRONTEND_ORIGINS in .env before using a custom port.

## Frontend handoff

GET /health shows key presence, not key validity. GET /docs opens interactive API documentation. POST /ocr returns local OCR text, confidence and boxes. POST /extract requires fictional_demo=true and returns a schema v2 draft with medicines, uncertainties and unassigned_lines. One image per request, up to 10 MiB and 25 megapixels. Use PNG, JPG, WebP or BMP. For a frontend on localhost or 127.0.0.1, ports 3000 and 5173 are already allowed. Additional trusted origins can be listed in FRONTEND_ORIGINS as comma-separated URLs without trailing slashes. The server and frontend should run on the same machine.

    async function scan(file, confirmedFictionalUpload = false) {
      const body = new FormData();
      body.append('file', file);
      if (confirmedFictionalUpload) body.append('fictional_demo', 'true');
      const path = confirmedFictionalUpload ? '/extract' : '/ocr';
      const response = await fetch('http://127.0.0.1:8000' + path, {method: 'POST', body});
      const data = await response.json();
      if (!response.ok) throw new Error(JSON.stringify(data.detail));
      return data;
    }

Obtain explicit confirmation before the external upload. No automatic redaction. Never put the Gemini key in browser code. Render strings as text. For draft display use medicines[i].medicine_name.gemini_candidate alongside raw_ocr and image_transcription. Fields named value remain null pending review. Neither endpoint authorizes playback or produces a verified prescription. Check every row against the source. This add-on does not include database matching, saving corrections or audio. Only fictional samples for the Gemini demo. See https://ai.google.dev/gemini-api/terms.

If you see HTTP 503, check the key, wait for the current scan, or verify that Run.cmd still works. HTTP 502 means Gemini did not produce a usable draft. Check the model, permissions or network. HTTP 429 indicates rate limits. Try /ocr locally while troubleshooting.

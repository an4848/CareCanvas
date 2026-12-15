# CareCanvas update for the CareCanvas_Updated project

## Install on Windows

Stop the old process with Ctrl+C. Keep your existing project, .env and .venv. Download CareCanvas_Patch.zip into Downloads. In PowerShell run the following commands. The second command replaces the listed files, so back up any edits you made to those files first.

```powershell
Set-Location "$HOME\Downloads\CareCanvas_Updated\CareCanvas"
Expand-Archive -LiteralPath "$HOME\Downloads\CareCanvas_Patch.zip" -DestinationPath . -Force
Test-Path .\src\care\Packet.tsx
npm run dev:all
```

The path check should return True. No new dependencies or API accounts are needed. Use the same address and browser profile as before to retain your data. Open http://127.0.0.1:8443 and press Ctrl+F5. The old design preview is still at /?studio. Use the normal app for the approval flow.

## API setup

If the app already ran with both keys, keep them. If you only ran the frontend, stop it and run the following from the folder containing package.json.

```powershell
if (!(Test-Path .\.venv\Scripts\python.exe)) { npm run setup:python }
if (!(Test-Path .\.env)) { Copy-Item .env.example .env }
notepad .env
```

Set GEMINI_API_KEY using https://aistudio.google.com/apikey for vision and structured extraction. Keep GEMINI_ENABLED=true and the working GEMINI_MODEL from your setup. If Gemini reports a model error, choose a model with image input and structured output available to your key. Set SERPER_API_KEY from https://serper.dev/ and SERPER_ENABLED=true for the preferred image provider. DDGS is the existing fallback. No extra image API or database is required. Never put keys in React code or share .env. Save the file and restart with npm run dev:all.

In a second PowerShell terminal check both services.

```powershell
Invoke-RestMethod http://127.0.0.1:8001/health
Invoke-RestMethod http://127.0.0.1:8787/api/health
```

Check gemini_configured on both and images_configured on the Node response if using Serper. These flags indicate configuration only. They cannot validate keys, provider availability, model access or remaining quota. A 503 during OCR can indicate a missing Gemini key. A proxy connection error usually means one of the two backends is stopped.

## Try an upload

Use fictional, non-identifying test data only. The app sends the full picture and transcript to Gemini and searches medicine identities online. No real patients or clinical decisions. All roles share the same browser data. Role selection and local approval are prototype controls, without authenticated access or cross-device synchronization.

1. Open Patient → Meera Rao → document icon → Upload Prescription. Use a JPG or PNG up to 8 MB. The existing ocr/demo.png gives names and strengths only. Missing information must be reviewed.
2. For a separate fraction test, put the following invented line into an image, or paste it into the editable transcript after uploading a fictional image. Change the date to today's local date. This is synthetic software input only.

   `Tab ExampleLeaf 10 mg; ½ tablet; twice daily; breakfast and dinner; every 12 hours; after food; start 2026-12-15 07:30; for 5 days`

3. Confirm the fictional upload, click Upload, review the transcript, check I checked the transcript and submit. The draft must not appear in the daily schedule yet.
4. Return with the logo. Open Pharmacist / Doctor or the assigned caregiver's prescription inbox. Open the correct patient and check the original image, name, strength, form, quantity, instructions, daily frequency, interval, checked periods, start date/time and duration. A missing date defaults to the current day. A missing start time uses the selected meal windows. Correct every ambiguity. Fill in a reviewer name when required, then approve. Saving a draft or rejecting does not schedule it.
5. Reopen that patient's Breakfast or Dinner screen. The quantity should display as ½. Selecting it uses the chosen voice. ExampleLeaf is fictional, so an unavailable image is expected. For the image search test use the product identities printed on the bundled fictional ocr/demo.png and complete the missing fields as test data. The original labels do not contain a schedule.
6. In browser developer tools open Network and filter for medicines. The new UI posts reviewed OCR lines to /api/medicines/lookup with defer_images enabled. After approval, /api/medicines/images receives the final product name, strength, form, record IDs and status. It receives no patient name or prescription image. A new identity should cause a new search. The Node terminal reports the image provider and candidate count. No manual JSON requests are needed.

## Limits and troubleshooting

- Daily windows default to Breakfast 07:00–09:00, Lunch 11:00–13:00, Snack 15:00–17:00 and Dinner 19:00–21:00. Existing schedules that exactly match the old defaults migrate. Customized times are preserved. Check existing alerts and logs after migration.
- Interval text is editable and can suggest matching periods. Reminders run on the selected daily windows. There is no independent exact-hour alarm. A start time skips earlier periods on day one. Three-position numeric input maps to Breakfast, Lunch and Dinner. Four positions include Snack third. Check the mapping. Mixed quantities need separate reviewed records. Do not approve complex or non-daily courses that do not fit the schedule.
- Enter quantity separately from strength. Supported examples include ½, 1/2 and 0.5. If approval is disabled, check missing fields, positive quantity, selected periods and consistency with daily frequency. Never infer that a real product can be divided from the illustration.
- Search uses a supported name, strength with units and matching form, plus a restricted pharmacy source list. The service reuses successful matches for up to 24 hours. Failed results can retry on reopening after a minute. Images are external, unverified references. A blocked or ambiguous image, missing strength, unsupported presentation or unavailable provider can leave the illustrated fallback. Existing manual medicines keep their illustrations. Avoid using these images to identify medicine.
- This update affects new extractions. Existing drafts are not automatically reprocessed. Use a new fictional upload to test prefill.
- Test commands from the project root are npm run build, npm run test:lookup and npm run test:ocr. The optional python tests/flow.py browser suite requires Playwright and Chromium as described in README.md. Tests simulate external providers.

## Files in the patch

| Area | Files |
| --- | --- |
| Vision prompt | ocr/gemini_only.py |
| Extraction and approved image search | server/index.mjs, server/lookup.mjs |
| UI entry, API and types | src/App.tsx, src/lookupTypes.ts, src/care/api.ts |
| Review, schedule, medicine display and speech | src/care/Review.tsx, src/care/Manage.tsx, src/care/Patient.tsx, src/care/common.tsx, src/care/model.ts, src/care/languages.ts |
| New components | src/care/Packet.tsx, src/care/prefill.ts |
| Tests | server/lookup.test.mjs, tests/flow.py |
| New guide | UPDATE.md |

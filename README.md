# CareCanvas

**[Open the live demo](https://carecanvas-1.onrender.com/)** · [Try the demo](#try-the-demo) · [Run locally](#run-locally) · [Deploy on Render](#deploy-on-render)

CareCanvas turns a prescription into a visual, spoken medicine routine. It is designed for people who find written instructions difficult to follow, including older adults and people with limited reading skills.

A caregiver or reviewer checks the extracted details before they appear in the patient's schedule. The patient can then recognize a medicine by its packet, watch an animation and replay instructions in English, Hindi or Tamil.

> **Hackathon prototype.** Use fictional prescriptions and demo profiles only. OCR can misread handwriting, and online packet images can be incorrect. Do not use this prototype to make treatment decisions.

## Try the demo

If the demo asks you to sign in, use the username `demo` and the password provided by the project team.

### Explore the patient experience

1. Choose **Patient** and open **Meera Rao**.
2. Select **Breakfast**, then **Calcium**.
3. Tap the speaker to hear the reminder. The message depends on the current time and whether the dose has already been recorded.
4. Explore **Lunch**, **Snack** and **Dinner** to see how the day is organized.

### Review a prescription

1. Choose **Caregiver**, select a linked patient and open the prescription upload screen.
2. Capture or upload a fictional JPG or PNG up to 8 MB. Review the consent prompt before sending the image to Gemini.
3. Compare the transcript with the image and correct any recognition errors.
4. Review each medicine's name, strength, quantity, form, frequency, meal timing, food instructions, start date and duration. Missing values appear blank. Enter only details you can verify.
5. Save an incomplete review for later, reject it, or approve the verified schedule. Return to the patient profile in the same browser to see the result.

## How it works

| Stage | What CareCanvas does |
| --- | --- |
| Capture | The React interface accepts camera images and file uploads. |
| Transcription | A Python FastAPI service sends the image to Gemini and returns editable text. |
| Extraction | The Node.js service structures medicine details. A literal text parser provides a fallback if structured extraction fails. |
| Human review | The reviewer compares the draft with the original, corrects fields and approves or rejects the prescription. The app keeps a review history. |
| Visual guidance | Meal cards, packet photos, symbols and animations show the approved routine, including half-tablet quantities. |
| Narration | Adaption selects between constrained scripts. ElevenLabs generates speech when available. The browser can read the selected script if speech generation fails. |
| Tracking | The patient can record a dose as taken or undo a confirmation. The schedule distinguishes upcoming, due, taken and missed doses. |

### What gets stored or shared

- Profiles, schedules and dose records use browser local storage. Images use IndexedDB. Data stays separate across browsers, devices and site addresses.
- The OCR and extraction features send prescription content to Gemini. Optional lookup and voice services receive relevant search terms or narration data.
- Packet photos are visual references. A caregiver can replace a suggested image. The app does not verify a medicine's identity from a photo.
- The demo uses shared access credentials. It has no cross-device patient database or individual clinical accounts.

## Run locally

Use Node.js 24 with npm and Python 3.12 with virtual environment support. Run the following commands from the directory containing `package.json`.

```sh
npm ci
npm run setup:python
```

Create a file named `.env` in the project root. If you have `.env.example`, copy it first. Keep existing keys private and never commit the populated file.

```dotenv
GEMINI_API_KEY=replace_with_your_key
GEMINI_ENABLED=true
```

Then start the frontend and both backend services together.

```sh
npm run dev:all
```

Open [CareCanvas locally](http://127.0.0.1:8443/). Keep ports `8443`, `8787` and `8001` available. The local launcher starts Vite, the Node.js API and the FastAPI transcription service.

### Optional integrations

| Feature | Environment variables |
| --- | --- |
| Gemini model override | `GEMINI_MODEL` |
| Packet image search | `SERPER_ENABLED=true`, `SERPER_API_KEY` |
| Script selection | `ADAPTION_ENABLED=true`, `ADAPTION_API_KEY`, `ADAPTION_MODEL` |
| Voice generation | `ELEVENLABS_ENABLED=true`, `ELEVENLABS_API_KEY`, `ELEVENLABS_MODEL_ID` |
| Voice IDs by language | `ELEVENLABS_VOICE_EN`, `ELEVENLABS_VOICE_HI`, `ELEVENLABS_VOICE_TA` |

Open the [local voice check](http://127.0.0.1:8443/?voicecheck) and select **Test medicine wording** to hear a fictional reminder. A device voice can still read Adaption's selected wording. If ElevenLabs returns HTTP 402, check the account balance and restart the backend after restoring credits.

## Deploy on Render

The included Docker configuration serves the compiled frontend and routes requests to both internal APIs through one public URL.

1. Connect the repository to a **Web Service** in [Render](https://dashboard.render.com/).
2. Choose **Docker**. Set the root directory to the folder containing `package.json` and `Dockerfile`. Leave it blank if both are at the repository root.
3. Use `./Dockerfile` as the Dockerfile path and `/healthz` as the health check path. Leave the Docker command override empty.
4. Add `GEMINI_API_KEY` and a strong `DEMO_PASSWORD` in Render's environment settings. Add optional provider settings as needed. Leave `DDGS_PYTHON` unset so the container uses its own Python installation.
5. Deploy and confirm that `/healthz` returns `ready`. Sign in with username `demo` and the configured password.

## Development checks

| Command | Purpose |
| --- | --- |
| `npm run build` | Build the frontend |
| `npm run test:lookup` | Run medicine lookup tests |
| `node --test server/narration.test.mjs` | Test narration templates, validation and provider fallback |
| `npm run test:ocr` | Run the OCR test script |

## Project structure

| Path | Contents |
| --- | --- |
| `src/care/` | Patient views, caregiver tools, verification forms, scheduling and audio playback |
| `server/` | Medicine lookup, narration, API routes and deployment gateway |
| `ocr/gemini_only.py` | FastAPI prescription transcription service |
| `public/` | Mascot and static assets |
| `Dockerfile` and `vite.render.mjs` | Production container and frontend build configuration |

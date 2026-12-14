# CareCanvas OCR • Local CPU edition

This port of cell 77 reads English text from one or more photos. It runs locally without Colab, Drive, API keys, training data or a GPU. Use fictional or redacted images. The first launch needs internet access for Python packages and EasyOCR detection and recognition weights.

## Windows

1. Install 64-bit Python 3.11 or 3.12 with the Python launcher and VS Code with Microsoft's Python extension.
2. Extract the ZIP. Open the folder containing Run.cmd in VS Code. Choose Terminal → New Terminal.
3. Run `.\Run.cmd` and wait for the file picker. The first installation may take several minutes. Choose one or more JPG, PNG, BMP or WebP images. PDFs need to be exported as images first.
4. Use the same command again, or press F5 after setup. Select the .venv interpreter if prompted.

## Ubuntu

Use Python 3.11 or 3.12. In the project terminal run

```bash
sudo apt install python3-venv python3-tk
python3 -m venv .venv
.venv/bin/python -m pip install --upgrade pip
.venv/bin/python -m pip install torch torchvision --index-url https://download.pytorch.org/whl/cpu
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python main.py
```

To bypass the picker, append one or more quoted file paths to the run command.

## Outputs

Each run creates a separate outputs/scan_... folder. Each page gets a TXT transcript, a JSON record and a numbered PNG. Orange marks lines with minimum box confidence below 0.5. Teal marks the rest. All lines need review. A blank transcript means no text was detected. Page order follows the file chooser. The app preserves full-page text including any identifying details. Delete private files after use and clear any previously committed sensitive data separately.

## Python integration

```python
from ocr_pipeline import transcribe
draft = transcribe("example.jpg")
print(draft["status"])
```

The returned dictionary contains lines, boxes and raw OCR text. The medicine-row flag is a keyword hint. It can miss rows and include unrelated data. Compare against the original page for missing or merged text. This step does not parse or verify medication instructions. Keep it separate from patient playback.

## Troubleshooting

If model loading fails, check access to GitHub release downloads and write access to your user folder. Run again after reconnecting. If Python is missing, check `py -3.11 --version` on Windows. If VS Code cannot import packages, choose the project .venv interpreter. Run `python -m unittest -v` in the activated environment for offline export checks using simulated detections.

For a first trial, select the included fictional demo.png in the file picker.

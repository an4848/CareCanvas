"""Run from VS Code or pass image paths on the command line."""
import sys
import json
from pathlib import Path
from tempfile import mkdtemp


def pick_files():
    try:
        import tkinter as tk
        from tkinter import filedialog
        root = tk.Tk()
        root.withdraw()
        try:
            return filedialog.askopenfilenames(parent=root, title="Choose redacted prescription images",
                filetypes=[("Images", "*.jpg *.jpeg *.png *.bmp *.webp"), ("All files", "*")])
        finally:
            root.destroy()
    except Exception as exc:
        raise SystemExit(f'File picker unavailable ({exc}). Run python main.py "path/to/photo.jpg"')


def export_page(path, folder, index, reader):
    from ocr_pipeline import transcribe
    stem = folder / f"page_{index:03}"
    result = transcribe(path, annotated_path=stem.with_suffix('.png'), reader=reader)
    stem.with_suffix('.json').write_text(json.dumps(result, indent=2, ensure_ascii=False), encoding='utf8')
    stem.with_suffix('.txt').write_text(result['ocr_text'], encoding='utf8')
    return result


def main():
    paths = sys.argv[1:] or pick_files()
    if not paths:
        print('No images selected.')
        return 0
    print('Loading EasyOCR on CPU. First launch downloads model files. Please wait.', flush=True)
    try:
        from ocr_pipeline import get_reader
        reader = get_reader()
    except Exception as exc:
        print(f'Could not load EasyOCR. Check installation and internet access. {exc}')
        return 1
    parent = Path(__file__).resolve().parent / 'outputs'
    parent.mkdir(exist_ok=True)
    folder = Path(mkdtemp(prefix="scan_", dir=parent))
    print('Private output folder:', folder)
    failed = False
    for i, path in enumerate(paths,1):
        print(f'Processing page {i} of {len(paths)}...', flush=True)
        try:
            doc = export_page(path, folder, i, reader)
            rows = doc['lines']
            print(f"{len(rows)} lines, {sum(r['low_confidence'] for r in rows)} low confidence, {doc['seconds']}s")
            if not rows:
                print('No text detected. Check the original image.')
        except Exception as exc:
            print(f'Page {i} failed. {exc}')
            failed = True
    print('Review every page against the original. All text is unverified.')
    return int(failed)


if __name__ == '__main__':
    sys.exit(main())

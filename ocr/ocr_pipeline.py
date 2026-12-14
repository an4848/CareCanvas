"""English EasyOCR transcription for local review. No medical interpretation."""
import re
import time
from functools import lru_cache
from statistics import mean, median

import numpy as np
from PIL import Image, ImageDraw, ImageOps

MED_ROW = re.compile(
    r"\b(syp|syrup|tab|tabs|cap|caps|inj|drops?)\b|\d+\s*(mg|ml|mcg|g)\b|"
    r"\b(od|bd|tds|tid|qid|sos|prn)\b|q\s*\d+\s*h|\d+\s*(d|days?)\b", re.I
)


@lru_cache(maxsize=1)
def get_reader():
    import easyocr
    return easyocr.Reader(["en"], gpu=False)


def group_lines(results):
    items = []
    for box, text, conf in results:
        if not text.strip():
            continue
        points = [[int(x), int(y)] for x, y in box]
        xs, ys = zip(*points)
        items.append(dict(text=text.strip(), confidence=float(conf), box=points,
                          x=min(xs), y=(min(ys)+max(ys))/2, h=max(1,max(ys)-min(ys))))
    if not items:
        return []
    tolerance = 0.6 * median(i['h'] for i in items)
    groups = []
    for item in sorted(items, key=lambda i: i['y']):
        if not groups or abs(item['y'] - mean(i['y'] for i in groups[-1])) >= tolerance:
            groups.append([])
        groups[-1].append(item)
    lines = []
    for n, group in enumerate(groups, 1):
        group.sort(key=lambda i: i['x'])
        text = ' '.join(i['text'] for i in group)
        conf = min(i['confidence'] for i in group)
        lines.append(dict(line=n, text=text, min_conf=round(conf, 4),
                          low_confidence=conf < 0.5, needs_review=True,
                          looks_like_medicine_row=bool(MED_ROW.search(text)),
                          boxes=[i['box'] for i in group]))
    return lines


def transcribe(image_path, *, annotated_path=None, reader=None):
    """Return JSON-compatible data. Coordinates refer to the resized, oriented page."""
    with Image.open(image_path) as source:
        if source.width * source.height > 50_000_000:
            raise ValueError("Please resize the image below 50 megapixels.")
        page = ImageOps.exif_transpose(source).convert("RGB")
        page.thumbnail((1800, 1800), Image.Resampling.LANCZOS)
    page.info.clear()
    if reader is None:
        reader = get_reader()
    start = time.perf_counter()
    results = reader.readtext(np.array(page)[:, :, ::-1].copy(), detail=1, paragraph=False)
    elapsed = time.perf_counter() - start
    lines = group_lines(results)
    if annotated_path:
        draw = ImageDraw.Draw(page)
        for row in lines:
            color = '#dc561c' if row['low_confidence'] else '#007487'
            for box in row['boxes']:
                draw.polygon([tuple(p) for p in box], outline=color, width=2)
            x, y = row['boxes'][0][0]
            pos = (max(0,x-20), max(0,y-15))
            label = str(row['line'])
            draw.rectangle(draw.textbbox(pos, label), fill=color)
            draw.text(pos, label, fill='white')
        page.save(annotated_path, format="PNG")
    return dict(status='pending_human_review' if lines else 'no_text_detected',
                needs_review=True, human_verified=False, seconds=round(elapsed, 2),
                width=page.width, height=page.height,
                ocr_text='\n'.join(row['text'] for row in lines), lines=lines)

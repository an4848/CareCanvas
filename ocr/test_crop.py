from tkinter import Tk, filedialog
from PIL import Image, ImageOps
import numpy as np
import cv2
from ocr_pipeline import get_reader, group_lines

root = Tk()
root.withdraw()

path = filedialog.askopenfilename(
    title="Select prescription"
)

root.destroy()

if not path:
    raise SystemExit("No image selected")

image = ImageOps.exif_transpose(
    Image.open(path)
).convert("RGB")

w, h = image.size

# Medicine region specific to your sample
crop = image.crop((
    int(w * 0.41),
    int(h * 0.32),
    int(w * 0.94),
    int(h * 0.54)
))

# Correct the upward slope
crop = crop.rotate(
    -4.6,
    expand=True,
    fillcolor="white"
)

crop.save("medicine_crop.png")

img = np.array(crop)
gray = cv2.cvtColor(img, cv2.COLOR_RGB2GRAY)

# Enhance contrast
clahe = cv2.createCLAHE(
    clipLimit=2.0,
    tileGridSize=(8, 8)
)

enhanced = clahe.apply(gray)

cv2.imwrite("enhanced_crop.png", enhanced)

reader = get_reader()

for label, version in [
    ("ORIGINAL CROP", gray),
    ("ENHANCED CROP", enhanced)
]:
    results = reader.readtext(
        version,
        detail=1,
        paragraph=False
    )

    lines = group_lines(results)

    print("\n" + "=" * 60)
    print(label)
    print("=" * 60)

    for row in lines:
        print(
            f"{row['line']:02d} | "
            f"{row['min_conf']:.3f} | "
            f"{row['text']}"
        )
"""Offline checks using synthetic detections, without downloading any weights."""
import json
from tempfile import TemporaryDirectory
from pathlib import Path
import unittest
from PIL import Image
from main import export_page
from ocr_pipeline import group_lines


class Fixture:
    def readtext(self, pixels, **kwargs):
        assert pixels.shape == (900, 1800, 3)
        return [([[100,10],[160,10],[160,30],[100,30]], "Example", .35),
                ([[10,11],[65,11],[65,30],[10,30]], "Tab", .87),
                ([[10,80],[80,80],[80,95],[10,95]], "Review", .95)]


class PipelineTest(unittest.TestCase):
    def test_export(self):
        with TemporaryDirectory() as tmp:
            root = Path(tmp)
            path = root / "example page.jpg"
            Image.new("RGB", (2000,1000), "white").save(path)
            export_page(path, root, 1, Fixture())
            data = json.loads((root/'page_001.json').read_text())
            self.assertEqual(data['ocr_text'], 'Tab Example\nReview')
            self.assertEqual(data['ocr_text'], (root/'page_001.txt').read_text())
            self.assertTrue(data['lines'][0]['low_confidence'])
            self.assertTrue(data['lines'][0]['looks_like_medicine_row'])
            self.assertTrue(all(line['needs_review'] for line in data['lines']))
            self.assertFalse(data['human_verified'])
            with Image.open(root/'page_001.png') as img:
                self.assertEqual(img.size, (1800,900))
                self.assertNotEqual(img.getpixel((100,10)), (255,255,255))

    def test_empty(self):
        self.assertEqual(group_lines([]), [])


if __name__ == "__main__":
    unittest.main()

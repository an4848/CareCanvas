"""Tests for the direct image API. No external services or real data."""
import asyncio
import io
import json
import os
import unittest
from unittest.mock import patch
from fastapi import HTTPException, UploadFile
import gemini_only as service

class VisionTests(unittest.TestCase):
    def test_draft(self):
        payload = {"candidates":[{"finishReason":"STOP","content":{"parts":[{"text":"Tab Dolo 650 mg\nTab Amlong 5 mg"}]}}]}
        with patch.dict(os.environ, {"GEMINI_API_KEY":"fake-test-key"}), patch.object(service,"urlopen",return_value=io.BytesIO(json.dumps(payload).encode())) as mock:
            with open("demo.png","rb") as f:
                result=asyncio.run(service.gemini_ocr(UploadFile(file=io.BytesIO(f.read())),True))
            self.assertEqual(result["status"],"pending_human_review")
            self.assertFalse(result["verified"])
            self.assertFalse(result["playback_allowed"])
            self.assertEqual(len(result["extracted_text"]),2)
            self.assertIsNone(result["extracted_text"][0]["confidence"])
            request=mock.call_args.args[0]
            self.assertNotIn("fake-test-key",request.full_url)
            self.assertEqual(json.loads(request.data)["contents"][0]["parts"][0]["inline_data"]["mime_type"],"image/png")

    def test_requires_consent(self):
        with self.assertRaises(HTTPException) as exc:
            asyncio.run(service.gemini_ocr(UploadFile(file=io.BytesIO(b"")),False))
        self.assertEqual(exc.exception.status_code,400)

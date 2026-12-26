"""Tests the web server with the trained models."""

import io
import sys
import unittest
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from app import app


def photo(width=400, height=300, seed=0, mode="RGB", fmt="PNG"):
    """A smooth random picture with some detail."""
    rng = np.random.default_rng(seed)
    small = Image.fromarray(rng.integers(0, 256, (12, 16, 3), dtype=np.uint8))
    img = np.asarray(small.resize((width, height), Image.BICUBIC)).astype(int)
    img = np.clip(img + rng.integers(-12, 13, img.shape), 0, 255).astype(np.uint8)
    buf = io.BytesIO()
    Image.fromarray(img).convert(mode).save(buf, fmt)
    return buf.getvalue()


class AppTest(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()

    def post(self, path, image=None, name="x.png", **fields):
        if image is not None:
            fields["image"] = (io.BytesIO(image), name)
        res = self.client.post(f"/api/{path}", data=fields)
        return res.status_code, res.get_json() if res.is_json else res.data

    def encode(self, image, **fields):
        status, body = self.post("encode", image, **fields)
        self.assertEqual(status, 200, body)
        return body

    def test_round_trip_keeps_size(self):
        for i, (w, h) in enumerate([(128, 128), (400, 300), (301, 977), (1920, 1080)]):
            out = self.encode(photo(w, h, i), message="Hello, world!")
            self.assertEqual(Image.open(io.BytesIO(out)).size, (w, h))
            self.assertEqual(self.post("decode", out), (200, {"found": True, "message": "Hello, world!"}))

    def test_phone_photos(self):
        """24 and 48 megapixel phone sizes, with the encoded PNG uploaded again."""
        for w, h in [(4284, 5712), (8064, 6048)]:
            out = self.encode(photo(w, h, fmt="JPEG"), message="Hello, world!")
            self.assertEqual(Image.open(io.BytesIO(out)).size, (w, h))
            self.assertEqual(self.post("decode", out)[1].get("message"), "Hello, world!")
            self.assertTrue(self.post("analyze", out)[1]["hidden"])

    def test_oversized_photo_is_shrunk(self):
        out = self.encode(photo(12000, 9000, fmt="JPEG"), message="Hello, world!")
        w, h = Image.open(io.BytesIO(out)).size
        self.assertLessEqual(w * h, 50_000_000)
        self.assertAlmostEqual(w / h, 4 / 3, places=2)
        self.assertEqual(self.post("decode", out)[1].get("message"), "Hello, world!")

    def test_sideways_phone_photo(self):
        img = Image.open(io.BytesIO(photo(400, 300)))
        exif = img.getexif()
        exif[0x0112] = 6                                # "rotate 90 degrees to view"
        buf = io.BytesIO()
        img.save(buf, "JPEG", exif=exif)
        out = self.encode(buf.getvalue(), message="hi")
        self.assertEqual(Image.open(io.BytesIO(out)).size, (300, 400))

    def test_other_formats(self):
        for mode, fmt in [("RGB", "JPEG"), ("L", "PNG"), ("P", "PNG"), ("RGBA", "PNG"), ("RGB", "WEBP")]:
            out = self.encode(photo(mode=mode, fmt=fmt), message="café ☕")
            self.assertEqual(self.post("decode", out)[1].get("message"), "café ☕")

    def test_password(self):
        out = self.encode(photo(), message="secret", password="pw")
        for wrong in ({}, {"password": "no"}):
            status, body = self.post("decode", out, **wrong)
            self.assertEqual((status, body["password_needed"]), (403, True))
            self.assertNotIn("secret", str(body))
        self.assertEqual(self.post("decode", out, password="pw")[1]["message"], "secret")

    def test_clean_images_have_no_message(self):
        for seed in range(20):
            self.assertEqual(self.post("decode", photo(seed=seed)), (200, {"found": False}))

    def test_analyze(self):
        status, body = self.post("analyze", photo())
        self.assertEqual(status, 200)
        self.assertIn(body["hidden"], (True, False))
        self.assertEqual(body["hidden"], body["probability"] > 0.5)

    def test_bad_input(self):
        cases = [
            ("encode", None, {"message": "hi"}),
            ("encode", photo(), {}),
            ("encode", photo(), {"message": "x" * 17}),
            ("encode", photo(100, 100), {"message": "hi"}),
            ("encode", b"not an image", {"message": "hi"}),
            ("decode", b"", {}),
            ("analyze", None, {}),
        ]
        for path, image, fields in cases:
            status, body = self.post(path, image, **fields)
            self.assertEqual(status, 400)
            self.assertTrue(body["error"])

    def test_pages(self):
        for page in ("/", "/encode", "/performance"):
            with self.client.get(page) as res:
                self.assertEqual(res.status_code, 200)
        self.assertEqual(self.client.get("/api/nothing").status_code, 404)
        self.assertEqual(self.client.get("/api/status").status_code, 200)
        self.assertEqual(self.client.get("/../app.py").status_code, 404)
        self.assertEqual(self.client.get("/api/metrics").status_code, 200)


if __name__ == "__main__":
    unittest.main()

"""Hide, reveal and detect on ordinary images. Used by the web app and evaluate.py."""

from pathlib import Path

import numpy as np
import torch
from PIL import Image, ImageOps

from stego import codec
from stego.model import SIZE, Decoder, Detector, Encoder, embed, view

WEIGHTS = Path(__file__).resolve().parent.parent / "weights"
MAX_PIXELS = 50_000_000             # larger photos are shrunk to this, not refused
Image.MAX_IMAGE_PIXELS = 250_000_000
STRENGTHS = (1.0, 1.0, 1.5, 2.0, 3.0)   # tried in order until the message reads back


class ImageProblem(ValueError):
    """The image cannot be used. The text is safe to show to the user."""


def open_image(file) -> Image.Image:
    try:
        img = Image.open(file)
        img = ImageOps.exif_transpose(img)
        if img.mode in ("RGBA", "LA", "PA") or "transparency" in img.info:
            img = img.convert("RGBA")
            img = Image.alpha_composite(Image.new("RGBA", img.size, "white"), img)
        img = img.convert("RGB")
        if img.width * img.height > MAX_PIXELS:
            scale = (MAX_PIXELS / (img.width * img.height)) ** 0.5
            img = img.resize((int(img.width * scale), int(img.height * scale)), Image.LANCZOS)
        return img
    except Exception:
        raise ImageProblem("That file could not be read as an image. Please use a PNG, JPG or WebP.") from None


class Steganographer:
    def __init__(self, device=None):
        self.device = torch.device(device or ("cuda" if torch.cuda.is_available() else "cpu"))
        pair = torch.load(WEIGHTS / "stego.pt", map_location=self.device, weights_only=True)
        self.encoder = Encoder().to(self.device).eval()
        self.encoder.load_state_dict(pair["encoder"])
        self.decoder = Decoder().to(self.device).eval()
        self.decoder.load_state_dict(pair["decoder"])
        self.detector = Detector().to(self.device).eval()
        self.detector.load_state_dict(torch.load(WEIGHTS / "detector.pt", map_location=self.device, weights_only=True))

    def _tensor(self, img):
        arr = torch.from_numpy(np.array(img)).to(self.device)
        return arr.permute(2, 0, 1).unsqueeze(0).float() / 255

    @torch.no_grad()
    def bits(self, img):
        return (self.decoder(view(self._tensor(img)))[0] > 0).int().tolist()

    @torch.no_grad()
    def embed_bits(self, img, bits, strength=1.0):
        out = embed(self.encoder, self._tensor(img), torch.tensor([bits], device=self.device).float(), strength)
        arr = (out[0] * 255).round().byte().permute(1, 2, 0).cpu().numpy()
        return Image.fromarray(arr)

    def hide(self, img, text, password=""):
        """Return the image with the message inside, checked to be readable."""
        if min(img.size) < SIZE:
            raise ImageProblem(f"Image is too small. It must be at least {SIZE} × {SIZE} pixels.")
        for strength in STRENGTHS:
            result = self.embed_bits(img, codec.pack(text, password), strength)
            try:
                if self.reveal(result, password) == text:
                    return result
            except (codec.NoMessage, codec.PasswordNeeded):
                pass
        raise ImageProblem("This image can't hold the message reliably. Please try a different one.")

    def reveal(self, img, password=""):
        return codec.unpack(self.bits(img), password)

    @torch.no_grad()
    def hidden_probability(self, img):
        return torch.sigmoid(self.detector(view(self._tensor(img))))[0].item()

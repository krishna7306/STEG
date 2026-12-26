"""Measure the trained models and save weights/metrics.json for the Performance tab.

    python evaluate.py [folder of real photos ...]

Uses CIFAR-10 test pictures that were never used in training or for choosing
the saved model, new random messages, and the same code path as the web app.
"""

import io
import json
import random
import string
import sys
import time
from pathlib import Path

import numpy as np
import torch
import torch.nn.functional as F
from PIL import Image

from stego import codec
from stego.data import covers, load
from stego.model import view
from stego.pipeline import WEIGHTS, ImageProblem, Steganographer, open_image

IMAGES = 1000
# The old V6 model, measured on 2026-12-23 with 512 CIFAR-10 images and new text messages
PREVIOUS = {"images": 512, "bit_accuracy": 0.496, "recovered": 0.0}


def ssim(a, b):
    """Standard SSIM with an 11x11 Gaussian window."""
    g = torch.exp(-(torch.arange(11, device=a.device) - 5.0) ** 2 / (2 * 1.5**2))
    g = (g / g.sum()).view(1, -1)
    win = (g.T @ g).expand(3, 1, 11, 11)
    f = lambda x: F.conv2d(x, win, groups=3)
    ma, mb = f(a), f(b)
    va, vb, cov = f(a * a) - ma**2, f(b * b) - mb**2, f(a * b) - ma * mb
    c1, c2 = 0.01**2, 0.03**2
    return (((2 * ma * mb + c1) * (2 * cov + c2)) / ((ma**2 + mb**2 + c1) * (va + vb + c2))).mean().item()


def random_text():
    return "".join(random.choices(string.ascii_letters + string.digits + " .,!?", k=random.randint(1, 16)))


def as_jpeg(img, quality):
    buf = io.BytesIO()
    img.save(buf, "JPEG", quality=quality)
    return Image.open(buf).convert("RGB")


def readable(engine, img, text):
    try:
        return engine.reveal(img) == text
    except codec.NoMessage:
        return False


def measure(engine, images, extras=False):
    t = engine._tensor
    raw_acc, first, final, psnr, sim, clean_p, hidden_p, jpeg = [], [], [], [], [], [], [], {95: [], 75: []}
    refused = 0
    for img in images:
        text = random_text()
        bits = codec.pack(text)
        plain = engine.embed_bits(img, bits)
        raw_acc.append(np.mean(np.array(engine.bits(plain)) == np.array(bits)))
        first.append(readable(engine, plain, text))
        try:
            out = engine.hide(img, text)
        except ImageProblem:
            refused += 1
            final.append(False)
            continue
        final.append(readable(engine, out, text))
        a, b = t(img), t(out)
        psnr.append(-10 * np.log10(max(F.mse_loss(a, b).item(), 1e-10)))
        sim.append(ssim(a, b))
        clean_p.append(engine.hidden_probability(img))
        hidden_p.append(engine.hidden_probability(out))
        if extras:
            for q in jpeg:
                jpeg[q].append(readable(engine, as_jpeg(out, q), text))
    clean_p, hidden_p = np.array(clean_p), np.array(hidden_p)
    tp, fn = int((hidden_p > 0.5).sum()), int((hidden_p <= 0.5).sum())
    fp, tn = int((clean_p > 0.5).sum()), int((clean_p <= 0.5).sum())
    auc = float((hidden_p[:, None] > clean_p[None]).mean() + 0.5 * (hidden_p[:, None] == clean_p[None]).mean())
    result = {
        "images": len(images),
        "bit_accuracy": float(np.mean(raw_acc)),
        "recovered_first_try": float(np.mean(first)),
        "recovered": float(np.mean(final)),
        "refused": refused,
        "psnr": float(np.mean(psnr)),
        "ssim": float(np.mean(sim)),
        "detector": {
            "accuracy": (tp + tn) / (tp + tn + fp + fn),
            "precision": tp / max(tp + fp, 1),
            "recall": tp / max(tp + fn, 1),
            "auc": auc,
            "tp": tp, "fn": fn, "fp": fp, "tn": tn,
        },
    }
    if extras:
        result["jpeg"] = {str(q): float(np.mean(v)) for q, v in jpeg.items()}
    return result


def main():
    random.seed(0)
    engine = Steganographer()
    gen = torch.Generator(engine.device).manual_seed(3)
    pictures = load("test", engine.device)
    images = []
    while len(images) < IMAGES:
        size = 128 if len(images) % 100 < 50 else 256
        batch = covers(pictures, 10, size, gen, augment=False)
        images += [Image.fromarray((x * 255).round().byte().permute(1, 2, 0).cpu().numpy()) for x in batch]
    result = {"date": time.strftime("%Y-%m-%d"), "previous": PREVIOUS,
              "test": measure(engine, images, extras=True)}

    photos = []
    for folder in sys.argv[1:]:
        for path in sorted(Path(folder).rglob("*")):
            if path.suffix.lower() in (".jpg", ".jpeg", ".png", ".webp"):
                try:
                    img = open_image(path)
                except ImageProblem:
                    continue
                if min(img.size) >= 128:
                    img.thumbnail((1600, 1600))
                    if min(img.size) >= 128:
                        photos.append(img)
    if photos:
        result["photos"] = measure(engine, photos, extras=True)

    result["parameters"] = {
        name: sum(p.numel() for p in getattr(engine, name).parameters()) for name in ("encoder", "decoder", "detector")
    }
    result["training"] = json.loads((WEIGHTS / "history_stego.json").read_text())
    (WEIGHTS / "metrics.json").write_text(json.dumps(result, indent=1))
    print(json.dumps({k: v for k, v in result.items() if k != "training"}, indent=1))


if __name__ == "__main__":
    main()

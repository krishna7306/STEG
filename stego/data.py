"""Cover images built from CIFAR-10.

CIFAR pictures are only 32x32, so enlarging one gives a blurry image unlike a
real photo. Mixing in mosaics of many pictures adds the fine detail photos have.
"""

import pickle
from pathlib import Path

import torch
import torch.nn.functional as F

ROOT = Path(__file__).resolve().parent.parent / "data" / "cifar10" / "cifar-10-batches-py"


def load(split, device):
    """train: 50,000 pictures. val / test: 5,000 each, never used in training."""
    names = [f"data_batch_{i}" for i in range(1, 6)] if split == "train" else ["test_batch"]
    parts = []
    for name in names:
        with open(ROOT / name, "rb") as f:
            parts.append(torch.from_numpy(pickle.load(f, encoding="bytes")[b"data"].copy()))
    images = torch.cat(parts).view(-1, 3, 32, 32)
    if split == "val":
        images = images[:5000]
    elif split == "test":
        images = images[5000:]
    return images.to(device)


def covers(images, count, size, gen=None, augment=True):
    """A batch of cover images, each batch using one random level of detail."""
    dev = images.device
    rand = lambda *s: torch.rand(*s, device=dev, generator=gen)
    grid = [1, 2, 3, 4, 6][int(torch.randint(0, 5, (1,), device=dev, generator=gen))]
    pick = torch.randint(0, len(images), (count * grid * grid,), device=dev, generator=gen)
    tiles = images[pick].float() / 255
    x = tiles.view(count, grid, grid, 3, 32, 32).permute(0, 3, 1, 4, 2, 5).reshape(count, 3, grid * 32, grid * 32)
    x = F.interpolate(x, size=(size, size), mode="bicubic", align_corners=False, antialias=True).clamp(0, 1)
    if augment:
        contrast, brightness = 0.6 + 0.8 * rand(count, 1, 1, 1), 0.4 * rand(count, 1, 1, 1) - 0.2
        x = ((x - 0.5) * contrast + 0.5 + brightness).clamp(0, 1)
        plain = rand(count, 1, 1, 1) < 0.05            # a few plain-colour images
        x = torch.where(plain, rand(count, 3, 1, 1).expand_as(x), x)
    return to_levels(x)


def to_levels(x):
    return (x * 255).round() / 255

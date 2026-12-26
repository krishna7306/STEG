"""The three networks, and how they are applied to images of any size."""

import torch
import torch.nn as nn
import torch.nn.functional as F

from stego.codec import CODE_BITS

SIZE = 128            # the networks work on a 128x128 view of the image
MAX_CHANGE = 0.1      # hard limit on the change to any pixel (0-1 scale)


def conv(i, o, stride=1):
    return nn.Sequential(nn.Conv2d(i, o, 3, stride, 1, bias=False), nn.BatchNorm2d(o), nn.ReLU(True))


class Encoder(nn.Module):
    """Cover image + bits -> a faint pattern to add to the image."""

    def __init__(self):
        super().__init__()
        self.spread = nn.Linear(CODE_BITS, 24 * 16 * 16)
        self.message = nn.Sequential(
            conv(24, 48), nn.Upsample(scale_factor=2), conv(48, 32), nn.Upsample(scale_factor=4))
        self.cover = conv(3, 32)
        self.fuse = nn.Sequential(conv(64, 48), conv(48, 48))
        self.out = nn.Conv2d(51, 3, 1)

    def forward(self, cover, bits):
        m = self.message(self.spread(bits * 2 - 1).view(-1, 24, 16, 16))
        h = self.fuse(torch.cat([self.cover(cover), m], 1))
        return MAX_CHANGE * torch.tanh(self.out(torch.cat([h, cover], 1)))


class Decoder(nn.Module):
    """Image -> one score per bit (positive means 1)."""

    def __init__(self):
        super().__init__()
        self.features = nn.Sequential(
            conv(3, 48), conv(48, 64, 2), conv(64, 64), conv(64, 128, 2),
            conv(128, 128), conv(128, 128, 2), nn.Conv2d(128, 24, 1))
        self.read = nn.Linear(24 * 16 * 16, CODE_BITS)

    def forward(self, image):
        return self.read(self.features(image - 0.5).flatten(1))


class Detector(nn.Module):
    """Image -> one score (positive means hidden data is likely)."""

    def __init__(self):
        super().__init__()
        self.net = nn.Sequential(
            conv(3, 32), conv(32, 32), conv(32, 64, 2), conv(64, 64), conv(64, 128, 2),
            conv(128, 128), conv(128, 192, 2), nn.AdaptiveAvgPool2d(1), nn.Flatten(),
            nn.Dropout(0.2), nn.Linear(192, 1))

    def forward(self, image):
        return self.net(image - 0.5).squeeze(1)


def view(image):
    """The 128x128 view the networks see."""
    if image.shape[-2:] == (SIZE, SIZE):
        return image
    return F.interpolate(image, size=(SIZE, SIZE), mode="bilinear", align_corners=False, antialias=True)


def embed(encoder, cover, bits, strength=1.0):
    """Hide bits in a full-size image without changing its dimensions."""
    change = encoder(view(cover), bits).float() * strength
    if cover.shape[-2:] != (SIZE, SIZE):
        change = F.interpolate(change, size=cover.shape[-2:], mode="bilinear", align_corners=False)
    return (cover + change).clamp(0, 1)


def to_8bit(image):
    """Round to the 256 levels a PNG can store, letting gradients through."""
    return image + ((image * 255).round() / 255 - image).detach()

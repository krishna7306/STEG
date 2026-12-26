"""Train the encoder/decoder pair, then the detector.

    python train.py                 # both
    python train.py --only detector # detector only, using the saved encoder

Every step uses new random messages, so the networks cannot memorise them.
"""

import argparse
import json
import time
from pathlib import Path

import torch
import torch.nn.functional as F

from stego.codec import CODE_BITS
from stego.data import covers, load
from stego.model import Decoder, Detector, Encoder, embed, to_8bit, view

WEIGHTS = Path(__file__).resolve().parent / "weights"
TARGET_MSE = 10 ** (-41 / 10)     # stop asking for smaller changes at about 41 dB
BATCH = 32


def random_bits(n, dev, gen=None):
    return torch.randint(0, 2, (n, CODE_BITS), device=dev, generator=gen).float()


def random_size(gen=None):
    return 128 if torch.rand(1).item() < 0.6 else 256


@torch.no_grad()
def check_pair(enc, dec, images, dev, batches=16):
    enc.eval(), dec.eval()
    gen = torch.Generator(dev).manual_seed(1)
    acc = exact = err = 0
    for i in range(batches):
        x, m = covers(images, BATCH, 128 if i % 2 else 256, gen, augment=False), random_bits(BATCH, dev, gen)
        s = to_8bit(embed(enc, x, m))
        ok = (dec(view(s)) > 0) == m.bool()
        acc += ok.float().mean().item()
        # Error correction repairs up to 8 wrong bytes
        exact += ((~ok).view(BATCH, -1, 8).any(2).sum(1) <= 8).float().mean().item()
        err += F.mse_loss(s, x).item()
    enc.train(), dec.train()
    return acc / batches, exact / batches, -10 * torch.log10(torch.tensor(err / batches)).item()


def train_pair(steps, dev):
    enc, dec = Encoder().to(dev), Decoder().to(dev)
    train_images, val_images = load("train", dev), load("val", dev)
    params = [*enc.parameters(), *dec.parameters()]
    opt = torch.optim.AdamW(params, 2e-3, weight_decay=1e-4)
    sched = torch.optim.lr_scheduler.OneCycleLR(opt, 2e-3, total_steps=steps, pct_start=0.1)
    scaler = torch.amp.GradScaler(dev.type)
    history, best, start = [], -1, time.time()
    for step in range(1, steps + 1):
        x, m = covers(train_images, BATCH, random_size()), random_bits(BATCH, dev)
        with torch.autocast(dev.type):
            s = embed(enc, x, m)
            seen = to_8bit(s)
            if step % 2:                                # light noise adds safety margin
                seen = seen + torch.randn_like(seen) * 0.01 * torch.rand(BATCH, 1, 1, 1, device=dev)
            logits = dec(view(seen))
        bit_loss = F.binary_cross_entropy_with_logits(logits.float(), m)
        mse = (s.float() - x).pow(2).mean((1, 2, 3))
        weight = 1500 * min(1, max(0, step / steps - 0.1) / 0.4)
        loss = bit_loss + weight * F.relu(mse - TARGET_MSE).mean()
        opt.zero_grad(set_to_none=True)
        scaler.scale(loss).backward()
        scaler.unscale_(opt)
        torch.nn.utils.clip_grad_norm_(params, 1.0)
        scaler.step(opt)
        scaler.update()
        sched.step()
        if step % 500 == 0 or step == steps:
            acc, exact, psnr = check_pair(enc, dec, val_images, dev)
            history.append({"step": step, "bit_accuracy": acc, "recovered": exact, "psnr": psnr})
            print(f"pair {step}/{steps} {time.time() - start:.0f}s bits={acc:.4f} recovered={exact:.3f} psnr={psnr:.1f}", flush=True)
            if step > steps * 0.6 and exact + acc >= best:
                best = exact + acc
                torch.save({"encoder": enc.state_dict(), "decoder": dec.state_dict()}, WEIGHTS / "stego.pt")
                (WEIGHTS / "history_stego.json").write_text(json.dumps(history))
    (WEIGHTS / "history_stego.json").write_text(json.dumps(history))


@torch.no_grad()
def check_detector(det, enc, images, dev, batches=16):
    det.eval()
    gen, right = torch.Generator(dev).manual_seed(2), 0
    for i in range(batches):
        x = covers(images, BATCH, 128 if i % 2 else 256, gen, augment=False)
        s = to_8bit(embed(enc, x, random_bits(BATCH, dev, gen)))
        right += ((det(view(x)) <= 0).float().mean() + (det(view(s)) > 0).float().mean()).item() / 2
    det.train()
    return right / batches


def train_detector(steps, dev):
    enc = Encoder().to(dev)
    enc.load_state_dict(torch.load(WEIGHTS / "stego.pt", map_location=dev, weights_only=True)["encoder"])
    enc.eval().requires_grad_(False)
    det = Detector().to(dev)
    train_images, val_images = load("train", dev), load("val", dev)
    opt = torch.optim.AdamW(det.parameters(), 2e-3, weight_decay=1e-3)
    sched = torch.optim.lr_scheduler.OneCycleLR(opt, 2e-3, total_steps=steps, pct_start=0.1)
    scaler = torch.amp.GradScaler(dev.type)
    history, best, start = [], -1, time.time()
    labels = torch.cat([torch.zeros(BATCH), torch.ones(BATCH)]).to(dev)
    for step in range(1, steps + 1):
        x = covers(train_images, BATCH, random_size())
        with torch.autocast(dev.type):
            with torch.no_grad():
                s = to_8bit(embed(enc, x, random_bits(BATCH, dev)))
                both = torch.cat([view(x), view(s)])
            logits = det(both)
        loss = F.binary_cross_entropy_with_logits(logits.float(), labels)
        opt.zero_grad(set_to_none=True)
        scaler.scale(loss).backward()
        scaler.step(opt)
        scaler.update()
        sched.step()
        if step % 500 == 0 or step == steps:
            acc = check_detector(det, enc, val_images, dev)
            history.append({"step": step, "accuracy": acc})
            print(f"detector {step}/{steps} {time.time() - start:.0f}s accuracy={acc:.4f}", flush=True)
            if acc >= best:
                best = acc
                torch.save(det.state_dict(), WEIGHTS / "detector.pt")
    (WEIGHTS / "history_detector.json").write_text(json.dumps(history))


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", choices=["pair", "detector"])
    ap.add_argument("--pair-steps", type=int, default=9000)
    ap.add_argument("--detector-steps", type=int, default=4000)
    args = ap.parse_args()
    WEIGHTS.mkdir(exist_ok=True)
    torch.manual_seed(0)
    torch.backends.cudnn.benchmark = True
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    if args.only != "detector":
        train_pair(args.pair_steps, device)
    if args.only != "pair":
        train_detector(args.detector_steps, device)

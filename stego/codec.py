"""Turns text into the 320 bits the network hides, and back.

Layout (40 bytes):
    header 1 | nonce 4 | text 16 | tag 3 | Reed-Solomon parity 16

Reed-Solomon repairs up to 8 wrong bytes. The tag is a checksum of the message
(keyed by the password when there is one), so a bad read is reported as an
error and never shown as garbled text.
"""

import hashlib
import hmac
import os

MAX_BYTES = 16
DATA_BYTES = 24
PARITY_BYTES = 16
CODE_BYTES = DATA_BYTES + PARITY_BYTES
CODE_BITS = CODE_BYTES * 8
PASSWORD_FLAG = 0x80


class NoMessage(Exception):
    """The image holds no readable message."""


class PasswordNeeded(Exception):
    """A message is present but the password is missing or wrong."""


# ── Reed-Solomon over GF(256) ───────────────────────────────────────────────
_EXP, _LOG = [0] * 512, [0] * 256
_x = 1
for _i in range(255):
    _EXP[_i], _LOG[_x] = _x, _i
    _x <<= 1
    if _x & 0x100:
        _x ^= 0x11D
for _i in range(255, 512):
    _EXP[_i] = _EXP[_i - 255]


def _mul(a, b):
    return _EXP[_LOG[a] + _LOG[b]] if a and b else 0


def _div(a, b):
    return _EXP[(_LOG[a] - _LOG[b]) % 255] if a else 0


def _eval(poly, x):
    """Evaluate a polynomial whose lowest-order coefficient comes first."""
    y = 0
    for c in reversed(poly):
        y = _mul(y, x) ^ c
    return y


def _poly_mul(a, b):
    out = [0] * (len(a) + len(b) - 1)
    for i, x in enumerate(a):
        for j, y in enumerate(b):
            out[i + j] ^= _mul(x, y)
    return out


_GEN = [1]  # highest-order coefficient first
for _i in range(PARITY_BYTES):
    _GEN = _poly_mul(_GEN, [1, _EXP[_i]])


def rs_encode(data: bytes) -> bytes:
    rem = list(data) + [0] * PARITY_BYTES
    for i in range(len(data)):
        lead = rem[i]
        if lead:
            for j in range(1, len(_GEN)):
                rem[i + j] ^= _mul(_GEN[j], lead)
    return bytes(data) + bytes(rem[len(data):])


def _syndromes(code):
    low_first = list(reversed(code))
    return [_eval(low_first, _EXP[i]) for i in range(PARITY_BYTES)]


def rs_decode(code: bytes) -> bytes:
    """Return the repaired data bytes, or raise NoMessage."""
    code = bytearray(code)
    synd = _syndromes(code)
    if any(synd):
        # Berlekamp-Massey: find the error locator polynomial
        loc, prev, length, shift, prev_d = [1], [1], 0, 1, 1
        for n in range(PARITY_BYTES):
            d = synd[n]
            for i in range(1, min(length, len(loc) - 1) + 1):
                d ^= _mul(loc[i], synd[n - i])
            if d == 0:
                shift += 1
                continue
            scale = _div(d, prev_d)
            update = [0] * shift + [_mul(scale, c) for c in prev]
            size = max(len(loc), len(update))
            new = [
                (loc[i] if i < len(loc) else 0) ^ (update[i] if i < len(update) else 0)
                for i in range(size)
            ]
            if 2 * length <= n:
                prev, prev_d, length, shift = loc, d, n + 1 - length, 1
            else:
                shift += 1
            loc = new
        while loc[-1] == 0:
            loc.pop()

        errors = len(loc) - 1
        positions = [p for p in range(len(code)) if _eval(loc, _EXP[(255 - p) % 255]) == 0]
        if errors != length or errors > PARITY_BYTES // 2 or len(positions) != errors:
            raise NoMessage

        # Forney: compute the size of each error
        omega = _poly_mul(synd, loc)[:PARITY_BYTES]
        deriv = [c if i % 2 == 0 else 0 for i, c in enumerate(loc[1:])]
        for p in positions:
            inv = _EXP[(255 - p) % 255]
            denom = _eval(deriv, inv)
            if denom == 0:
                raise NoMessage
            code[len(code) - 1 - p] ^= _mul(_EXP[p], _div(_eval(omega, inv), denom))
        if any(_syndromes(code)):
            raise NoMessage
    return bytes(code[:DATA_BYTES])


# ── Message packing ─────────────────────────────────────────────────────────
# A fixed pattern mixed in so short messages do not produce long runs of zeros.
_MASK = hashlib.sha256(b"steg-mask-1").digest() + hashlib.sha256(b"steg-mask-2").digest()


def _xor(a, b):
    return bytes(x ^ y for x, y in zip(a, b))


def _keys(password: str, nonce: bytes):
    raw = hashlib.scrypt(password.encode("utf-8"), salt=b"steg" + nonce, n=2**14, r=8, p=1, dklen=48)
    return raw[:MAX_BYTES], raw[MAX_BYTES:]


def _tag(key: bytes, header: int, nonce: bytes, body: bytes) -> bytes:
    return hmac.new(key, bytes([header]) + nonce + body, hashlib.sha256).digest()[:3]


def pack(text: str, password: str = "") -> list[int]:
    """Text to a list of 320 bits."""
    raw = text.encode("utf-8")
    if not raw:
        raise ValueError("Please type a message.")
    if len(raw) > MAX_BYTES:
        raise ValueError(f"Message is too long. The limit is {MAX_BYTES} characters (emoji and accents count as more).")
    header = len(raw) | (PASSWORD_FLAG if password else 0)
    nonce = os.urandom(4)
    body = raw.ljust(MAX_BYTES, b"\0")
    key = b""
    if password:
        stream, key = _keys(password, nonce)
        body = _xor(body, stream)
    data = bytes([header]) + nonce + body + _tag(key, header, nonce, body)
    code = _xor(rs_encode(data), _MASK)
    return [(byte >> (7 - i)) & 1 for byte in code for i in range(8)]


def unpack(bits, password: str = "") -> str:
    """320 bits to text. Raises NoMessage or PasswordNeeded."""
    code = bytes(sum(int(b) << (7 - i) for i, b in enumerate(bits[n:n + 8])) for n in range(0, CODE_BITS, 8))
    data = rs_decode(_xor(code, _MASK))
    header, nonce, body, tag = data[0], data[1:5], data[5:21], data[21:24]
    size, locked = header & 0x7F, bool(header & PASSWORD_FLAG)
    if not 1 <= size <= MAX_BYTES:
        raise NoMessage
    if locked and not password:
        raise PasswordNeeded("This message is password protected.")
    stream, key = _keys(password, nonce) if locked else (bytes(MAX_BYTES), b"")
    if not hmac.compare_digest(tag, _tag(key, header, nonce, body)):
        if locked:
            raise PasswordNeeded("Wrong password.")
        raise NoMessage
    try:
        return _xor(body, stream)[:size].decode("utf-8")
    except UnicodeDecodeError:
        raise NoMessage from None

"""python -m unittest discover tests"""

import random
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from stego.codec import (CODE_BYTES, DATA_BYTES, NoMessage, PasswordNeeded, pack, rs_decode, rs_encode, unpack)


def damage(bits, count):
    bits = bits[:]
    for byte in random.sample(range(CODE_BYTES), count):
        for i in random.sample(range(8), random.randint(1, 8)):
            bits[byte * 8 + i] ^= 1
    return bits


class CodecTest(unittest.TestCase):
    def setUp(self):
        random.seed(0)

    def test_reed_solomon_repairs_up_to_eight_bytes(self):
        for errors in range(9):
            for _ in range(100):
                data = random.randbytes(DATA_BYTES)
                code = bytearray(rs_encode(data))
                for i in random.sample(range(CODE_BYTES), errors):
                    code[i] ^= random.randint(1, 255)
                self.assertEqual(rs_decode(bytes(code)), data)

    def test_text_round_trip(self):
        for text in ["a", "Hello, world!", "x" * 16, "café ☕", "नमस्"]:
            self.assertEqual(unpack(damage(pack(text), 8)), text)

    def test_random_bits_are_never_a_message(self):
        for _ in range(2000):
            with self.assertRaises(NoMessage):
                unpack([random.randint(0, 1) for _ in range(320)])

    def test_too_much_damage_is_reported(self):
        for _ in range(200):
            with self.assertRaises(NoMessage):
                unpack(damage(pack("secret"), 20))

    def test_password(self):
        bits = pack("secret", "hunter2")
        self.assertEqual(unpack(bits, "hunter2"), "secret")
        for wrong in ["", "hunter3"]:
            with self.assertRaises(PasswordNeeded):
                unpack(bits, wrong)

    def test_length_limits(self):
        for bad in ["", "x" * 17, "é" * 9]:
            with self.assertRaises(ValueError):
                pack(bad)


if __name__ == "__main__":
    unittest.main()

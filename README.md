# StegVault

Hide a short message inside an image with a neural network, read it back, or check an image for hidden data. The trained models are included, so it runs without any training.

![Encode page](docs/encode.jpg)

## Run

You need Python 3. A GPU is optional.

```bash
pip install -r requirements.txt
python app.py
```

Open http://127.0.0.1:5000. If that port is in use, set the `PORT` environment variable to another number.

## What it does

| Tab | Purpose |
|---|---|
| Encode | Hides up to 16 characters in an image of at least 128 × 128 pixels, with an optional password. The image keeps its size, except above 50 megapixels, where it is shrunk to fit. |
| Decode | Reads the message, or says that none was found. |
| Analyze | Estimates whether an image has data hidden by this app. |
| Performance | Shows the measured results of the models. |

![Analyze page](docs/analyze.jpg)

## How it works

1. **Packing** (`stego/codec.py`): the text gets a checksum and Reed-Solomon error correction, giving 320 bits. Up to 8 of the 40 bytes can be wrong and the message still reads correctly. A password encrypts the text.
2. **Encoder** (`stego/model.py`): a CNN looks at a 128 × 128 view of the image and the bits, and produces a faint pattern. The pattern is enlarged and added to the original.
3. **Decoder**: a second CNN reads the 320 bits back from the image.
4. **Detector**: a third CNN separates clean images from images made by the encoder.

After encoding, the app reads the message back and retries with a stronger pattern if that fails.

The encoder and decoder train together. Every step uses new random messages, so they cannot memorise them. Training images are built from CIFAR-10, including mosaics that add the fine detail real photos have.

## Results

Measured by `evaluate.py` on images not used in training:

| | 1,000 test images | 61 real photos |
|---|---|---|
| Bit accuracy | 99.99% | 99.97% |
| Messages recovered exactly | 100% | 100% |
| PSNR | 43.5 dB | 44.7 dB |
| SSIM | 0.987 | 0.982 |
| Detector accuracy | 100% | 100% |

## Limits

- Share the PNG as a file. JPEG compression can erase the message, and cropping does.
- The detector only recognises images made by this app's encoder. It does not detect other methods such as LSB.
- The hiding is hard to see but not secret from a trained detector, as the results show.
- The password scheme is a class project design, not audited cryptography.

## Development

```bash
python -m unittest discover tests            # run the tests
cd frontend && npm install && npm run build  # rebuild the web pages (needs Node.js)
```

Training and evaluation need the CIFAR-10 dataset. Download the Python version from https://www.cs.toronto.edu/~kriz/cifar.html and unpack it so that the files are in `data/cifar10/cifar-10-batches-py/`. Then:

```bash
python train.py                      # train all models (about 14 minutes on an RTX 4060 laptop GPU)
python evaluate.py [photo folder]    # measure them and update the Performance tab
```

| Path | Contents |
|---|---|
| `app.py` | Web server |
| `stego/` | Message coding, models, training images and the hide/read/detect code |
| `train.py`, `evaluate.py` | Training and measurement |
| `weights/` | Trained models and their results |
| `frontend/` | Web pages (React); `frontend/dist` is the built version |
| `tests/` | Tests |

New top-level files are ignored by git until you add them to `.gitignore`'s list.

## Credits

- Dataset: CIFAR-10, from A. Krizhevsky, *Learning Multiple Layers of Features from Tiny Images*, 2009.
- Screenshot photo: the coffee sample image from scikit-image.

## License

[MIT](LICENSE)
